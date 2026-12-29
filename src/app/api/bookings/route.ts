import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { bookings, cars, routes } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { CACHE_KEYS, cacheDel } from "@/server/lib/redis";
import { getCurrentUser } from "@/server/auth/session";
import {
  BookingError,
  createBookingHold,
  formatBookingRouteLabel,
  SlotConflictError,
} from "@/server/services/booking";
import { expireOverdueBookings } from "@/server/services/availability";

const createBookingSchema = z
  .object({
    carId: z.string().min(1),
    tripType: z
      .enum(["drop_off", "round_trip", "round_trip_stay", "body_only"])
      .default("drop_off"),
    days: z.coerce.number().int().min(1).max(30).default(1),
    fromName: z.string().trim().max(160).optional(),
    toName: z.string().trim().max(160).optional(),
    distanceKm: z.coerce.number().int().min(0).max(1500).optional(),
    durationMinutes: z.coerce.number().int().min(30).max(2880).optional(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid date (YYYY-MM-DD) required"),
    time: z.string().regex(/^\d{2}:\d{2}$/, "Valid time (HH:mm) required"),
    pickupAddress: z.string().trim().max(240).optional(),
    contactPhone: z
      .string()
      .trim()
      .regex(/^(\+?88)?01[3-9]\d{8}$/, "Valid BD mobile number required")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.tripType !== "body_only") {
      if (!data.fromName || data.fromName.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Departure location is required for distance trips.",
        });
      }
      if (!data.toName || data.toName.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Destination location is required for distance trips.",
        });
      }
      if (!data.distanceKm || data.distanceKm < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Valid road distance is required.",
        });
      }
    }
  });

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  await expireOverdueBookings();
  const db = getDb();

  const rows = await db
    .select({
      booking: bookings,
      carName: cars.name,
      carSlug: cars.slug,
      carPlate: cars.plate,
      carImages: cars.images,
      routeName: routes.name,
    })
    .from(bookings)
    .innerJoin(cars, eq(bookings.carId, cars.id))
    .leftJoin(routes, eq(bookings.routeId, routes.id))
    .where(eq(bookings.userId, user.id))
    .orderBy(desc(bookings.createdAt));

  return NextResponse.json({
    bookings: rows.map((r) => ({
      ...r.booking,
      carName: r.carName,
      carSlug: r.carSlug,
      carPlate: r.carPlate,
      carImage: r.carImages[0] ?? "/images/car-sedan.jpg",
      routeName: formatBookingRouteLabel({
        fromName: r.booking.fromName,
        toName: r.booking.toName,
        distanceKm: r.booking.distanceKm,
        tripType: r.booking.tripType,
        tripDays: r.booking.tripDays,
        routeName: r.routeName,
      }),
    })),
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in with Phone OTP before holding a car." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid booking request" },
        { status: 400 }
      );
    }

    const booking = await createBookingHold({
      userId: user.id,
      carSlugOrId: parsed.data.carId,
      tripType: parsed.data.tripType,
      days: parsed.data.days,
      fromName: parsed.data.fromName,
      toName: parsed.data.toName,
      distanceKm: parsed.data.distanceKm,
      durationMinutes: parsed.data.durationMinutes,
      date: parsed.data.date,
      time: parsed.data.time,
      pickupAddress: parsed.data.pickupAddress,
      contactPhone: parsed.data.contactPhone ?? user.phone,
    });

    await cacheDel(CACHE_KEYS.ADMIN_ANALYTICS);
    return NextResponse.json({ booking }, { status: 201 });
  } catch (err) {
    if (err instanceof SlotConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/bookings failed:", err);
    return NextResponse.json(
      { error: "Could not create booking hold right now." },
      { status: 500 }
    );
  }
}
