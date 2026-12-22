import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { bookings, carSlots, driverSlots, payments, refunds } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { CACHE_KEYS, cacheDel } from "@/server/lib/redis";
import { getCurrentUser } from "@/server/auth/session";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let reason = "Customer requested cancellation";
  try {
    const body = await request.json();
    if (typeof body?.reason === "string" && body.reason.trim()) {
      reason = body.reason.trim().slice(0, 200);
    }
  } catch {
    // Optional body
  }

  const db = getDb();
  const [booking] = await db
    .select()
    .from(bookings)
    .where(and(eq(bookings.id, id), eq(bookings.userId, user.id)))
    .limit(1);

  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  if (booking.status === "pending_payment") {
    await db.transaction(async (tx) => {
      await tx
        .update(bookings)
        .set({ status: "cancelled", updatedAt: new Date() })
        .where(eq(bookings.id, booking.id));
      await tx.delete(carSlots).where(eq(carSlots.bookingId, booking.id));
      await tx.delete(driverSlots).where(eq(driverSlots.bookingId, booking.id));
    });
    await cacheDel(CACHE_KEYS.ADMIN_ANALYTICS);
    return NextResponse.json({ ok: true, status: "cancelled" });
  }

  if (booking.status !== "confirmed") {
    return NextResponse.json(
      { error: "Only pending or confirmed bookings can be cancelled." },
      { status: 400 }
    );
  }

  const [verifiedPayment] = await db
    .select()
    .from(payments)
    .where(and(eq(payments.bookingId, booking.id), eq(payments.status, "verified")))
    .limit(1);

  if (verifiedPayment) {
    const [existingRefund] = await db
      .select()
      .from(refunds)
      .where(eq(refunds.paymentId, verifiedPayment.id))
      .limit(1);

    if (!existingRefund) {
      await db.insert(refunds).values({
        paymentId: verifiedPayment.id,
        amountPaisa: verifiedPayment.amountPaisa,
        reason,
        status: "requested",
      });
    }
  }

  await cacheDel(CACHE_KEYS.ADMIN_ANALYTICS);
  return NextResponse.json({
    ok: true,
    status: "cancellation_requested",
    message: "Cancellation & refund request sent for admin approval.",
  });
}
