import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  Cog,
  Fuel,
  IdCard,
  MapPin,
  PhoneCall,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized } from "@/lib/demo-catalog";
import {
  calculateDistanceFarePaisa,
  DEFAULT_DEPARTURE,
  DEFAULT_DESTINATION,
  estimateDurationMinutes,
  estimateRoadDistanceKm,
} from "@/lib/bangladesh-places";
import { getPublicCatalog } from "@/server/services/catalog";
import { getTomorrowDateIso } from "@/lib/dates";
import { formatPaisa, toLocaleDigits } from "@/lib/format";
import { HoldCarButton } from "@/components/booking/HoldCarButton";
import { buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export const dynamic = "force-dynamic";

export default async function CarDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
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
  }>;
}) {
  const { locale, id } = await params;
  const query = await searchParams;
  const appLocale = locale as AppLocale;
  setRequestLocale(appLocale);

  const [t, tFleet, catalog] = await Promise.all([
    getTranslations("carDetail"),
    getTranslations("fleet"),
    getPublicCatalog(),
  ]);

  const car = catalog.cars.find((item) => item.slug === id || item.id === id);
  if (!car) {
    notFound();
  }

  const hasRoute = Boolean(query.from || query.to || query.km);

  const fromName = query.from || DEFAULT_DEPARTURE.name;
  const toName = query.to || DEFAULT_DESTINATION.name;
  const fromLat = Number(query.fromLat) || DEFAULT_DEPARTURE.lat;
  const fromLng = Number(query.fromLng) || DEFAULT_DEPARTURE.lng;
  const toLat = Number(query.toLat) || DEFAULT_DESTINATION.lat;
  const toLng = Number(query.toLng) || DEFAULT_DESTINATION.lng;

  const distanceKm =
    Number(query.km) > 0
      ? Math.round(Number(query.km))
      : estimateRoadDistanceKm(fromLat, fromLng, toLat, toLng);
  const durationMinutes =
    Number(query.mins) > 0
      ? Math.round(Number(query.mins))
      : estimateDurationMinutes(distanceKm);

  const date = query.date ?? getTomorrowDateIso();
  const time = query.time ?? "09:00";

  const pricePaisa = calculateDistanceFarePaisa({
    distanceKm,
    perKmPaisa: car.perKmPaisa,
    minFarePaisa: car.minFarePaisa,
  });
  const perKmTaka = Math.round(car.perKmPaisa / 100);
  const minFareTaka = Math.round(car.minFarePaisa / 100);

  const routeQuery = new URLSearchParams({
    from: fromName,
    fromLat: fromLat.toFixed(5),
    fromLng: fromLng.toFixed(5),
    to: toName,
    toLat: toLat.toFixed(5),
    toLng: toLng.toFixed(5),
    km: String(distanceKm),
    mins: String(durationMinutes),
    date,
    time,
  }).toString();

  const backHref = hasRoute ? `/cars?${routeQuery}` : "/cars";

  return (
    <div className="mx-auto max-w-6xl px-5 pb-28 pt-8 sm:px-8 sm:pb-16 sm:pt-12">
      <Link
        href={backHref}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{t("backToCars")}</span>
      </Link>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Column: Pure Vehicle Info & Specifications */}
        <div className="space-y-6 lg:col-span-7">
          <Card className="overflow-hidden">
            <div className="aspect-[16/10] bg-surface-warm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={car.image}
                alt={getLocalized(car.name, appLocale)}
                width={960}
                height={600}
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  {getLocalized(car.typeLabel, appLocale)}
                </p>
                <span className="rounded-lg border border-border-warm bg-canvas px-2.5 py-1 text-[11px] font-bold tracking-wide text-ink-muted">
                  {car.plate}
                </span>
              </div>

              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {getLocalized(car.name, appLocale)}
              </h1>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl bg-surface-warm p-3.5">
                  <Users className="mb-1.5 h-4 w-4 text-primary" />
                  <span className="block text-xs font-semibold text-ink">
                    {tFleet("seats", {
                      count: toLocaleDigits(car.seats, appLocale),
                    })}
                  </span>
                </div>
                <div className="rounded-2xl bg-surface-warm p-3.5">
                  <Briefcase className="mb-1.5 h-4 w-4 text-secondary" />
                  <span className="block text-xs font-semibold text-ink">
                    {toLocaleDigits(car.luggage, appLocale)} Bags
                  </span>
                </div>
                <div className="rounded-2xl bg-surface-warm p-3.5">
                  <Cog className="mb-1.5 h-4 w-4 text-ink-muted" />
                  <span className="block text-xs font-semibold text-ink">
                    {getLocalized(car.transmission, appLocale)}
                  </span>
                </div>
                <div className="rounded-2xl bg-surface-warm p-3.5">
                  <Fuel className="mb-1.5 h-4 w-4 text-primary" />
                  <span className="block text-xs font-semibold text-ink">
                    {getLocalized(car.fuelType, appLocale)}
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {/* Vehicle Details & Specifications */}
          <Card className="p-6 sm:p-7">
            <h2 className="mb-4 text-base font-bold text-ink">
              {appLocale === "bn" ? "গাড়ির বিস্তারিত তথ্য" : "Vehicle Specifications"}
            </h2>
            <dl className="grid grid-cols-1 gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
              <div className="flex justify-between border-b border-border-warm pb-2.5">
                <dt className="text-ink-muted">Category</dt>
                <dd className="font-semibold text-ink">
                  {getLocalized(car.typeLabel, appLocale)}
                </dd>
              </div>
              <div className="flex justify-between border-b border-border-warm pb-2.5">
                <dt className="text-ink-muted">Registration</dt>
                <dd className="font-semibold text-ink">{car.plate}</dd>
              </div>
              <div className="flex justify-between border-b border-border-warm pb-2.5">
                <dt className="text-ink-muted">Air Conditioning</dt>
                <dd className="font-semibold text-ink">Full Dual-Zone AC</dd>
              </div>
              <div className="flex justify-between border-b border-border-warm pb-2.5">
                <dt className="text-ink-muted">Rental Service</dt>
                <dd className="font-semibold text-secondary">Chauffeur Included</dd>
              </div>
              <div className="flex justify-between border-b border-border-warm pb-2.5">
                <dt className="text-ink-muted">Fuel System</dt>
                <dd className="font-semibold text-ink">
                  {getLocalized(car.fuelType, appLocale)}
                </dd>
              </div>
              <div className="flex justify-between border-b border-border-warm pb-2.5">
                <dt className="text-ink-muted">Transmission</dt>
                <dd className="font-semibold text-ink">
                  {getLocalized(car.transmission, appLocale)}
                </dd>
              </div>
            </dl>
          </Card>

          {/* Dedicated Chauffeur Card */}
          {car.driver && (
            <Card className="p-6 sm:p-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                  <UserCheck className="h-5 w-5 text-secondary" aria-hidden="true" />
                  <span>
                    {appLocale === "bn"
                      ? "নির্ধারিত ড্রাইভারের তথ্য"
                      : "Assigned Car Driver"}
                  </span>
                </h2>
                <span className="rounded-full bg-secondary-soft px-3 py-1 text-[11px] font-bold text-secondary">
                  {appLocale === "bn" ? "যাচাইকৃত ড্রাইভার" : "Verified Chauffeur"}
                </span>
              </div>

              <div className="flex flex-col gap-4 rounded-2xl border border-border-warm bg-surface-warm/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-base font-bold text-white">
                    {car.driver.name.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="text-base font-bold text-ink">
                      {car.driver.name}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                      <IdCard className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
                      <span>Licence: {car.driver.licenceNo}</span>
                    </p>
                  </div>
                </div>

                <a
                  href={`tel:${car.driver.phone}`}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border-warm bg-surface px-4 text-xs font-bold text-ink transition-colors hover:border-secondary hover:text-secondary"
                >
                  <PhoneCall className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
                  <span>{car.driver.phone}</span>
                </a>
              </div>
            </Card>
          )}

          <Card className="p-6 sm:p-7">
            <h2 className="mb-4 text-base font-bold text-ink">
              {t("includedTitle")}
            </h2>
            <ul className="space-y-3 text-sm text-ink-muted">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                <span>{t("inclusions.driver")}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                <span>{t("inclusions.cleanCar")}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                <span>{t("inclusions.support")}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>
                  Highway &amp; bridge tolls are excluded and paid separately as per actual receipts.
                </span>
              </li>
            </ul>
          </Card>
        </div>

        {/* Right Sticky Column: Car Info Pricing (when exploring) OR Selected Trip Checkout (after choosing route) */}
        <div className="hidden lg:col-span-5 lg:block">
          {hasRoute ? (
            <Card className="sticky top-24 p-6 sm:p-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-soft px-3 py-1 text-xs font-semibold text-secondary">
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Driver Included</span>
                </span>
                <Link
                  href={`/?${routeQuery}&car=${car.slug}#route-planner`}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Change route
                </Link>
              </div>

              <div className="space-y-2.5 rounded-2xl bg-surface-warm/70 p-4 text-sm">
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                  <div>
                    <span className="block text-[11px] font-semibold text-ink-subtle">
                      Departure
                    </span>
                    <span className="font-semibold text-ink">{fromName}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div>
                    <span className="block text-[11px] font-semibold text-ink-subtle">
                      Destination
                    </span>
                    <span className="font-semibold text-ink">{toName}</span>
                  </div>
                </div>
              </div>

              <dl className="mt-5 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Pickup</dt>
                  <dd className="font-semibold text-ink">
                    {toLocaleDigits(`${date} • ${time}`, appLocale)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Distance</dt>
                  <dd className="font-semibold tabular-nums text-ink">
                    {toLocaleDigits(distanceKm, appLocale)} km
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Rate per km</dt>
                  <dd className="font-semibold tabular-nums text-ink">
                    ৳{toLocaleDigits(perKmTaka, appLocale)} / km
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Tolls</dt>
                  <dd className="font-semibold text-ink-muted">Excluded</dd>
                </div>
              </dl>

              <div className="my-5 border-t border-border-warm pt-4">
                <span className="block text-xs font-semibold text-ink-muted">
                  Estimated Trip Fare (Without Tolls)
                </span>
                <span className="mt-1 block text-4xl font-bold tabular-nums tracking-tight text-ink">
                  {formatPaisa(pricePaisa, appLocale)}
                </span>
              </div>

              <HoldCarButton
                carSlug={car.slug}
                fromName={fromName}
                toName={toName}
                distanceKm={distanceKm}
                durationMinutes={durationMinutes}
                date={date}
                time={time}
                label={t("proceedCheckout")}
                size="lg"
              />

              <p className="mt-3.5 flex items-center justify-center gap-1.5 text-center text-xs text-ink-muted">
                <Clock className="h-3.5 w-3.5 text-primary" />
                <span>{t("holdNote")}</span>
              </p>
            </Card>
          ) : (
            <Card className="sticky top-24 p-6 sm:p-7">
              <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-secondary-soft px-3 py-1 text-xs font-semibold text-secondary">
                <UserCheck className="h-3.5 w-3.5" />
                <span>Chauffeur-Driven Only</span>
              </div>

              <div>
                <span className="block text-xs font-semibold text-ink-muted">
                  {appLocale === "bn" ? "প্রতি কিলোমিটার ভাড়া" : "Per-KM Rate"}
                </span>
                <p className="mt-1 text-4xl font-bold tabular-nums tracking-tight text-ink">
                  ৳{toLocaleDigits(perKmTaka, appLocale)}
                  <span className="text-lg font-semibold text-ink-muted">
                    {" "}
                    / km
                  </span>
                </p>
              </div>

              <dl className="mt-5 space-y-2.5 border-t border-border-warm pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Minimum trip fare</dt>
                  <dd className="font-semibold tabular-nums text-ink">
                    ৳{toLocaleDigits(minFareTaka.toLocaleString("en-IN"), appLocale)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Passenger capacity</dt>
                  <dd className="font-semibold text-ink">
                    {toLocaleDigits(car.seats, appLocale)} seats •{" "}
                    {toLocaleDigits(car.luggage, appLocale)} bags
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Chauffeur</dt>
                  <dd className="font-semibold text-secondary">Included</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Highway &amp; bridge tolls</dt>
                  <dd className="font-semibold text-ink-muted">Excluded</dd>
                </div>
              </dl>

              <Link
                href={`/?car=${car.slug}#route-planner`}
                className={buttonClasses({
                  variant: "primary",
                  size: "lg",
                  className: "mt-6 w-full",
                })}
              >
                <span>
                  {appLocale === "bn"
                    ? "রুট নির্বাচন করে বুক করুন"
                    : "Choose Route on Map to Book"}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <p className="mt-3.5 flex items-center justify-center gap-1.5 text-center text-xs text-ink-muted">
                <ShieldCheck className="h-3.5 w-3.5 text-secondary" />
                <span>
                  {appLocale === "bn"
                    ? "ম্যাপে দূরত্ব বেছে নিলেই চূড়ান্ত ভাড়া দেখতে পারবেন"
                    : "Pick your departure & destination on the map to see exact trip fare"}
                </span>
              </p>
            </Card>
          )}
        </div>
      </div>

      {/* 360px Mobile Sticky Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border-warm bg-surface/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          {hasRoute ? (
            <>
              <div>
                <span className="block text-[11px] font-medium text-ink-muted">
                  {toLocaleDigits(distanceKm, appLocale)} km • Excl. tolls
                </span>
                <span className="text-xl font-bold tabular-nums text-ink">
                  {formatPaisa(pricePaisa, appLocale)}
                </span>
              </div>
              <HoldCarButton
                carSlug={car.slug}
                fromName={fromName}
                toName={toName}
                distanceKm={distanceKm}
                durationMinutes={durationMinutes}
                date={date}
                time={time}
                label={t("proceedCheckout")}
                size="md"
                className="w-48 shrink-0"
              />
            </>
          ) : (
            <>
              <div>
                <span className="block text-[11px] font-medium text-ink-muted">
                  Driver included • Excl. tolls
                </span>
                <span className="text-xl font-bold tabular-nums text-ink">
                  ৳{toLocaleDigits(perKmTaka, appLocale)}/km
                </span>
              </div>
              <Link
                href={`/?car=${car.slug}#route-planner`}
                className={buttonClasses({
                  variant: "primary",
                  size: "md",
                  className: "shrink-0 px-5",
                })}
              >
                <span>Select Route</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
