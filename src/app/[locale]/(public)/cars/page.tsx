import { CarFront } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized, type CarType, type RentalMode } from "@/lib/demo-catalog";
import { searchAvailableCars } from "@/server/services/availability";
import { toLocaleDigits } from "@/lib/format";
import { TripSearchForm } from "@/components/search/TripSearchForm";
import { CarCard } from "@/components/cars/CarCard";
import { StaggerGrid } from "@/components/motion/MotionPrimitives";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";

const CAR_TYPES: { id: CarType | "all"; en: string; bn: string }[] = [
  { id: "all", en: "All types", bn: "সব ধরন" },
  { id: "sedan", en: "Sedan", bn: "সেডান" },
  { id: "crossover", en: "Crossover", bn: "ক্রসওভার" },
  { id: "mpv", en: "7-Seater MPV", bn: "৭ সিট এমপিভি" },
  { id: "suv", en: "SUV", bn: "এসইউভি" },
];

function getTomorrowDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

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
  const date = query.date ?? getTomorrowDate();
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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6">
        <TripSearchForm
          compact
          routes={availability.allRoutes.map((r) => ({ slug: r.slug, name: r.name }))}
          initialRouteSlug={route?.slug}
          initialMode={mode}
          initialDate={date}
          initialTime={time}
        />
      </div>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge tone="secondary">
              {mode === "with_driver" ? tSearch("withDriver") : tSearch("selfDrive")}
            </Badge>
            {route && (
              <Badge tone="neutral">{getLocalized(route.name, appLocale)}</Badge>
            )}
            <Badge tone="accent">{toLocaleDigits(`${date} • ${time}`, appLocale)}</Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {t("resultsCount", {
              count: toLocaleDigits(filteredCars.length, appLocale),
            })}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {CAR_TYPES.map((item) => {
            const active = selectedType === item.id;
            return (
              <Link
                key={item.id}
                href={buildFilterHref(item.id)}
                className={cn(
                  "inline-flex min-h-10 items-center rounded-full px-4 text-xs font-semibold transition-all",
                  active
                    ? "bg-ink text-white shadow-xs"
                    : "border border-border-warm bg-surface text-ink-muted hover:border-ink/25 hover:text-ink"
                )}
              >
                {appLocale === "bn" ? item.bn : item.en}
              </Link>
            );
          })}
        </div>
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
