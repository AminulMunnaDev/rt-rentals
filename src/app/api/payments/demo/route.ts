import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/server/auth/session";
import { BookingError, processDemoPayment } from "@/server/services/booking";

const demoPaymentPayloadSchema = z.object({
  bookingId: z.string().uuid(),
  wallet: z.enum(["bkash", "nagad", "rocket"]),
  outcome: z.enum(["success", "failed", "late"]),
  pickupAddress: z.string().trim().min(6),
  contactPhone: z
    .string()
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, "Valid BD phone number required"),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = demoPaymentPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payment details" },
        { status: 400 }
      );
    }

    const result = await processDemoPayment({
      bookingId: parsed.data.bookingId,
      userId: user.id,
      wallet: parsed.data.wallet,
      outcome: parsed.data.outcome,
      pickupAddress: parsed.data.pickupAddress,
      contactPhone: parsed.data.contactPhone,
    });

    return NextResponse.json({
      ok: true,
      resultStatus: result.resultStatus,
      tranId: result.tranId,
      bookingCode: result.booking.code,
      amountPaisa: result.booking.pricePaisa,
    });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/payments/demo failed:", err);
    return NextResponse.json(
      { error: "Could not process demo payment." },
      { status: 500 }
    );
  }
}
