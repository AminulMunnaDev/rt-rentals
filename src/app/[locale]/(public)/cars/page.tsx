import { CarFront } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized, type CarType, type RentalMode } from "@/lib/demo-catalog";
import { searchAvailableCars } from "@/server/services/availability";
import { getTomorrowDateIso } from "@/lib/dates";
import { toLocaleDigits } from "@/lib/format";
import { TripSearchForm } from "@/components/search/TripSearchForm";
import { CarCard } from "@/components/cars/CarCard";
import { CarSilhouette, PageCarBanner } from "@/components/automotive/CarMotifs";
import { StaggerGrid } from "@/components/motion/MotionPrimitives";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";

const CAR_TYPES: { id: CarType | "all"; en: string; bn: string }[] = [
  { id: "all", en: "All rides", bn: "সব গাড়ি" },
  { id: "sedan", en: "Sedan", bn: "সেডান" },
  { id: "crossover", en: "Crossover", bn: "ক্রসওভার" },
  { id: "mpv", en: "7-Seater MPV", bn: "৭ সিট এমপিভি" },
  { id: "suv", en: "SUV", bn: "এসইউভি" },
];

export default async function CarsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    route?: string;
    mode?: string;
    date?: string;
    time?: string;
    type?: string;
  }>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  const appLocale = locale as AppLocale;
  setRequestLocale(appLocale);

  const mode: RentalMode =
    query.mode === "self_drive" ? "self_drive" : "with_driver";
  const date = query.date ?? getTomorrowDateIso();
  const time = query.time ?? "09:00";
  const selectedType = (query.type as CarType | "all" | undefined) ?? "all";

  const [t, tSearch, availability] = await Promise.all([
    getTranslations("carsPage"),
    getTranslations("search"),
    searchAvailableCars({
      routeSlugOrId: query.route,
      date,
      time,
      mode,
    }),
  ]);

  const route = availability.route;
  const filteredCars = availability.cars.filter(
    (car) => selectedType === "all" || car.type === selectedType
  );

  function buildFilterHref(nextType: string) {
    const sp = new URLSearchParams({
      route: route?.slug ?? "",
      mode,
      date,
      time,
      ...(nextType !== "all" ? { type: nextType } : {}),
    });
    return `/cars?${sp.toString()}`;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <PageCarBanner
        eyebrow={mode === "with_driver" ? tSearch("withDriver") : tSearch("selfDrive")}
        title={t("title")}
        subtitle={
          route
            ? `${getLocalized(route.name, appLocale)} • ${t("resultsCount", {
                count: toLocaleDigits(filteredCars.length, appLocale),
              })}`
            : t("resultsCount", {
                count: toLocaleDigits(filteredCars.length, appLocale),
              })
        }
        rightSlot={
          <Badge tone="secondary" className="bg-white/12 text-white">
            {toLocaleDigits(`${date} • ${time}`, appLocale)}
          </Badge>
        }
      />

      <TripSearchForm
        compact
        routes={availability.allRoutes.map((r) => ({ slug: r.slug, name: r.name }))}
        initialRouteSlug={route?.slug}
        initialMode={mode}
        initialDate={date}
        initialTime={time}
      />

      {/* Vehicle Class Silhouette Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CAR_TYPES.map((item) => {
          const active = selectedType === item.id;
          return (
            <Link
              key={item.id}
              href={buildFilterHref(item.id)}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-2xl px-4 text-xs font-bold transition-all",
                active
                  ? "bg-ink text-white shadow-xs"
                  : "border border-border-warm bg-surface text-ink-muted hover:border-ink/25 hover:text-ink"
              )}
            >
              <CarSilhouette
                type={item.id}
                className={cn("h-4 w-8", active ? "text-accent" : "text-primary")}
              />
              <span>{appLocale === "bn" ? item.bn : item.en}</span>
            </Link>
          );
        })}
      </div>

      {filteredCars.length === 0 ? (
        <Card className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <CarFront className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-bold text-ink">{t("noResultsTitle")}</h2>
          <p className="mt-1.5 max-w-md text-sm text-ink-muted">
            {t("noResultsDesc")}
          </p>
          <Link
            href={`/cars?route=${route?.slug ?? ""}&mode=with_driver&date=${date}&time=${time}`}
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
        <StaggerGrid className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCars.map((car) => (
            <CarCard
              key={car.id}
              car={car}
              pricePaisa={car.pricePaisa}
              locale={appLocale}
              routeSlug={route?.slug ?? ""}
              mode={mode}
              date={date}
              time={time}
            />
          ))}
        </StaggerGrid>
      )}
    </div>
  );
}
