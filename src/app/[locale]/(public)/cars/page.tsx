import { Calendar, CarFront, MapPin, Navigation } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import type { CarType } from "@/lib/demo-catalog";
import {
  DEFAULT_DEPARTURE,
  DEFAULT_DESTINATION,
  estimateDurationMinutes,
  estimateRoadDistanceKm,
  findPresetPlaceByName,
  type GeoPoint,
} from "@/lib/bangladesh-places";
import { searchAvailableCars } from "@/server/services/availability";
import { getPublicCatalog } from "@/server/services/catalog";
import { getTomorrowDateIso } from "@/lib/dates";
import { toLocaleDigits } from "@/lib/format";
import { CarCard } from "@/components/cars/CarCard";
import { buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";

const CAR_TYPES: { id: CarType | "all"; en: string; bn: string }[] = [
  { id: "all", en: "All vehicles", bn: "সব গাড়ি" },
  { id: "sedan", en: "Sedan", bn: "সেডান" },
  { id: "crossover", en: "Crossover", bn: "ক্রসওভার" },
  { id: "mpv", en: "7-Seat MPV", bn: "৭ সিট এমপিভি" },
  { id: "suv", en: "VIP SUV", bn: "এসইউভি" },
];

export default async function CarsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    from?: string;
    fromLat?: string;
    fromLng?: string;
    to?: string;
    toLat?: string;
    toLng?: string;
    km?: string;
    mins?: string;
    date?: string;
    returnDate?: string;
    time?: string;
    type?: string;
  }>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  const appLocale = locale as AppLocale;
  setRequestLocale(appLocale);

  const hasCustomRoute = Boolean(query.from || query.to || query.km);

  const fromPreset = findPresetPlaceByName(query.from);
  const toPreset = findPresetPlaceByName(query.to);

  const departure: GeoPoint = {
    name: query.from || fromPreset?.name || DEFAULT_DEPARTURE.name,
    lat: Number(query.fromLat) || fromPreset?.lat || DEFAULT_DEPARTURE.lat,
    lng: Number(query.fromLng) || fromPreset?.lng || DEFAULT_DEPARTURE.lng,
  };

  const destination: GeoPoint = {
    name: query.to || toPreset?.name || DEFAULT_DESTINATION.name,
    lat: Number(query.toLat) || toPreset?.lat || DEFAULT_DESTINATION.lat,
    lng: Number(query.toLng) || toPreset?.lng || DEFAULT_DESTINATION.lng,
  };

  const distanceKm =
    Number(query.km) > 0
      ? Math.round(Number(query.km))
      : estimateRoadDistanceKm(
          departure.lat,
          departure.lng,
          destination.lat,
          destination.lng
        );

  const durationMinutes =
    Number(query.mins) > 0
      ? Math.round(Number(query.mins))
      : estimateDurationMinutes(distanceKm);

  const date = query.date ?? getTomorrowDateIso();
  const time = query.time ?? "09:00";
  const selectedType = (query.type as CarType | "all" | undefined) ?? "all";

  const t = await getTranslations("carsPage");

  const carsWithPrices = hasCustomRoute
    ? (
        await searchAvailableCars({
          distanceKm,
          durationMinutes,
          date,
          time,
        })
      ).cars
    : (await getPublicCatalog()).cars.map((car) => ({
        ...car,
        pricePaisa: undefined as number | undefined,
      }));

  const filteredCars = carsWithPrices.filter(
    (car) => selectedType === "all" || car.type === selectedType
  );

  function buildRouteQuery(extra?: Record<string, string>) {
    return new URLSearchParams({
      from: departure.name,
      fromLat: departure.lat.toFixed(5),
      fromLng: departure.lng.toFixed(5),
      to: destination.name,
      toLat: destination.lat.toFixed(5),
      toLng: destination.lng.toFixed(5),
      km: String(distanceKm),
      mins: String(durationMinutes),
      date,
      time,
      ...extra,
    }).toString();
  }

  function buildFilterHref(typeId: CarType | "all") {
    if (hasCustomRoute) {
      return `/cars?${buildRouteQuery(typeId !== "all" ? { type: typeId } : {})}`;
    }
    return typeId === "all" ? "/cars" : `/cars?type=${typeId}`;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-6 py-10 lg:px-8 lg:py-12">
      {/* Fleet Header (no eyebrow) */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-[-0.025em] text-ink sm:text-4xl">
            {hasCustomRoute
              ? appLocale === "bn"
                ? "আপনার রুটের জন্য উপলব্ধ গাড়ি"
                : "Available cars for your route"
              : appLocale === "bn"
              ? "আমাদের সব গাড়ি দেখুন"
              : "Explore our chauffeur fleet"}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
            {appLocale === "bn"
              ? "প্রতিটি গাড়ির নিজস্ব যাচাইকৃত ড্রাইভার এবং আলাদা দৈনিক বডি ভাড়া রয়েছে।"
              : "Every vehicle includes its own verified driver. Compare daily body rent, per-km rates, and cabin specs."}
          </p>
        </div>

        {hasCustomRoute && (
          <Link
            href={`/?${buildRouteQuery()}#route-planner`}
            className={buttonClasses({ variant: "outline", size: "sm" })}
          >
            <MapPin className="h-4 w-4 text-primary-text" strokeWidth={1.5} aria-hidden="true" />
            <span>
              {appLocale === "bn" ? "ম্যাপে রুট পরিবর্তন" : "Edit route on map"}
            </span>
          </Link>
        )}
      </div>

      {/* Selected Route Summary Well */}
      {hasCustomRoute && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-surface-warm px-5 py-4 text-sm">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-2 font-semibold text-ink">
              <Navigation
                className="h-4 w-4 text-primary-text"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span>
                {departure.name} to {destination.name}
              </span>
            </span>
            <span className="rounded-md bg-surface px-2.5 py-0.5 text-xs font-semibold tabular-nums text-ink">
              {toLocaleDigits(distanceKm, appLocale)} km
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs tabular-nums text-ink-muted">
              <Calendar className="h-3.5 w-3.5 text-ink-subtle" strokeWidth={1.5} aria-hidden="true" />
              <span>
                {date}, {time}
              </span>
            </span>
            <span className="text-xs text-ink-subtle">
              {appLocale === "bn" ? "হাইওয়ে টোল ব্যতীত" : "Tolls excluded"}
            </span>
          </div>

          <Link
            href="/cars"
            className="text-xs font-medium text-ink-muted transition-colors duration-150 hover:text-ink"
          >
            {appLocale === "bn" ? "রুট মুছুন" : "Clear route"}
          </Link>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-warm pb-5">
        <p className="text-sm font-medium text-ink-muted">
          {hasCustomRoute
            ? t("resultsCount", {
                count: toLocaleDigits(filteredCars.length, appLocale),
              })
            : appLocale === "bn"
            ? `মোট ${toLocaleDigits(filteredCars.length, appLocale)}টি গাড়ি`
            : `${filteredCars.length} vehicles available`}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {CAR_TYPES.map((item) => {
            const active = selectedType === item.id;
            return (
              <Link
                key={item.id}
                href={buildFilterHref(item.id)}
                className={cn(
                  "inline-flex h-9 items-center rounded-lg px-4 text-sm font-medium transition-colors duration-150",
                  active
                    ? "bg-charcoal text-charcoal-ink"
                    : "border border-border-warm bg-surface text-ink-muted hover:border-border-strong hover:text-ink"
                )}
              >
                {appLocale === "bn" ? item.bn : item.en}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Cars Grid */}
      {filteredCars.length === 0 ? (
        <Card className="p-12 text-center">
          <CarFront
            className="mx-auto h-8 w-8 text-ink-subtle"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="mt-4 text-base font-semibold text-ink">
            {t("noResultsTitle")}
          </p>
          <p className="mt-1 text-sm text-ink-muted">{t("noResultsDesc")}</p>
          <Link
            href={buildFilterHref("all")}
            className={buttonClasses({
              variant: "primary",
              size: "md",
              className: "mt-6",
            })}
          >
            {t("resetFilters")}
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCars.map((car, idx) => (
            <CarCard
              key={car.id}
              car={car}
              locale={appLocale}
              priority={idx < 3}
              pricePaisa={hasCustomRoute ? car.pricePaisa : undefined}
              distanceKm={hasCustomRoute ? distanceKm : undefined}
              detailHref={
                hasCustomRoute
                  ? `/cars/${car.slug}?${buildRouteQuery()}`
                  : `/cars/${car.slug}`
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
