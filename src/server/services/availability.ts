import { and, asc, eq, inArray, lte } from "drizzle-orm";
import { bookings, carSlots, cars, drivers, driverSlots } from "@/server/db/schema";
import { getDb, isDatabaseConfigured } from "@/server/lib/db";
import { RENTAL_CONFIG } from "@/server/lib/config";
import {
  calculateTripFareBreakdown,
  estimateDurationMinutes,
} from "@/lib/bangladesh-places";
import { buildSlotTimestamps, parseDhakaDateTime } from "./slots";
import type { CatalogCar } from "./catalog";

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
  distanceKm: number;
  durationMinutes?: number;
  date?: string;
  time?: string;
}): Promise<{
  cars: AvailableCarResult[];
  distanceKm: number;
  durationMinutes: number;
  expiredReleased: number;
}> {
  const expiredReleased = await expireOverdueBookings();
  const db = getDb();

  const distanceKm = Math.max(1, Math.round(params.distanceKm));
  const durationMinutes =
    params.durationMinutes && params.durationMinutes > 0
      ? Math.round(params.durationMinutes)
      : estimateDurationMinutes(distanceKm);

  const activeCars = await db
    .select({
      car: cars,
      driver: {
        id: drivers.id,
        name: drivers.name,
        phone: drivers.phone,
        licenceNo: drivers.licenceNo,
      },
    })
    .from(cars)
    .leftJoin(drivers, eq(cars.driverId, drivers.id))
    .where(eq(cars.active, true))
    .orderBy(asc(cars.createdAt));

  let busyCarIds = new Set<string>();

  if (params.date && params.time) {
    try {
      const startAt = parseDhakaDateTime(params.date, params.time);
      const { slots } = buildSlotTimestamps(
        startAt,
        durationMinutes,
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
    .filter(({ car }) => !busyCarIds.has(car.id))
    .map(({ car, driver }) => ({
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
      modes: ["with_driver"],
      perKmPaisa: car.perKmPaisa,
      minFarePaisa: car.minFarePaisa,
      bodyRentPaisa: car.bodyRentPaisa,
      driver: driver?.id ? driver : null,
      accentBadge: car.accentBadge ?? null,
      active: car.active,
      pricePaisa: calculateTripFareBreakdown({
        tripType: "drop_off",
        days: 1,
        distanceKm,
        perKmPaisa: car.perKmPaisa,
        bodyRentPaisa: car.bodyRentPaisa,
        minFarePaisa: car.minFarePaisa,
      }).totalPaisa,
    }));

  return {
    cars: availableCars,
    distanceKm,
    durationMinutes,
    expiredReleased,
  };
}
