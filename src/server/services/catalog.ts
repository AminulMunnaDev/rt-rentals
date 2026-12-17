import { asc, eq } from "drizzle-orm";
import { cars, routePrices, routes } from "@/server/db/schema";
import { getDb, isDatabaseConfigured } from "@/server/lib/db";
import {
  DEMO_CARS,
  DEMO_ROUTES,
  getLowestRoutePricePaisa,
  getPricePaisa,
  type CarType,
  type LocalizedText,
  type RentalMode,
} from "@/lib/demo-catalog";

export interface CatalogRoute {
  id: string;
  slug: string;
  name: LocalizedText;
  subtitle: LocalizedText;
  tag: LocalizedText;
  durationMinutes: number;
  distanceKm: number;
  popular: boolean;
  active: boolean;
}

export interface CatalogCar {
  id: string;
  slug: string;
  name: LocalizedText;
  type: CarType;
  typeLabel: LocalizedText;
  plate: string;
  seats: number;
  luggage: number;
  transmission: LocalizedText;
  fuelType: LocalizedText;
  image: string;
  images: string[];
  modes: RentalMode[];
  accentBadge: LocalizedText | null;
  active: boolean;
}

export interface PriceEntry {
  routeId: string;
  carType: CarType;
  mode: RentalMode;
  pricePaisa: number;
}

export interface CatalogSnapshot {
  routes: CatalogRoute[];
  cars: CatalogCar[];
  prices: PriceEntry[];
  source: "postgres" | "fallback";
}

function getFallbackSnapshot(): CatalogSnapshot {
  const fallbackRoutes: CatalogRoute[] = DEMO_ROUTES.map((r) => ({
    ...r,
    slug: r.id,
    popular: Boolean(r.popular),
    active: true,
  }));
  const fallbackCars: CatalogCar[] = DEMO_CARS.map((c) => ({
    ...c,
    slug: c.id,
    images: [c.image],
    accentBadge: c.accentBadge ?? null,
    active: true,
  }));
  const fallbackPrices: PriceEntry[] = [];
  for (const r of DEMO_ROUTES) {
    for (const carType of ["sedan", "crossover", "mpv", "suv"] as CarType[]) {
      for (const mode of ["with_driver", "self_drive"] as RentalMode[]) {
        fallbackPrices.push({
          routeId: r.id,
          carType,
          mode,
          pricePaisa: getPricePaisa(r.id, carType, mode),
        });
      }
    }
  }
  return {
    routes: fallbackRoutes,
    cars: fallbackCars,
    prices: fallbackPrices,
    source: "fallback",
  };
}

export async function getPublicCatalog(): Promise<CatalogSnapshot> {
  if (!isDatabaseConfigured()) {
    return getFallbackSnapshot();
  }

  try {
    const db = getDb();
    const [dbRoutes, dbCars, dbPrices] = await Promise.all([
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

    return {
      routes: dbRoutes.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        subtitle: r.subtitle,
        tag: r.tag,
        durationMinutes: r.durationMinutes,
        distanceKm: r.distanceKm,
        popular: r.popular,
        active: r.active,
      })),
      cars: dbCars.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        type: c.type,
        typeLabel: c.typeLabel,
        plate: c.plate,
        seats: c.seats,
        luggage: c.luggage,
        transmission: c.transmission,
        fuelType: c.fuelType,
        image: c.images[0] ?? "/images/car-sedan.jpg",
        images: c.images,
        modes: c.modes.filter(
          (m): m is RentalMode => m === "with_driver" || m === "self_drive"
        ),
        accentBadge: c.accentBadge ?? null,
        active: c.active,
      })),
      prices: dbPrices.map((p) => ({
        routeId: p.routeId,
        carType: p.carType,
        mode: p.mode,
        pricePaisa: p.pricePaisa,
      })),
      source: "postgres",
    };
  } catch (err) {
    console.error("Failed to query PostgreSQL catalog, falling back:", err);
    return getFallbackSnapshot();
  }
}

export function resolvePricePaisa(
  prices: PriceEntry[],
  routeId: string,
  carType: CarType,
  mode: RentalMode
): number {
  const match = prices.find(
    (p) => p.routeId === routeId && p.carType === carType && p.mode === mode
  );
  if (match) return match.pricePaisa;
  return getPricePaisa("dhaka-city-day", carType, mode);
}

export function resolveLowestRoutePricePaisa(
  prices: PriceEntry[],
  routeId: string
): number {
  const matches = prices.filter((p) => p.routeId === routeId);
  if (matches.length === 0) return getLowestRoutePricePaisa(routeId);
  return Math.min(...matches.map((p) => p.pricePaisa));
}
