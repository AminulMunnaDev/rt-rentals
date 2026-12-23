import { ArrowUpRight, UserCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized } from "@/lib/demo-catalog";
import type { CatalogCar } from "@/server/services/catalog";
import { formatPaisa, toLocaleDigits } from "@/lib/format";
import { Card } from "@/components/ui/Card";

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
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-ink/55 via-ink/15 to-transparent" />
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="inline-flex max-w-[78%] items-center gap-1.5 rounded-lg bg-surface/94 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-xs backdrop-blur-sm">
            <UserCheck className="h-3.5 w-3.5 shrink-0 text-secondary" aria-hidden="true" />
            <span className="truncate">
              {car.driver ? car.driver.name : t("driverIncluded")}
            </span>
          </span>
          <span className="rounded-md bg-ink/75 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white backdrop-blur-xs">
            AC
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
            {getLocalized(car.typeLabel, locale)}
          </p>
          <span className="font-mono text-[10px] font-medium text-ink-subtle">
            {car.plate.replace(/^DHAKA METRO-/i, "DM-")}
          </span>
        </div>

        <Link
          href={detailHref}
          className="mt-1 block text-[17px] font-bold tracking-tight text-ink transition-colors group-hover:text-primary"
        >
          {getLocalized(car.name, locale)}
        </Link>

        {/* Clean editorial inline spec strip */}
        <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-ink-muted">
          <span>{t("seats", { count: toLocaleDigits(car.seats, locale) })}</span>
          <span className="text-border-strong">·</span>
          <span>{toLocaleDigits(car.luggage, locale)} bags</span>
          <span className="text-border-strong">·</span>
          <span>{getLocalized(car.transmission, locale)}</span>
          <span className="text-border-strong">·</span>
          <span>{getLocalized(car.fuelType, locale)}</span>
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-border-warm pt-4">
          <div>
            {pricePaisa && distanceKm ? (
              <>
                <p className="text-xl font-bold tabular-nums tracking-tight text-ink">
                  {formatPaisa(pricePaisa, locale)}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-ink-muted">
                  ৳{toLocaleDigits(perKmTaka, locale)}/km ×{" "}
                  {toLocaleDigits(distanceKm, locale)} km · Excl. tolls
                </p>
              </>
            ) : (
              <>
                <p className="text-xl font-bold tabular-nums tracking-tight text-ink">
                  ৳{toLocaleDigits(perKmTaka, locale)}
                  <span className="text-xs font-semibold text-ink-muted">
                    /km
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-ink-muted">
                  Min ৳{toLocaleDigits(minFareTaka.toLocaleString("en-IN"), locale)} · Excl. tolls
                </p>
              </>
            )}
          </div>

          <Link
            href={detailHref}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-border-warm bg-canvas px-3.5 text-xs font-semibold text-ink transition-all duration-150 group-hover:border-ink group-hover:bg-ink group-hover:text-white"
          >
            <span>
              {pricePaisa
                ? locale === "bn"
                  ? "বুক করুন"
                  : "Select"
                : locale === "bn"
                ? "বিস্তারিত"
                : "Details"}
            </span>
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </Card>
  );
}
