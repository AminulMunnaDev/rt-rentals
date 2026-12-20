import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { bookings, cars, routes } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { expireOverdueBookings } from "@/server/services/availability";
import { formatBookingRouteLabel } from "@/server/services/booking";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await expireOverdueBookings();
  const { id } = await context.params;
  const db = getDb();

  const whereClause =
    user.role === "admin" || user.role === "staff"
      ? eq(bookings.id, id)
      : and(eq(bookings.id, id), eq(bookings.userId, user.id));

  const [row] = await db
    .select({
      booking: bookings,
      carName: cars.name,
      carPlate: cars.plate,
      carImages: cars.images,
      routeName: routes.name,
    })
    .from(bookings)
    .innerJoin(cars, eq(bookings.carId, cars.id))
    .leftJoin(routes, eq(bookings.routeId, routes.id))
    .where(whereClause)
    .limit(1);

  if (!row) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  return NextResponse.json({
    booking: {
      ...row.booking,
      carName: row.carName,
      carPlate: row.carPlate,
      carImage: row.carImages[0] ?? "/images/car-sedan.jpg",
      routeName: formatBookingRouteLabel({
        fromName: row.booking.fromName,
        toName: row.booking.toName,
        distanceKm: row.booking.distanceKm,
        routeName: row.routeName,
      }),
    },
  });
}
