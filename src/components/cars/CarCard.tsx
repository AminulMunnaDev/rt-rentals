import { Cog, Fuel, UserCheck, Users } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized } from "@/lib/demo-catalog";
import type { CatalogCar } from "@/server/services/catalog";
import { formatPaisa, toLocaleDigits } from "@/lib/format";
import { cn } from "@/lib/cn";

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
  const bodyRentTaka = Math.round(car.bodyRentPaisa / 100);

  return (
    <article className="group tactile-card tactile-card-interactive flex min-w-0 flex-col overflow-hidden rounded-2xl">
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
          className="car-image-zoom h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-charcoal/65 to-transparent" />
        <span className="absolute left-3 top-3 rounded-lg bg-surface/95 px-2.5 py-1 text-[11px] font-semibold text-secondary shadow-xs backdrop-blur-xs">
          {t("availableNow")}
        </span>
        <span className="absolute right-3 top-3 rounded-lg bg-charcoal/80 px-2 py-1 font-mono text-[10px] font-semibold text-white backdrop-blur-xs">
          {car.plate.replace(/^DHAKA METRO-/i, "DM-")}
        </span>
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-5 p-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs text-ink-subtle">
            <span>{getLocalized(car.typeLabel, locale)}</span>
            <span className="font-mono tabular-nums">
              {car.plate.replace(/^DHAKA METRO-/i, "DM-")}
            </span>
          </div>

          <div>
            <h3 className="font-display text-lg font-bold leading-snug text-ink">
              <Link
                href={detailHref}
                className="transition-colors duration-150 hover:text-primary-text"
              >
                {getLocalized(car.name, locale)}
              </Link>
            </h3>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
              <UserCheck
                className="h-3.5 w-3.5 shrink-0 text-secondary"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span className="truncate">
                {car.driver ? `Driver: ${car.driver.name}` : t("driverIncluded")}
              </span>
            </p>
          </div>

          <dl className="grid grid-cols-3 gap-2 border-y border-border-warm py-3 text-xs text-ink-muted">
            <div className="flex items-center gap-1.5">
              <Users
                className="h-4 w-4 shrink-0 text-ink-subtle"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <dd className="truncate tabular-nums">
                {t("seats", { count: toLocaleDigits(car.seats, locale) })}
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Cog
                className="h-4 w-4 shrink-0 text-ink-subtle"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <dd className="truncate">
                {getLocalized(car.transmission, locale)}
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Fuel
                className="h-4 w-4 shrink-0 text-ink-subtle"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <dd className="truncate">
                {getLocalized(car.fuelType, locale)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex items-end justify-between gap-3">
          <div>
            {pricePaisa && distanceKm ? (
              <>
                <p className="font-display text-2xl font-bold tabular-nums leading-none text-ink">
                  {formatPaisa(pricePaisa, locale)}
                </p>
                <p className="mt-1 text-xs tabular-nums text-ink-muted">
                  Body ৳{toLocaleDigits(bodyRentTaka.toLocaleString("en-IN"), locale)} +{" "}
                  {toLocaleDigits(distanceKm, locale)} km (excl. tolls)
                </p>
              </>
            ) : (
              <>
                <p className="font-display text-2xl font-bold tabular-nums leading-none text-ink">
                  ৳{toLocaleDigits(bodyRentTaka.toLocaleString("en-IN"), locale)}
                  <span className="ml-1 font-sans text-xs font-normal text-ink-subtle">
                    /day
                  </span>
                </p>
                <p className="mt-1 text-xs tabular-nums text-ink-muted">
                  Body rent + ৳{toLocaleDigits(perKmTaka, locale)}/km
                </p>
              </>
            )}
          </div>

          <Link
            href={detailHref}
            className={cn(
              "inline-flex h-9 shrink-0 items-center rounded-xl px-3.5 text-xs font-semibold transition-all duration-150",
              pricePaisa
                ? "bg-primary text-primary-ink hover:bg-primary-hover"
                : "bg-charcoal text-charcoal-ink group-hover:bg-primary group-hover:text-primary-ink"
            )}
          >
            {pricePaisa
              ? locale === "bn"
                ? "বুক করুন"
                : "Select"
              : locale === "bn"
              ? "বিস্তারিত"
              : "Details"}
          </Link>
        </div>
      </div>
    </article>
  );
}
