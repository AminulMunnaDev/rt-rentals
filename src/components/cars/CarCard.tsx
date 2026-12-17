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
}

export async function CarCard({
  car,
  pricePaisa,
  locale,
  routeSlug,
  mode,
  date,
  time,
}: CarCardProps) {
  const t = await getTranslations("fleet");

  const query = new URLSearchParams({
    route: routeSlug,
    mode,
    ...(date ? { date } : {}),
    ...(time ? { time } : {}),
  }).toString();

  return (
    <Card interactive className="flex flex-col overflow-hidden">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-warm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={car.image}
          alt={getLocalized(car.name, locale)}
          className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
          loading="lazy"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge tone="secondary">{t("availableNow")}</Badge>
          {car.accentBadge && (
            <Badge tone="accent">{getLocalized(car.accentBadge, locale)}</Badge>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            {getLocalized(car.typeLabel, locale)}
          </p>
          <h3 className="mt-0.5 text-lg font-bold text-ink">
            {getLocalized(car.name, locale)}
          </h3>
        </div>

        <div className="mb-4 flex flex-wrap gap-2 text-xs font-medium text-ink-muted">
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
            <p className="text-xs font-medium text-ink-muted">
              {t("fixedTripPrice")}
            </p>
            <p className="text-2xl font-bold tracking-tight text-ink">
              {formatPaisa(pricePaisa, locale)}
            </p>
          </div>

          <Link
            href={`/cars/${car.slug}?${query}`}
            className={buttonClasses({ variant: "primary", size: "sm" })}
          >
            <span>{t("viewDetails")}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
