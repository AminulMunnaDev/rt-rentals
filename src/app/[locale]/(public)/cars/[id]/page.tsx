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
import { formatPaisa, toLocaleDigits } from "@/lib/format";
import { HoldCarButton } from "@/components/booking/HoldCarButton";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

export const dynamic = "force-dynamic";

function getTomorrowDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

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

  const date = query.date ?? getTomorrowDate();
  const time = query.time ?? "09:00";

  const pricePaisa = route
    ? resolvePricePaisa(catalog.prices, route.id, car.type, requestedMode)
    : 450000;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 sm:pb-16 sm:pt-10">
      <Link
        href={`/cars?route=${route?.slug ?? ""}&mode=${requestedMode}&date=${date}&time=${time}`}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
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
                className="h-full w-full object-cover"
              />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <Badge tone="secondary">{tFleet("availableNow")}</Badge>
                {car.accentBadge && (
                  <Badge tone="accent">
                    {getLocalized(car.accentBadge, appLocale)}
                  </Badge>
                )}
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                {getLocalized(car.typeLabel, appLocale)}
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {getLocalized(car.name, appLocale)}
              </h1>

              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-2xl bg-surface-warm p-3">
                  <Users className="mb-1 h-4 w-4 text-primary" aria-hidden="true" />
                  <span className="block text-xs font-bold text-ink">
                    {tFleet("seats", {
                      count: toLocaleDigits(car.seats, appLocale),
                    })}
                  </span>
                </div>
                <div className="rounded-2xl bg-surface-warm p-3">
                  <Briefcase className="mb-1 h-4 w-4 text-secondary" aria-hidden="true" />
                  <span className="block text-xs font-bold text-ink">
                    {toLocaleDigits(car.luggage, appLocale)} Bags
                  </span>
                </div>
                <div className="rounded-2xl bg-surface-warm p-3">
                  <Cog className="mb-1 h-4 w-4 text-ink-muted" aria-hidden="true" />
                  <span className="block text-xs font-bold text-ink">
                    {getLocalized(car.transmission, appLocale)}
                  </span>
                </div>
                <div className="rounded-2xl bg-surface-warm p-3">
                  <Fuel className="mb-1 h-4 w-4 text-primary" aria-hidden="true" />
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
            <ul className="space-y-3 text-sm text-ink">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                <span>{t("inclusions.cleanCar")}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                <span>{t("inclusions.fixedFare")}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                <span>
                  {requestedMode === "with_driver"
                    ? t("inclusions.driver")
                    : t("inclusions.selfDriveCheck")}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                <span>{t("inclusions.support")}</span>
              </li>
            </ul>
          </Card>

          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-ink">
              <Info className="h-5 w-5 text-primary" aria-hidden="true" />
              {t("rulesTitle")}
            </h2>
            <ul className="space-y-3 text-sm leading-relaxed text-ink-muted">
              <li>• {t("rules.fuel")}</li>
              <li>• {t("rules.buffer")}</li>
              <li>• {t("rules.docs")}</li>
            </ul>
          </Card>
        </div>

        <div className="hidden lg:col-span-5 lg:block">
          <Card className="sticky top-24 p-6">
            <div className="mb-4 flex flex-wrap gap-2">
              <Badge tone="secondary">
                {requestedMode === "with_driver" ? (
                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {requestedMode === "with_driver"
                  ? tSearch("withDriver")
                  : tSearch("selfDrive")}
              </Badge>
              <Badge tone="accent">
                {toLocaleDigits(`${date} • ${time}`, appLocale)}
              </Badge>
            </div>

            {route && (
              <>
                <p className="text-sm font-semibold text-ink">
                  {getLocalized(route.name, appLocale)}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {getLocalized(route.subtitle, appLocale)}
                </p>
              </>
            )}

            <div className="my-5 rounded-2xl bg-surface-warm p-4">
              <span className="block text-xs font-semibold text-ink-muted">
                {t("totalPrice")}
              </span>
              <span className="mt-1 block text-4xl font-bold tracking-tight text-ink">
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

      {/* 360px Mobile-First Sticky Book Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border-warm bg-surface/95 px-4 py-3 shadow-[0_-8px_24px_-12px_rgba(27,31,42,0.18)] backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div>
            <span className="block text-[11px] font-semibold text-ink-muted">
              {t("totalPrice")}
            </span>
            <span className="text-xl font-bold tracking-tight text-ink">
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
