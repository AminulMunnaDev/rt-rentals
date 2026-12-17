import { and, asc, eq, inArray, lte } from "drizzle-orm";
import { bookings, carSlots, cars, driverSlots, routePrices, routes } from "@/server/db/schema";
import { getDb, isDatabaseConfigured } from "@/server/lib/db";
import { RENTAL_CONFIG } from "@/server/lib/config";
import type { RentalMode } from "@/lib/demo-catalog";
import { buildSlotTimestamps, parseDhakaDateTime } from "./slots";
import type { CatalogCar, CatalogRoute } from "./catalog";

/**
 * Expires all overdue pending_payment bookings and releases their car/driver slots.
 * Called lazily before search & booking holds, and as a scheduled cron backup.
 */
export async function expireOverdueBookings(): Promise<number> {
  if (!isDatabaseConfigured()) return 0;

  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const overdue = await tx
      .select({ id: bookings.id })
      .from(bookings)
      .where(
        and(
          eq(bookings.status, "pending_payment"),
          lte(bookings.holdExpiresAt, now)
        )
      );

    if (overdue.length === 0) return 0;

    const overdueIds = overdue.map((b) => b.id);

    await tx
      .update(bookings)
      .set({ status: "expired", updatedAt: now })
      .where(inArray(bookings.id, overdueIds));

    await tx.delete(carSlots).where(inArray(carSlots.bookingId, overdueIds));
    await tx.delete(driverSlots).where(inArray(driverSlots.bookingId, overdueIds));

    return overdueIds.length;
  });
}

export interface AvailableCarResult extends CatalogCar {
  pricePaisa: number;
}

export async function searchAvailableCars(params: {
  routeSlugOrId?: string;
  date?: string;
  time?: string;
  mode: RentalMode;
}): Promise<{
  route: CatalogRoute | null;
  cars: AvailableCarResult[];
  allRoutes: CatalogRoute[];
  expiredReleased: number;
}> {
  const expiredReleased = await expireOverdueBookings();
  const db = getDb();

  const [activeRoutes, activeCars, allPrices] = await Promise.all([
    db
      .select()
      .from(routes)
      .where(eq(routes.active, true))
      .orderBy(asc(routes.createdAt)),
    db
      .select()
      .from(cars)
      .where(eq(cars.active, true))
      .orderBy(asc(cars.createdAt)),
    db.select().from(routePrices),
  ]);

  const mappedRoutes: CatalogRoute[] = activeRoutes.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    subtitle: r.subtitle,
    tag: r.tag,
    durationMinutes: r.durationMinutes,
    distanceKm: r.distanceKm,
    popular: r.popular,
    active: r.active,
  }));

  const route =
    mappedRoutes.find(
      (r) => r.slug === params.routeSlugOrId || r.id === params.routeSlugOrId
    ) ??
    mappedRoutes[0] ??
    null;

  let busyCarIds = new Set<string>();

  if (route && params.date && params.time) {
    try {
      const startAt = parseDhakaDateTime(params.date, params.time);
      const { slots } = buildSlotTimestamps(
        startAt,
        route.durationMinutes,
        RENTAL_CONFIG.turnaroundBufferMinutes
      );

      if (slots.length > 0) {
        const blocked = await db
          .select({ carId: carSlots.carId })
          .from(carSlots)
          .where(inArray(carSlots.slot, slots));
        busyCarIds = new Set(blocked.map((b) => b.carId));
      }
    } catch {
      // Ignore malformed date/time filter
    }
  }

  const availableCars: AvailableCarResult[] = activeCars
    .filter((car) => car.modes.includes(params.mode) && !busyCarIds.has(car.id))
    .map((car) => {
      const priceRow = route
        ? allPrices.find(
            (p) =>
              p.routeId === route.id &&
              p.carType === car.type &&
              p.mode === params.mode
          )
        : undefined;

      return {
        id: car.id,
        slug: car.slug,
        name: car.name,
        type: car.type,
        typeLabel: car.typeLabel,
        plate: car.plate,
        seats: car.seats,
        luggage: car.luggage,
        transmission: car.transmission,
        fuelType: car.fuelType,
        image: car.images[0] ?? "/images/car-sedan.jpg",
        images: car.images,
        modes: car.modes.filter(
          (m): m is RentalMode => m === "with_driver" || m === "self_drive"
        ),
        accentBadge: car.accentBadge ?? null,
        active: car.active,
        pricePaisa: priceRow?.pricePaisa ?? 450000,
      };
    });

  return {
    route,
    cars: availableCars,
    allRoutes: mappedRoutes,
    expiredReleased,
  };
}
