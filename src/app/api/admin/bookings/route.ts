import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import {
  bookings,
  carSlots,
  cars,
  driverSlots,
  drivers,
  payments,
  refunds,
  routes,
  users,
} from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { CACHE_KEYS, cacheDel } from "@/server/lib/redis";
import { getStripe, isStripeConfigured } from "@/server/lib/stripe";
import { requireRole } from "@/server/auth/session";
import { expireOverdueBookings } from "@/server/services/availability";
import { buildSlotTimestamps } from "@/server/services/slots";
import { RENTAL_CONFIG } from "@/server/lib/config";
import { formatBookingRouteLabel } from "@/server/services/booking";
import { sendDriverAssignedSms } from "@/server/services/sms";

const adminBookingActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("assign_driver"),
    bookingId: z.string().uuid(),
    driverId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("transition_status"),
    bookingId: z.string().uuid(),
    status: z.enum(["ongoing", "completed", "cancelled"]),
  }),
  z.object({
    action: z.literal("approve_refund"),
    refundId: z.string().uuid(),
  }),
]);

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: string; cause?: { code?: string } };
  return e.code === "23505" || e.cause?.code === "23505";
}

export async function GET() {
  const staff = await requireRole(["staff", "admin"]);
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await expireOverdueBookings();
  const db = getDb();

  const [bookingRows, refundRows] = await Promise.all([
    db
      .select({
        booking: bookings,
        customerPhone: users.phone,
        customerName: users.name,
        carName: cars.name,
        carPlate: cars.plate,
        routeName: routes.name,
      })
      .from(bookings)
      .innerJoin(users, eq(bookings.userId, users.id))
      .innerJoin(cars, eq(bookings.carId, cars.id))
      .leftJoin(routes, eq(bookings.routeId, routes.id))
      .orderBy(desc(bookings.createdAt)),
    db
      .select({
        refund: refunds,
        paymentTranId: payments.tranId,
        bookingId: payments.bookingId,
      })
      .from(refunds)
      .innerJoin(payments, eq(refunds.paymentId, payments.id))
      .orderBy(desc(refunds.createdAt)),
  ]);

  return NextResponse.json({
    bookings: bookingRows.map((r) => ({
      ...r.booking,
      customerPhone: r.customerPhone,
      customerName: r.customerName,
      carName: r.carName,
      carPlate: r.carPlate,
      routeName: formatBookingRouteLabel({
        fromName: r.booking.fromName,
        toName: r.booking.toName,
        distanceKm: r.booking.distanceKm,
        tripType: r.booking.tripType,
        tripDays: r.booking.tripDays,
        routeName: r.routeName,
      }),
    })),
    refunds: refundRows.map((r) => ({
      ...r.refund,
      paymentTranId: r.paymentTranId,
      bookingId: r.bookingId,
    })),
  });
}

export async function PATCH(request: Request) {
  const staff = await requireRole(["staff", "admin"]);
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = adminBookingActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid action" },
      { status: 400 }
    );
  }

  const db = getDb();
  const data = parsed.data;

  if (data.action === "assign_driver") {
    const [booking] = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, data.bookingId))
      .limit(1);

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    if (booking.mode !== "with_driver") {
      return NextResponse.json(
        { error: "Cannot assign a driver to a self-drive booking." },
        { status: 400 }
      );
    }

    const [driver] = await db
      .select()
      .from(drivers)
      .where(eq(drivers.id, data.driverId))
      .limit(1);
    if (!driver || !driver.active) {
      return NextResponse.json({ error: "Driver not active" }, { status: 400 });
    }

    const durationMinutes = Math.max(
      60,
      Math.round((booking.endAt.getTime() - booking.startAt.getTime()) / 60000)
    );

    const { slots } = buildSlotTimestamps(
      booking.startAt,
      durationMinutes,
      RENTAL_CONFIG.turnaroundBufferMinutes
    );

    try {
      await db.transaction(async (tx) => {
        await tx.delete(driverSlots).where(eq(driverSlots.bookingId, booking.id));
        await tx.insert(driverSlots).values(
          slots.map((slot) => ({
            driverId: driver.id,
            slot,
            bookingId: booking.id,
          }))
        );
        await tx
          .update(bookings)
          .set({ driverId: driver.id, updatedAt: new Date() })
          .where(eq(bookings.id, booking.id));
      });
      await sendDriverAssignedSms({
        phone: booking.contactPhone,
        bookingCode: booking.code,
        driverName: driver.name,
        driverPhone: driver.phone,
      });
      return NextResponse.json({ ok: true });
    } catch (err) {
      if (isPgUniqueViolation(err)) {
        return NextResponse.json(
          { error: "This driver is already assigned to another overlapping trip." },
          { status: 409 }
        );
      }
      throw err;
    }
  }

  if (data.action === "transition_status") {
    const [booking] = await db
      .select()
      .from(bookings)
      .where(eq(bookings.id, data.bookingId))
      .limit(1);

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    // APP_FLOW.md rule: car cannot be handed over unless docStatus is not_required or approved
    if (
      data.status === "ongoing" &&
      booking.docStatus !== "not_required" &&
      booking.docStatus !== "approved"
    ) {
      return NextResponse.json(
        {
          error:
            "Cannot hand over car: self-drive NID and driving licence must be approved first.",
        },
        { status: 400 }
      );
    }

    await db.transaction(async (tx) => {
      await tx
        .update(bookings)
        .set({ status: data.status, updatedAt: new Date() })
        .where(eq(bookings.id, booking.id));

      if (data.status === "cancelled" || data.status === "completed") {
        await tx.delete(carSlots).where(eq(carSlots.bookingId, booking.id));
        await tx.delete(driverSlots).where(eq(driverSlots.bookingId, booking.id));
      }
    });

    return NextResponse.json({ ok: true });
  }

  // approve_refund — Admin only per PRD.md
  if (staff.role !== "admin") {
    return NextResponse.json(
      { error: "Only Admins can approve refunds." },
      { status: 403 }
    );
  }

  const [refund] = await db
    .select()
    .from(refunds)
    .where(eq(refunds.id, data.refundId))
    .limit(1);

  if (!refund) {
    return NextResponse.json({ error: "Refund not found" }, { status: 404 });
  }

  const [payment] = await db
    .select()
    .from(payments)
    .where(eq(payments.id, refund.paymentId))
    .limit(1);

  let finalRefundStatus: "approved" | "processed" = "approved";
  if (payment?.gateway === "stripe" && isStripeConfigured()) {
    const raw = payment.rawResponse as Record<string, unknown> | null;
    const paymentIntentId =
      typeof raw?.paymentIntentId === "string" ? raw.paymentIntentId : null;
    if (paymentIntentId) {
      try {
        const stripe = getStripe();
        await stripe.refunds.create({
          payment_intent: paymentIntentId,
          amount: refund.amountPaisa,
        });
        finalRefundStatus = "processed";
      } catch (err) {
        console.error("Stripe refund API call failed:", err);
        return NextResponse.json(
          { error: "Stripe refund failed. Please check Stripe Dashboard." },
          { status: 502 }
        );
      }
    }
  }

  await db.transaction(async (tx) => {
    await tx
      .update(refunds)
      .set({
        status: finalRefundStatus,
        approvedBy: staff.id,
        updatedAt: new Date(),
      })
      .where(eq(refunds.id, refund.id));

    if (payment) {
      await tx
        .update(bookings)
        .set({ status: "cancelled", updatedAt: new Date() })
        .where(eq(bookings.id, payment.bookingId));
      await tx.delete(carSlots).where(eq(carSlots.bookingId, payment.bookingId));
      await tx
        .delete(driverSlots)
        .where(eq(driverSlots.bookingId, payment.bookingId));
    }
  });

  await cacheDel(CACHE_KEYS.ADMIN_ANALYTICS);
  return NextResponse.json({ ok: true, status: finalRefundStatus });
}
