import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Clock,
  Cog,
  Fuel,
  Info,
  KeyRound,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized, type RentalMode } from "@/lib/demo-catalog";
import { getPublicCatalog, resolvePricePaisa } from "@/server/services/catalog";
import { getTomorrowDateIso } from "@/lib/dates";
import { formatPaisa, toLocaleDigits } from "@/lib/format";
import { HoldCarButton } from "@/components/booking/HoldCarButton";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";

export default async function CarDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{
    route?: string;
    mode?: string;
    date?: string;
    time?: string;
  }>;
}) {
  const { locale, id } = await params;
  const query = await searchParams;
  const appLocale = locale as AppLocale;
  setRequestLocale(appLocale);

  const [t, tFleet, tSearch, catalog] = await Promise.all([
    getTranslations("carDetail"),
    getTranslations("fleet"),
    getTranslations("search"),
    getPublicCatalog(),
  ]);

  const car = catalog.cars.find((item) => item.slug === id || item.id === id);
  if (!car) {
    notFound();
  }

  const route =
    catalog.routes.find(
      (item) => item.slug === query.route || item.id === query.route
    ) ?? catalog.routes[0];

  const requestedMode: RentalMode =
    query.mode === "self_drive" && car.modes.includes("self_drive")
      ? "self_drive"
      : "with_driver";

  const date = query.date ?? getTomorrowDateIso();
  const time = query.time ?? "09:00";

  const pricePaisa = route
    ? resolvePricePaisa(catalog.prices, route.id, car.type, requestedMode)
    : 450000;

  const supportsBothModes =
    car.modes.includes("with_driver") && car.modes.includes("self_drive");

  function modeSwitchHref(nextMode: RentalMode) {
    const sp = new URLSearchParams({
      route: route?.slug ?? "",
      mode: nextMode,
      date,
      time,
    });
    return `/cars/${car?.slug}?${sp.toString()}`;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 sm:pb-16 sm:pt-10">
      <Link
        href={`/cars?route=${route?.slug ?? ""}&mode=${requestedMode}&date=${date}&time=${time}`}
        className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-surface px-3.5 py-1.5 text-xs font-bold text-ink-muted transition-colors hover:border-primary/40 hover:text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{t("backToCars")}</span>
      </Link>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card className="overflow-hidden">
            <div className="relative aspect-[16/10] bg-surface-warm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={car.image}
                alt={getLocalized(car.name, appLocale)}
                width={960}
                height={600}
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface/92 px-3 py-1 text-xs font-bold text-secondary shadow-xs backdrop-blur-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
                  {tFleet("availableNow")}
                </span>
                {car.accentBadge && (
                  <Badge tone="accent">
                    {getLocalized(car.accentBadge, appLocale)}
                  </Badge>
                )}
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-ink-subtle">
                    {getLocalized(car.typeLabel, appLocale)}
                  </p>
                  <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                    {getLocalized(car.name, appLocale)}
                  </h1>
                </div>
                <span className="rounded-xl border border-border-warm bg-surface-warm px-3 py-1 font-mono text-xs font-bold text-ink-muted">
                  {car.plate}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-2xl border border-border-warm/60 bg-surface-warm/70 p-3">
                  <Users className="mb-1.5 h-4 w-4 text-primary" aria-hidden="true" />
                  <span className="block text-xs font-bold text-ink">
                    {tFleet("seats", {
                      count: toLocaleDigits(car.seats, appLocale),
                    })}
                  </span>
                </div>
                <div className="rounded-2xl border border-border-warm/60 bg-surface-warm/70 p-3">
                  <Briefcase className="mb-1.5 h-4 w-4 text-secondary" aria-hidden="true" />
                  <span className="block text-xs font-bold text-ink">
                    {toLocaleDigits(car.luggage, appLocale)} Bags
                  </span>
                </div>
                <div className="rounded-2xl border border-border-warm/60 bg-surface-warm/70 p-3">
                  <Cog className="mb-1.5 h-4 w-4 text-ink-muted" aria-hidden="true" />
                  <span className="block text-xs font-bold text-ink">
                    {getLocalized(car.transmission, appLocale)}
                  </span>
                </div>
                <div className="rounded-2xl border border-border-warm/60 bg-surface-warm/70 p-3">
                  <Fuel className="mb-1.5 h-4 w-4 text-primary" aria-hidden="true" />
                  <span className="block text-xs font-bold text-ink">
                    {getLocalized(car.fuelType, appLocale)}
                  </span>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-bold text-ink">
              {t("includedTitle")}
            </h2>
            <ul className="grid gap-3 text-sm text-ink sm:grid-cols-2">
              {[
                t("inclusions.cleanCar"),
                t("inclusions.fixedFare"),
                requestedMode === "with_driver"
                  ? t("inclusions.driver")
                  : t("inclusions.selfDriveCheck"),
                t("inclusions.support"),
              ].map((line) => (
                <li
                  key={line}
                  className="flex items-start gap-2.5 rounded-2xl bg-surface-warm/60 p-3"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                  <span className="leading-snug">{line}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-ink">
              <Info className="h-5 w-5 text-primary" aria-hidden="true" />
              {t("rulesTitle")}
            </h2>
            <ul className="space-y-2.5 text-sm leading-relaxed text-ink-muted">
              <li>• {t("rules.fuel")}</li>
              <li>• {t("rules.buffer")}</li>
              <li>• {t("rules.docs")}</li>
            </ul>
          </Card>
        </div>

        <div className="hidden lg:col-span-5 lg:block">
          <Card className="sticky top-24 p-6">
            {/* Instant Mode Switcher when vehicle supports both */}
            {supportsBothModes ? (
              <div className="mb-4 grid grid-cols-2 rounded-2xl border border-border-warm bg-surface-warm p-1">
                <Link
                  href={modeSwitchHref("with_driver")}
                  className={cn(
                    "flex min-h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-all",
                    requestedMode === "with_driver"
                      ? "bg-surface text-ink shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  <UserCheck className="h-3.5 w-3.5 text-secondary" />
                  <span>{tSearch("withDriver")}</span>
                </Link>
                <Link
                  href={modeSwitchHref("self_drive")}
                  className={cn(
                    "flex min-h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-all",
                    requestedMode === "self_drive"
                      ? "bg-surface text-ink shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  <KeyRound className="h-3.5 w-3.5 text-primary" />
                  <span>{tSearch("selfDrive")}</span>
                </Link>
              </div>
            ) : (
              <div className="mb-4">
                <Badge tone="secondary">
                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {tSearch("withDriver")}
                </Badge>
              </div>
            )}

            <div className="mb-2 flex items-center justify-between gap-2">
              {route && (
                <p className="text-sm font-bold text-ink">
                  {getLocalized(route.name, appLocale)}
                </p>
              )}
            </div>
            <Badge tone="accent" className="mb-3">
              {toLocaleDigits(`${date} • ${time}`, appLocale)}
            </Badge>
            {route && (
              <p className="text-xs leading-relaxed text-ink-muted">
                {getLocalized(route.subtitle, appLocale)}
              </p>
            )}

            <div className="my-5 rounded-2xl border border-border-warm bg-surface-warm/80 p-4">
              <span className="block text-xs font-semibold text-ink-muted">
                {t("totalPrice")}
              </span>
              <span className="mt-1 block text-4xl font-bold tabular-nums tracking-tight text-ink">
                {formatPaisa(pricePaisa, appLocale)}
              </span>
            </div>

            <HoldCarButton
              carSlug={car.slug}
              routeSlug={route?.slug ?? ""}
              mode={requestedMode}
              date={date}
              time={time}
              label={t("proceedCheckout")}
              size="lg"
            />

            <p className="mt-3.5 flex items-center justify-center gap-1.5 text-center text-xs font-medium text-ink-muted">
              <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>{t("holdNote")}</span>
            </p>

            <div className="mt-5 flex items-center gap-2 rounded-2xl bg-secondary-soft px-3.5 py-2.5 text-xs font-semibold text-secondary">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t("inclusions.fixedFare")}</span>
            </div>
          </Card>
        </div>
      </div>

      {/* 360px Mobile-First Frosted Sticky Book Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border-warm bg-surface/92 px-4 py-3 shadow-[0_-10px_28px_-12px_rgba(27,31,42,0.2)] backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div>
            <span className="block text-[11px] font-semibold text-ink-muted">
              {t("totalPrice")}
            </span>
            <span className="text-xl font-bold tabular-nums tracking-tight text-ink">
              {formatPaisa(pricePaisa, appLocale)}
            </span>
          </div>
          <HoldCarButton
            carSlug={car.slug}
            routeSlug={route?.slug ?? ""}
            mode={requestedMode}
            date={date}
            time={time}
            label={t("proceedCheckout")}
            size="md"
            className="w-48 shrink-0"
          />
        </div>
      </div>
    </div>
  );
}
