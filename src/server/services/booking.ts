import crypto from "node:crypto";
import { and, eq, or } from "drizzle-orm";
import {
  bookings,
  carSlots,
  cars,
  documents,
  driverSlots,
  payments,
  refunds,
  routes,
} from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { RENTAL_CONFIG } from "@/server/lib/config";
import {
  calculateTripFareBreakdown,
  estimateDurationMinutes,
  formatTripTypeLabel,
  type TripType,
} from "@/lib/bangladesh-places";
import { expireOverdueBookings } from "./availability";
import { buildSlotTimestamps, parseDhakaDateTime } from "./slots";
import { sendBookingConfirmedSms } from "./sms";

export class SlotConflictError extends Error {
  constructor(
    message = "This car is no longer available for the selected time slot."
  ) {
    super(message);
    this.name = "SlotConflictError";
  }
}

export class BookingError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "BookingError";
    this.status = status;
  }
}

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: string; cause?: { code?: string } };
  return e.code === "23505" || e.cause?.code === "23505";
}

function generateBookingCode(): string {
  const num = crypto.randomInt(100000, 999999);
  return `RT-${num}`;
}

export async function getUserDocumentApprovalStatus(
  userId: string
): Promise<"approved" | "pending" | "rejected"> {
  const db = getDb();
  const userDocs = await db
    .select()
    .from(documents)
    .where(eq(documents.userId, userId));

  const latestByType = new Map<string, (typeof userDocs)[number]>();
  for (const doc of userDocs) {
    const existing = latestByType.get(doc.type);
    if (!existing || doc.createdAt > existing.createdAt) {
      latestByType.set(doc.type, doc);
    }
  }

  const nid = latestByType.get("nid");
  const licence = latestByType.get("driving_licence");

  if (nid?.status === "approved" && licence?.status === "approved") {
    return "approved";
  }
  if (nid?.status === "rejected" || licence?.status === "rejected") {
    return "rejected";
  }
  return "pending";
}

/**
 * Atomically creates a 15-minute chauffeur-driven booking hold priced strictly
 * by road distance (distanceKm × car.perKmPaisa, tolls excluded) and locks
 * 30-min car_slots in one PostgreSQL transaction.
 */
export async function createBookingHold(input: {
  userId: string;
  carSlugOrId: string;
  fromName?: string;
  toName?: string;
  distanceKm?: number;
  durationMinutes?: number;
  tripType?: TripType;
  days?: number;
  date: string;
  time: string;
  pickupAddress?: string;
  contactPhone: string;
}) {
  await expireOverdueBookings();
  const db = getDb();

  const isUuid = (v: string) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

  const [car] = await db
    .select()
    .from(cars)
    .where(
      and(
        eq(cars.active, true),
        isUuid(input.carSlugOrId)
          ? or(eq(cars.id, input.carSlugOrId), eq(cars.slug, input.carSlugOrId))
          : eq(cars.slug, input.carSlugOrId)
      )
    )
    .limit(1);

  if (!car) {
    throw new BookingError("Selected car is unavailable.", 404);
  }

  const tripType: TripType = input.tripType ?? "drop_off";
  const safeDistanceKm =
    tripType === "body_only"
      ? 0
      : Math.max(1, Math.min(1500, Math.round(input.distanceKm ?? 1)));

  const breakdown = calculateTripFareBreakdown({
    tripType,
    days: input.days ?? 1,
    distanceKm: safeDistanceKm,
    perKmPaisa: car.perKmPaisa,
    bodyRentPaisa: car.bodyRentPaisa,
    minFarePaisa: car.minFarePaisa,
  });

  // Compute accurate slot duration (multi-day stays & body-only lock full days)
  const oneWayDurationMins =
    input.durationMinutes && input.durationMinutes >= 30
      ? Math.min(2880, Math.round(input.durationMinutes))
      : estimateDurationMinutes(Math.max(1, safeDistanceKm));

  const lockDurationMins =
    tripType === "body_only" || tripType === "round_trip_stay" || breakdown.days > 1
      ? Math.min(30 * 24 * 60, breakdown.days * 24 * 60)
      : tripType === "round_trip"
      ? Math.min(24 * 60, Math.max(360, oneWayDurationMins * 2 + 120))
      : oneWayDurationMins;

  const startAt = parseDhakaDateTime(input.date, input.time);
  const { endAt, slots } = buildSlotTimestamps(
    startAt,
    lockDurationMins,
    RENTAL_CONFIG.turnaroundBufferMinutes
  );

  const holdExpiresAt = new Date(
    Date.now() + RENTAL_CONFIG.holdDurationMinutes * 60 * 1000
  );

  const fromLabel =
    input.fromName?.trim() ||
    (tripType === "body_only" ? "Pickup Location" : "Dhaka City");
  const toLabel =
    input.toName?.trim() ||
    (tripType === "body_only"
      ? `Body Rent Only (${breakdown.days} ${breakdown.days === 1 ? "day" : "days"})`
      : "Destination");

  try {
    const created = await db.transaction(async (tx) => {
      const [booking] = await tx
        .insert(bookings)
        .values({
          code: generateBookingCode(),
          userId: input.userId,
          carId: car.id,
          driverId: car.driverId ?? null,
          routeId: null,
          fromName: fromLabel,
          toName: toLabel,
          distanceKm: breakdown.billableDistanceKm,
          tripType: breakdown.tripType,
          tripDays: breakdown.days,
          mode: "with_driver",
          pickupAddress: input.pickupAddress?.trim() ?? "",
          contactPhone: input.contactPhone.trim(),
          startAt,
          endAt,
          pricePaisa: breakdown.totalPaisa,
          status: "pending_payment",
          docStatus: "not_required",
          holdExpiresAt,
        })
        .returning();

      await tx.insert(carSlots).values(
        slots.map((slot) => ({
          carId: car.id,
          slot,
          bookingId: booking.id,
        }))
      );

      if (car.driverId) {
        const assignedDriverId = car.driverId;
        await tx.insert(driverSlots).values(
          slots.map((slot) => ({
            driverId: assignedDriverId,
            slot,
            bookingId: booking.id,
          }))
        );
      }

      return booking;
    });

    return created;
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw new SlotConflictError();
    }
    throw err;
  }
}

export async function processDemoPayment(input: {
  bookingId: string;
  userId: string;
  wallet: "bkash" | "nagad" | "rocket";
  outcome: "success" | "failed" | "late";
  pickupAddress: string;
  contactPhone: string;
}) {
  const db = getDb();
  const now = new Date();

  const [booking] = await db
    .select()
    .from(bookings)
    .where(and(eq(bookings.id, input.bookingId), eq(bookings.userId, input.userId)))
    .limit(1);

  if (!booking) {
    throw new BookingError("Booking not found.", 404);
  }

  if (booking.status === "confirmed") {
    const [existingPayment] = await db
      .select()
      .from(payments)
      .where(and(eq(payments.bookingId, booking.id), eq(payments.status, "verified")))
      .limit(1);

    return {
      resultStatus: "success" as const,
      booking,
      tranId: existingPayment?.tranId ?? `DEMO-${booking.code}`,
    };
  }

  const tranId = `DEMO-${input.wallet.toUpperCase()}-${crypto.randomInt(100000, 999999)}`;

  await db
    .update(bookings)
    .set({
      pickupAddress: input.pickupAddress.trim(),
      contactPhone: input.contactPhone.trim(),
      updatedAt: now,
    })
    .where(eq(bookings.id, booking.id));

  if (input.outcome === "failed") {
    await db.insert(payments).values({
      bookingId: booking.id,
      gateway: input.wallet,
      tranId,
      amountPaisa: booking.pricePaisa,
      status: "failed",
      rawResponse: { mode: "demo", outcome: "failed" },
    });

    return {
      resultStatus: "failed" as const,
      booking,
      tranId,
    };
  }

  const isExpiredOrSimulatedLate =
    input.outcome === "late" ||
    booking.status === "expired" ||
    booking.holdExpiresAt <= now;

  if (!isExpiredOrSimulatedLate) {
    const [updated] = await db.transaction(async (tx) => {
      await tx.insert(payments).values({
        bookingId: booking.id,
        gateway: input.wallet,
        tranId,
        amountPaisa: booking.pricePaisa,
        status: "verified",
        rawResponse: { mode: "demo", outcome: "success" },
      });

      return tx
        .update(bookings)
        .set({ status: "confirmed", updatedAt: now })
        .where(eq(bookings.id, booking.id))
        .returning();
    });

    await sendBookingConfirmedSms({
      phone: updated.contactPhone,
      bookingCode: updated.code,
      amountTaka: Math.round(updated.pricePaisa / 100),
    });

    return {
      resultStatus: "success" as const,
      booking: updated,
      tranId,
    };
  }

  const tripDurationMins = Math.max(
    60,
    Math.round((booking.endAt.getTime() - booking.startAt.getTime()) / 60000)
  );
  const { slots } = buildSlotTimestamps(
    booking.startAt,
    tripDurationMins,
    RENTAL_CONFIG.turnaroundBufferMinutes
  );

  if (input.outcome === "late") {
    const [updated] = await db.transaction(async (tx) => {
      await tx.delete(carSlots).where(eq(carSlots.bookingId, booking.id));

      const [payment] = await tx
        .insert(payments)
        .values({
          bookingId: booking.id,
          gateway: input.wallet,
          tranId,
          amountPaisa: booking.pricePaisa,
          status: "late_received",
          rawResponse: { mode: "demo", outcome: "late_after_expiry" },
        })
        .returning();

      await tx.insert(refunds).values({
        paymentId: payment.id,
        amountPaisa: booking.pricePaisa,
        reason: "Payment received after 15-minute hold expiry (demo simulation).",
        status: "requested",
      });

      return tx
        .update(bookings)
        .set({ status: "expired", updatedAt: now })
        .where(eq(bookings.id, booking.id))
        .returning();
    });

    return {
      resultStatus: "late" as const,
      booking: updated,
      tranId,
    };
  }

  try {
    const [updated] = await db.transaction(async (tx) => {
      await tx.delete(carSlots).where(eq(carSlots.bookingId, booking.id));
      await tx.delete(driverSlots).where(eq(driverSlots.bookingId, booking.id));
      await tx.insert(carSlots).values(
        slots.map((slot) => ({
          carId: booking.carId,
          slot,
          bookingId: booking.id,
        }))
      );
      if (booking.driverId) {
        const assignedDriverId = booking.driverId;
        await tx.insert(driverSlots).values(
          slots.map((slot) => ({
            driverId: assignedDriverId,
            slot,
            bookingId: booking.id,
          }))
        );
      }

      await tx.insert(payments).values({
        bookingId: booking.id,
        gateway: input.wallet,
        tranId,
        amountPaisa: booking.pricePaisa,
        status: "verified",
        rawResponse: { mode: "demo", recoveredAfterExpiry: true },
      });

      return tx
        .update(bookings)
        .set({ status: "confirmed", updatedAt: now })
        .where(eq(bookings.id, booking.id))
        .returning();
    });

    await sendBookingConfirmedSms({
      phone: updated.contactPhone,
      bookingCode: updated.code,
      amountTaka: Math.round(updated.pricePaisa / 100),
    });

    return {
      resultStatus: "success" as const,
      booking: updated,
      tranId,
    };
  } catch (err) {
    if (!isPgUniqueViolation(err)) throw err;

    const [updated] = await db.transaction(async (tx) => {
      const [payment] = await tx
        .insert(payments)
        .values({
          bookingId: booking.id,
          gateway: input.wallet,
          tranId,
          amountPaisa: booking.pricePaisa,
          status: "late_received",
          rawResponse: { mode: "demo", slotTakenAfterExpiry: true },
        })
        .returning();

      await tx.insert(refunds).values({
        paymentId: payment.id,
        amountPaisa: booking.pricePaisa,
        reason: "Paid after hold expiry and car slot was already taken.",
        status: "requested",
      });

      return tx
        .update(bookings)
        .set({ status: "expired", updatedAt: now })
        .where(eq(bookings.id, booking.id))
        .returning();
    });

    return {
      resultStatus: "late" as const,
      booking: updated,
      tranId,
    };
  }
}

export function formatBookingRouteLabel(params: {
  fromName?: string | null;
  toName?: string | null;
  distanceKm?: number | null;
  tripType?: string | null;
  tripDays?: number | null;
  routeName?: { en: string; bn: string } | null;
}): { en: string; bn: string } {
  if (params.tripType === "body_only") {
    const d = Math.max(1, params.tripDays ?? 1);
    const label = `Body Rent Only (${d} ${d === 1 ? "day" : "days"}) • Fuel, Driver & Tolls Guest Side`;
    return { en: label, bn: label };
  }
  if (params.fromName && params.toName) {
    const kmSuffix =
      params.distanceKm && params.distanceKm > 0
        ? ` (${params.distanceKm} km)`
        : "";
    const typeTag =
      params.tripType && params.tripType !== "drop_off"
        ? ` • ${formatTripTypeLabel(params.tripType, params.tripDays ?? 1)}`
        : "";
    const label = `${params.fromName} → ${params.toName}${kmSuffix}${typeTag}`;
    return { en: label, bn: label };
  }
  if (params.routeName) {
    return params.routeName;
  }
  return { en: "Custom Trip", bn: "কাস্টম ট্রিপ" };
}

export { routes };
