import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { bookings, cars, payments, routes } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { getStripe, isStripeConfigured } from "@/server/lib/stripe";
import { formatBookingRouteLabel } from "@/server/services/booking";
import { expireOverdueBookings } from "@/server/services/availability";

const stripeCheckoutSchema = z.object({
  bookingId: z.string().uuid(),
  pickupAddress: z.string().trim().min(6, "Enter a valid pickup address"),
  contactPhone: z
    .string()
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, "Valid Bangladesh phone number required"),
  locale: z.enum(["en", "bn"]).default("en"),
});

export async function POST(request: Request) {
  if (!isStripeConfigured()) {
    return NextResponse.json(
      { error: "Stripe is not configured on this server." },
      { status: 503 }
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in first." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = stripeCheckoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid checkout details" },
        { status: 400 }
      );
    }

    await expireOverdueBookings();
    const db = getDb();
    const now = new Date();

    const [row] = await db
      .select({
        booking: bookings,
        carName: cars.name,
        routeName: routes.name,
      })
      .from(bookings)
      .innerJoin(cars, eq(bookings.carId, cars.id))
      .leftJoin(routes, eq(bookings.routeId, routes.id))
      .where(
        and(eq(bookings.id, parsed.data.bookingId), eq(bookings.userId, user.id))
      )
      .limit(1);

    if (!row) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    if (row.booking.status === "confirmed") {
      return NextResponse.json(
        { error: "This booking is already paid and confirmed." },
        { status: 409 }
      );
    }

    if (
      row.booking.status !== "pending_payment" ||
      row.booking.holdExpiresAt <= now
    ) {
      return NextResponse.json(
        { error: "Your 15-minute slot hold has expired. Please hold the car again." },
        { status: 410 }
      );
    }

    // Save pickup address & contact phone before redirecting to Stripe
    await db
      .update(bookings)
      .set({
        pickupAddress: parsed.data.pickupAddress,
        contactPhone: parsed.data.contactPhone,
        updatedAt: now,
      })
      .where(eq(bookings.id, row.booking.id));

    const routeLabel = formatBookingRouteLabel({
      fromName: row.booking.fromName,
      toName: row.booking.toName,
      distanceKm: row.booking.distanceKm,
      tripType: row.booking.tripType,
      tripDays: row.booking.tripDays,
      routeName: row.routeName,
    }).en;

    const appUrl = (
      process.env.APP_URL?.trim() || new URL(request.url).origin
    ).replace(/\/$/, "");
    const locale = parsed.data.locale;

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "bdt",
            unit_amount: row.booking.pricePaisa,
            product_data: {
              name: `${row.carName.en} — ${routeLabel}`,
              description: `Chauffeur-driven rental • Ref ${row.booking.code} • Highway tolls excluded`,
            },
          },
        },
      ],
      metadata: {
        bookingId: row.booking.id,
        bookingCode: row.booking.code,
        userId: user.id,
      },
      success_url: `${appUrl}/${locale}/payment-result?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/${locale}/checkout/${row.booking.id}?stripe=cancelled`,
    });

    await db.insert(payments).values({
      bookingId: row.booking.id,
      gateway: "stripe",
      tranId: session.id,
      amountPaisa: row.booking.pricePaisa,
      status: "initiated",
      rawResponse: {
        mode: "stripe",
        sessionId: session.id,
      },
    });

    return NextResponse.json({
      ok: true,
      url: session.url,
      sessionId: session.id,
    });
  } catch (err) {
    console.error("POST /api/payments/stripe/checkout failed:", err);
    const message =
      err instanceof Error ? err.message : "Could not start Stripe checkout.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
