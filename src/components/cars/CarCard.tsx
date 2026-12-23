import { ArrowRight, Briefcase, Cog, Fuel, UserCheck, Users } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized } from "@/lib/demo-catalog";
import type { CatalogCar } from "@/server/services/catalog";
import { formatPaisa, toLocaleDigits } from "@/lib/format";
import { Card } from "@/components/ui/Card";
import { buttonClasses } from "@/components/ui/Button";

interface CarCardProps {
  car: CatalogCar;
  locale: AppLocale;
  pricePaisa?: number;
  distanceKm?: number;
  detailHref: string;
  priority?: boolean;
}

export async function CarCard({
  car,
  locale,
  pricePaisa,
  distanceKm,
  detailHref,
  priority = false,
}: CarCardProps) {
  const t = await getTranslations("fleet");
  const perKmTaka = Math.round(car.perKmPaisa / 100);
  const minFareTaka = Math.round(car.minFarePaisa / 100);

  return (
    <Card interactive className="group flex flex-col overflow-hidden">
      <Link
        href={detailHref}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-surface-warm"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={car.image}
          alt={getLocalized(car.name, locale)}
          width={640}
          height={400}
          decoding="async"
          loading={priority ? "eager" : "lazy"}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <span className="absolute left-3.5 top-3.5 inline-flex max-w-[85%] items-center gap-1.5 rounded-full bg-surface/92 px-3 py-1 text-[11px] font-semibold text-secondary shadow-2xs backdrop-blur-sm">
          <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {car.driver ? car.driver.name : t("driverIncluded")}
          </span>
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
            {getLocalized(car.typeLabel, locale)}
          </p>
          <span className="rounded-md bg-surface-warm px-2 py-0.5 text-[10px] font-bold tracking-wide text-ink-muted">
            AC
          </span>
        </div>

        <Link
          href={detailHref}
          className="mt-1 block text-lg font-bold tracking-tight text-ink transition-colors group-hover:text-primary"
        >
          {getLocalized(car.name, locale)}
        </Link>

        <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-medium text-ink-muted">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-surface-warm/70 px-2.5 py-1.5">
            <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            {t("seats", { count: toLocaleDigits(car.seats, locale) })}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-surface-warm/70 px-2.5 py-1.5">
            <Briefcase className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
            {toLocaleDigits(car.luggage, locale)} bags
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-surface-warm/70 px-2.5 py-1.5">
            <Cog className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
            <span className="truncate">{getLocalized(car.transmission, locale)}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-surface-warm/70 px-2.5 py-1.5">
            <Fuel className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
            <span className="truncate">{getLocalized(car.fuelType, locale)}</span>
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-border-warm pt-5">
          <div>
            {pricePaisa && distanceKm ? (
              <>
                <p className="text-2xl font-bold tabular-nums tracking-tight text-ink">
                  {formatPaisa(pricePaisa, locale)}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-ink-muted">
                  ৳{toLocaleDigits(perKmTaka, locale)}/km ×{" "}
                  {toLocaleDigits(distanceKm, locale)} km • Excl. tolls
                </p>
              </>
            ) : (
              <>
                <p className="text-2xl font-bold tabular-nums tracking-tight text-ink">
                  ৳{toLocaleDigits(perKmTaka, locale)}
                  <span className="text-sm font-semibold text-ink-muted">
                    /km
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-ink-muted">
                  Min ৳{toLocaleDigits(minFareTaka.toLocaleString("en-IN"), locale)} • Excl. tolls
                </p>
              </>
            )}
          </div>

          <Link
            href={detailHref}
            className={buttonClasses({ variant: "primary", size: "sm" })}
          >
            <span>
              {pricePaisa
                ? t("viewDetails")
                : locale === "bn"
                ? "বিস্তারিত"
                : "Car Info"}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
