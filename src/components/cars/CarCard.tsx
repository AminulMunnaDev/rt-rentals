import { ArrowRight, Briefcase, Cog, KeyRound, UserCheck, Users } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized, type RentalMode } from "@/lib/demo-catalog";
import type { CatalogCar } from "@/server/services/catalog";
import { formatPaisa, toLocaleDigits } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { buttonClasses } from "@/components/ui/Button";

interface CarCardProps {
  car: CatalogCar;
  pricePaisa: number;
  locale: AppLocale;
  routeSlug: string;
  mode: RentalMode;
  date?: string;
  time?: string;
  priority?: boolean;
}

export async function CarCard({
  car,
  pricePaisa,
  locale,
  routeSlug,
  mode,
  date,
  time,
  priority = false,
}: CarCardProps) {
  const t = await getTranslations("fleet");

  const query = new URLSearchParams({
    route: routeSlug,
    mode,
    ...(date ? { date } : {}),
    ...(time ? { time } : {}),
  }).toString();

  return (
    <Card interactive className="group flex flex-col overflow-hidden">
      <Link
        href={`/cars/${car.slug}?${query}`}
        className="relative block aspect-[16/10] w-full overflow-hidden showroom-stage"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={car.image}
          alt={getLocalized(car.name, locale)}
          width={640}
          height={400}
          decoding="async"
          loading={priority ? "eager" : "lazy"}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-ink/35 to-transparent"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface/92 px-2.5 py-1 text-[11px] font-bold text-secondary shadow-xs backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
            {t("availableNow")}
          </span>
          {car.accentBadge && (
            <Badge tone="accent">{getLocalized(car.accentBadge, locale)}</Badge>
          )}
        </div>
        <div className="absolute bottom-2.5 left-3">
          <span className="licence-plate">{car.plate}</span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
            {getLocalized(car.typeLabel, locale)}
          </p>
          <Link
            href={`/cars/${car.slug}?${query}`}
            className="mt-0.5 block text-lg font-bold tracking-tight text-ink transition-colors group-hover:text-primary"
          >
            {getLocalized(car.name, locale)}
          </Link>
        </div>

        <div className="mb-5 flex flex-wrap gap-1.5 text-xs font-semibold text-ink-muted">
          <span className="inline-flex items-center gap-1 rounded-xl bg-surface-warm px-2.5 py-1.5 text-ink">
            <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            {t("seats", { count: toLocaleDigits(car.seats, locale) })}
          </span>
          <span className="inline-flex items-center gap-1 rounded-xl bg-surface-warm px-2.5 py-1.5 text-ink">
            <Briefcase className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
            {toLocaleDigits(car.luggage, locale)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-xl bg-surface-warm px-2.5 py-1.5 text-ink">
            <Cog className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            {getLocalized(car.transmission, locale)}
          </span>
          {car.modes.includes("self_drive") ? (
            <span className="inline-flex items-center gap-1 rounded-xl bg-primary-soft px-2.5 py-1.5 text-primary">
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              {t("selfDriveReady")}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-xl bg-secondary-soft px-2.5 py-1.5 text-secondary">
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {t("driverIncluded")}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-border-warm pt-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
              {t("fixedTripPrice")}
            </p>
            <p className="text-2xl font-bold tabular-nums tracking-tight text-ink">
              {formatPaisa(pricePaisa, locale)}
            </p>
          </div>

          <Link
            href={`/cars/${car.slug}?${query}`}
            className={buttonClasses({ variant: "primary", size: "sm" })}
          >
            <span>{t("viewDetails")}</span>
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </Card>
  );
}
