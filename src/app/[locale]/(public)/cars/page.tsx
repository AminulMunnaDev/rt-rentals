import { Calendar, CarFront, MapPin, Navigation, UserCheck } from "lucide-react";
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
import { StaggerGrid } from "@/components/motion/MotionPrimitives";
import { Card } from "@/components/ui/Card";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";

const CAR_TYPES: { id: CarType | "all"; en: string; bn: string }[] = [
  { id: "all", en: "All Cars", bn: "সব গাড়ি" },
  { id: "sedan", en: "Sedan", bn: "সেডান" },
  { id: "crossover", en: "Crossover", bn: "ক্রসওভার" },
  { id: "mpv", en: "7-Seat MPV", bn: "৭ সিট এমপিভি" },
  { id: "suv", en: "SUV", bn: "এসইউভি" },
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
    <div className="mx-auto max-w-6xl space-y-8 px-5 py-10 sm:px-8 sm:py-12">
      {/* Clean Dedicated Fleet Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-soft px-3 py-1 text-xs font-bold text-secondary">
            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {appLocale === "bn"
                ? "শুধুমাত্র ড্রাইভারসহ ফ্লিট"
                : "Chauffeur-Driven Fleet Only"}
            </span>
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {hasCustomRoute
              ? appLocale === "bn"
                ? "আপনার রুটের জন্য উপলব্ধ গাড়ি"
                : "Available Cars for Your Route"
              : appLocale === "bn"
              ? "আমাদের সব গাড়ি দেখুন"
              : "Browse Our Cars"}
          </h1>
          <p className="text-sm text-ink-muted">
            {appLocale === "bn"
              ? "প্রতিটি গাড়ির প্রতি কিলোমিটার ভাড়া, সিট ও বিবরণ দেখুন। হাইওয়ে টোল আলাদা।"
              : "Compare per-km rates, seating, and luggage space. All cars include a verified driver; tolls excluded."}
          </p>
        </div>

        {hasCustomRoute && (
          <Link
            href={`/?${buildRouteQuery()}#route-planner`}
            className={buttonClasses({ variant: "outline", size: "sm" })}
          >
            <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>
              {appLocale === "bn" ? "ম্যাপে রুট পরিবর্তন" : "Edit Route on Map"}
            </span>
          </Link>
        )}
      </div>

      {/* Compact Selected Route Strip (only when arriving with a route from the Home Map) */}
      {hasCustomRoute && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border-warm bg-surface px-5 py-4 shadow-2xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <span className="inline-flex items-center gap-2 font-bold text-ink">
              <Navigation className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>
                {departure.name} → {destination.name}
              </span>
            </span>
            <span className="rounded-full bg-surface-warm px-3 py-0.5 text-xs font-bold tabular-nums text-ink">
              {toLocaleDigits(distanceKm, appLocale)} km
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
              <Calendar className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
              <span>
                {date} • {time}
              </span>
            </span>
            <span className="text-xs font-medium text-ink-muted">
              {appLocale === "bn" ? "টোল ব্যতীত" : "Excl. tolls"}
            </span>
          </div>

          <Link
            href="/cars"
            className="text-xs font-semibold text-ink-muted underline-offset-4 hover:text-ink hover:underline"
          >
            {appLocale === "bn" ? "সব গাড়ি (রুট ছাড়া)" : "Clear route"}
          </Link>
        </div>
      )}

      {/* Vehicle Class Filter Pills */}
      <div className="flex flex-col gap-4 border-b border-border-warm pb-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm font-semibold text-ink-muted">
          {hasCustomRoute
            ? t("resultsCount", {
                count: toLocaleDigits(filteredCars.length, appLocale),
              })
            : appLocale === "bn"
            ? `মোট ${toLocaleDigits(filteredCars.length, appLocale)}টি গাড়ি`
            : `${filteredCars.length} vehicles available`}
        </p>

        <div className="flex flex-wrap gap-2">
          {CAR_TYPES.map((item) => {
            const active = selectedType === item.id;
            return (
              <Link
                key={item.id}
                href={buildFilterHref(item.id)}
                className={cn(
                  "inline-flex h-10 items-center rounded-full px-4 text-xs font-semibold transition-colors",
                  active
                    ? "bg-ink text-white"
                    : "border border-border-warm bg-surface text-ink-muted hover:border-border-strong hover:text-ink"
                )}
              >
                {appLocale === "bn" ? item.bn : item.en}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Dedicated Cars Grid */}
      {filteredCars.length === 0 ? (
        <Card className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <CarFront className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-bold text-ink">{t("noResultsTitle")}</h2>
          <p className="mt-1.5 max-w-md text-sm text-ink-muted">
            {t("noResultsDesc")}
          </p>
          <Link
            href={buildFilterHref("all")}
            className={buttonClasses({
              variant: "primary",
              size: "sm",
              className: "mt-5",
            })}
          >
            {t("resetFilters")}
          </Link>
        </Card>
      ) : (
        <StaggerGrid className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
        </StaggerGrid>
      )}
    </div>
  );
}
