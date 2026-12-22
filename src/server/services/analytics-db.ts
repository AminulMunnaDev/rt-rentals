import { eq } from "drizzle-orm";
import { bookings, cars, drivers, refunds, routes } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { CACHE_KEYS, cacheGetOrSet } from "@/server/lib/redis";
import { expireOverdueBookings } from "@/server/services/availability";
import { formatBookingRouteLabel } from "@/server/services/booking";
import { buildAnalyticsSnapshot, type AnalyticsSnapshot } from "./analytics";

const ADMIN_ANALYTICS_TTL_SECONDS = 60;

export async function getLiveAdminAnalytics(): Promise<AnalyticsSnapshot> {
  const { value } = await cacheGetOrSet<AnalyticsSnapshot>(
    CACHE_KEYS.ADMIN_ANALYTICS,
    ADMIN_ANALYTICS_TTL_SECONDS,
    async () => {
      await expireOverdueBookings();
      const db = getDb();

      const [bookingRows, carRows, driverRows, refundRows] = await Promise.all([
        db
          .select({
            status: bookings.status,
            mode: bookings.mode,
            pricePaisa: bookings.pricePaisa,
            startAt: bookings.startAt,
            fromName: bookings.fromName,
            toName: bookings.toName,
            distanceKm: bookings.distanceKm,
            carType: cars.type,
            routeName: routes.name,
          })
          .from(bookings)
          .innerJoin(cars, eq(bookings.carId, cars.id))
          .leftJoin(routes, eq(bookings.routeId, routes.id)),
        db.select({ active: cars.active }).from(cars),
        db.select({ active: drivers.active }).from(drivers),
        db
          .select({ amountPaisa: refunds.amountPaisa, status: refunds.status })
          .from(refunds),
      ]);

      const refundedPaisa = refundRows
        .filter((r) => r.status === "approved" || r.status === "processed")
        .reduce((sum, r) => sum + r.amountPaisa, 0);

      return buildAnalyticsSnapshot({
        bookings: bookingRows.map((b) => ({
          status: b.status,
          mode: b.mode,
          pricePaisa: b.pricePaisa,
          startAt: b.startAt,
          carType: b.carType,
          routeNameEn: formatBookingRouteLabel({
            fromName: b.fromName,
            toName: b.toName,
            distanceKm: b.distanceKm,
            routeName: b.routeName,
          }).en,
        })),
        activeCars: carRows.filter((c) => c.active).length,
        totalCars: carRows.length,
        activeDrivers: driverRows.filter((d) => d.active).length,
        refundedPaisa,
      });
    }
  );

  return value;
}
