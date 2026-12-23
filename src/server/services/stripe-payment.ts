import type Stripe from "stripe";
import { and, eq } from "drizzle-orm";
import { bookings, carSlots, driverSlots, payments, refunds } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { RENTAL_CONFIG } from "@/server/lib/config";
import { CACHE_KEYS, cacheDel } from "@/server/lib/redis";
import { buildSlotTimestamps } from "./slots";
import { sendBookingConfirmedSms } from "./sms";

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: string; cause?: { code?: string } };
  return e.code === "23505" || e.cause?.code === "23505";
}

export interface StripeSettlementResult {
  resultStatus: "success" | "failed" | "late";
  bookingId: string;
  bookingCode: string;
  tranId: string;
  amountPaisa: number;
}

/**
 * Idempotently settles a completed Stripe Checkout Session against PostgreSQL.
 * Safe to invoke from both the Stripe webhook and server-side return verification.
 */
export async function settleStripeCheckoutSession(
  session: Stripe.Checkout.Session
): Promise<StripeSettlementResult | null> {
  const bookingId = session.metadata?.bookingId;
  if (!bookingId) return null;

  const db = getDb();
  const now = new Date();
  const tranId = session.id;
  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id ?? null;

  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  if (!booking) return null;

  // Idempotency: if this session was already settled or booking already confirmed
  const [existingPayment] = await db
    .select()
    .from(payments)
    .where(eq(payments.tranId, tranId))
    .limit(1);

  if (existingPayment?.status === "verified" || booking.status === "confirmed") {
    return {
      resultStatus: "success",
      bookingId: booking.id,
      bookingCode: booking.code,
      tranId,
      amountPaisa: booking.pricePaisa,
    };
  }

  if (existingPayment?.status === "late_received") {
    return {
      resultStatus: "late",
      bookingId: booking.id,
      bookingCode: booking.code,
      tranId,
      amountPaisa: booking.pricePaisa,
    };
  }

  // Verify Stripe reports paid and exact amount + currency match
  const currencyOk = (session.currency ?? "").toLowerCase() === "bdt";
  const amountOk =
    typeof session.amount_total === "number" &&
    session.amount_total === booking.pricePaisa;

  if (session.payment_status !== "paid" || !currencyOk || !amountOk) {
    if (existingPayment) {
      await db
        .update(payments)
        .set({
          status: "failed",
          rawResponse: {
            mode: "stripe",
            sessionId: session.id,
            paymentIntentId,
            paymentStatus: session.payment_status,
            currency: session.currency,
            amountTotal: session.amount_total,
          },
        })
        .where(eq(payments.id, existingPayment.id));
    }
    return {
      resultStatus: "failed",
      bookingId: booking.id,
      bookingCode: booking.code,
      tranId,
      amountPaisa: booking.pricePaisa,
    };
  }

  const rawPayload = {
    mode: "stripe",
    sessionId: session.id,
    paymentIntentId,
    currency: session.currency,
    amountTotal: session.amount_total,
    paymentStatus: session.payment_status,
  };

  const holdStillActive =
    booking.status === "pending_payment" && booking.holdExpiresAt > now;

  if (holdStillActive) {
    const [updated] = await db.transaction(async (tx) => {
      if (existingPayment) {
        await tx
          .update(payments)
          .set({ status: "verified", rawResponse: rawPayload })
          .where(eq(payments.id, existingPayment.id));
      } else {
        await tx.insert(payments).values({
          bookingId: booking.id,
          gateway: "stripe",
          tranId,
          amountPaisa: booking.pricePaisa,
          status: "verified",
          rawResponse: rawPayload,
        });
      }

      return tx
        .update(bookings)
        .set({ status: "confirmed", updatedAt: now })
        .where(eq(bookings.id, booking.id))
        .returning();
    });

    await cacheDel(CACHE_KEYS.ADMIN_ANALYTICS);
    await sendBookingConfirmedSms({
      phone: updated.contactPhone,
      bookingCode: updated.code,
      amountTaka: Math.round(updated.pricePaisa / 100),
    });

    return {
      resultStatus: "success",
      bookingId: updated.id,
      bookingCode: updated.code,
      tranId,
      amountPaisa: updated.pricePaisa,
    };
  }

  // Late payment after 15-min hold expired: try to re-lock car_slots atomically
  const tripDurationMins = Math.max(
    60,
    Math.round((booking.endAt.getTime() - booking.startAt.getTime()) / 60000)
  );
  const { slots } = buildSlotTimestamps(
    booking.startAt,
    tripDurationMins,
    RENTAL_CONFIG.turnaroundBufferMinutes
  );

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

      if (existingPayment) {
        await tx
          .update(payments)
          .set({
            status: "verified",
            rawResponse: { ...rawPayload, recoveredAfterExpiry: true },
          })
          .where(eq(payments.id, existingPayment.id));
      } else {
        await tx.insert(payments).values({
          bookingId: booking.id,
          gateway: "stripe",
          tranId,
          amountPaisa: booking.pricePaisa,
          status: "verified",
          rawResponse: { ...rawPayload, recoveredAfterExpiry: true },
        });
      }

      return tx
        .update(bookings)
        .set({ status: "confirmed", updatedAt: now })
        .where(eq(bookings.id, booking.id))
        .returning();
    });

    await cacheDel(CACHE_KEYS.ADMIN_ANALYTICS);
    await sendBookingConfirmedSms({
      phone: updated.contactPhone,
      bookingCode: updated.code,
      amountTaka: Math.round(updated.pricePaisa / 100),
    });

    return {
      resultStatus: "success",
      bookingId: updated.id,
      bookingCode: updated.code,
      tranId,
      amountPaisa: updated.pricePaisa,
    };
  } catch (err) {
    if (!isPgUniqueViolation(err)) throw err;

    // Car was already taken by another customer -> queue automatic full refund
    await db.transaction(async (tx) => {
      let paymentId = existingPayment?.id;
      if (existingPayment) {
        await tx
          .update(payments)
          .set({
            status: "late_received",
            rawResponse: { ...rawPayload, slotTakenAfterExpiry: true },
          })
          .where(eq(payments.id, existingPayment.id));
      } else {
        const [inserted] = await tx
          .insert(payments)
          .values({
            bookingId: booking.id,
            gateway: "stripe",
            tranId,
            amountPaisa: booking.pricePaisa,
            status: "late_received",
            rawResponse: { ...rawPayload, slotTakenAfterExpiry: true },
          })
          .returning();
        paymentId = inserted.id;
      }

      if (paymentId) {
        const [existingRefund] = await tx
          .select()
          .from(refunds)
          .where(eq(refunds.paymentId, paymentId))
          .limit(1);

        if (!existingRefund) {
          await tx.insert(refunds).values({
            paymentId,
            amountPaisa: booking.pricePaisa,
            reason:
              "Stripe payment received after hold expiry and car slot was already taken.",
            status: "requested",
          });
        }
      }

      await tx
        .update(bookings)
        .set({ status: "expired", updatedAt: now })
        .where(eq(bookings.id, booking.id));
    });

    await cacheDel(CACHE_KEYS.ADMIN_ANALYTICS);

    return {
      resultStatus: "late",
      bookingId: booking.id,
      bookingCode: booking.code,
      tranId,
      amountPaisa: booking.pricePaisa,
    };
  }
}

export async function markStripeSessionExpired(sessionId: string): Promise<void> {
  const db = getDb();
  await db
    .update(payments)
    .set({ status: "failed" })
    .where(and(eq(payments.tranId, sessionId), eq(payments.status, "initiated")));
}
