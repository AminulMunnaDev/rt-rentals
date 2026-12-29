import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Cog,
  Fuel,
  IdCard,
  PhoneCall,
  UserCheck,
  Users,
} from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized } from "@/lib/demo-catalog";
import {
  DEFAULT_DEPARTURE,
  DEFAULT_DESTINATION,
  estimateDurationMinutes,
  estimateRoadDistanceKm,
} from "@/lib/bangladesh-places";
import { getPublicCatalog } from "@/server/services/catalog";
import { getTomorrowDateIso } from "@/lib/dates";
import { toLocaleDigits } from "@/lib/format";
import { CarTripBookingPanel } from "@/components/booking/CarTripBookingPanel";
import { Badge } from "@/components/ui/Badge";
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

  const bodyRentTaka = Math.round(car.bodyRentPaisa / 100);
  const perKmTaka = Math.round(car.perKmPaisa / 100);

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
    <div className="mx-auto max-w-7xl px-6 pb-28 pt-8 sm:pb-16 lg:px-8 lg:pt-12">
      <Link
        href={backHref}
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-ink-muted transition-colors duration-150 hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        <span>{t("backToCars")}</span>
      </Link>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Column: Vehicle Info, Specifications & Dedicated Driver */}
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

            <div className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-ink-subtle">
                  {getLocalized(car.typeLabel, appLocale)}
                </span>
                <span className="rounded-md bg-surface-warm px-2.5 py-1 font-mono text-xs text-ink-muted">
                  {car.plate}
                </span>
              </div>

              <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {getLocalized(car.name, appLocale)}
              </h1>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-surface-warm p-3.5">
                  <Users className="mb-2 h-4 w-4 text-ink-muted" strokeWidth={1.5} />
                  <span className="block text-xs font-semibold text-ink">
                    {tFleet("seats", {
                      count: toLocaleDigits(car.seats, appLocale),
                    })}
                  </span>
                </div>
                <div className="rounded-xl bg-surface-warm p-3.5">
                  <Briefcase className="mb-2 h-4 w-4 text-ink-muted" strokeWidth={1.5} />
                  <span className="block text-xs font-semibold text-ink">
                    {toLocaleDigits(car.luggage, appLocale)} bags
                  </span>
                </div>
                <div className="rounded-xl bg-surface-warm p-3.5">
                  <Cog className="mb-2 h-4 w-4 text-ink-muted" strokeWidth={1.5} />
                  <span className="block text-xs font-semibold text-ink">
                    {getLocalized(car.transmission, appLocale)}
                  </span>
                </div>
                <div className="rounded-xl bg-surface-warm p-3.5">
                  <Fuel className="mb-2 h-4 w-4 text-ink-muted" strokeWidth={1.5} />
                  <span className="block text-xs font-semibold text-ink">
                    {getLocalized(car.fuelType, appLocale)}
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {/* Vehicle Details & Specifications */}
          <Card className="p-6">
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
                <dd className="font-mono text-xs font-semibold text-ink">
                  {car.plate}
                </dd>
              </div>
              <div className="flex justify-between border-b border-border-warm pb-2.5">
                <dt className="text-ink-muted">Daily body rent</dt>
                <dd className="font-semibold tabular-nums text-ink">
                  ৳{toLocaleDigits(bodyRentTaka.toLocaleString("en-IN"), appLocale)} / day
                </dd>
              </div>
              <div className="flex justify-between border-b border-border-warm pb-2.5">
                <dt className="text-ink-muted">Per-km rate</dt>
                <dd className="font-semibold tabular-nums text-ink">
                  ৳{toLocaleDigits(perKmTaka, appLocale)} / km
                </dd>
              </div>
              <div className="flex justify-between border-b border-border-warm pb-2.5">
                <dt className="text-ink-muted">Air conditioning</dt>
                <dd className="font-semibold text-ink">Full dual-zone AC</dd>
              </div>
              <div className="flex justify-between border-b border-border-warm pb-2.5">
                <dt className="text-ink-muted">Rental service</dt>
                <dd className="font-semibold text-secondary">Chauffeur included</dd>
              </div>
            </dl>
          </Card>

          {/* Dedicated Chauffeur Card */}
          {car.driver && (
            <Card className="p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                  <UserCheck className="h-5 w-5 text-secondary" strokeWidth={1.5} aria-hidden="true" />
                  <span>
                    {appLocale === "bn"
                      ? "নির্ধারিত ড্রাইভারের তথ্য"
                      : "Assigned car driver"}
                  </span>
                </h2>
                <Badge tone="secondary">
                  {appLocale === "bn" ? "যাচাইকৃত ড্রাইভার" : "Verified chauffeur"}
                </Badge>
              </div>

              <div className="flex flex-col gap-4 rounded-xl bg-surface-warm p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-charcoal text-base font-bold text-charcoal-ink">
                    {car.driver.name.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="text-base font-semibold text-ink">
                      {car.driver.name}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
                      <IdCard className="h-3.5 w-3.5 text-ink-subtle" strokeWidth={1.5} aria-hidden="true" />
                      <span>Licence: {car.driver.licenceNo}</span>
                    </p>
                  </div>
                </div>

                <a
                  href={`tel:${car.driver.phone}`}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 text-xs font-semibold tabular-nums text-ink transition-colors duration-150 hover:border-secondary hover:text-secondary"
                >
                  <PhoneCall className="h-3.5 w-3.5 text-secondary" strokeWidth={1.5} aria-hidden="true" />
                  <span>{car.driver.phone}</span>
                </a>
              </div>
            </Card>
          )}

          {/* Inclusions */}
          <Card className="p-6">
            <h2 className="mb-4 text-base font-bold text-ink">
              {t("includedTitle")}
            </h2>
            <ul className="space-y-3 text-sm text-ink-muted">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-secondary" strokeWidth={1.5} />
                <span>{t("inclusions.driver")}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-secondary" strokeWidth={1.5} />
                <span>{t("inclusions.cleanCar")}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-secondary" strokeWidth={1.5} />
                <span>
                  Choose Drop-Off, Round Trip, Multi-Day Stay, or Body Rent Only (all expenses on guest side).
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary-text" strokeWidth={1.5} />
                <span>
                  Highway and bridge tolls are excluded and paid separately as per actual receipts.
                </span>
              </li>
            </ul>
          </Card>
        </div>

        {/* Right Sticky Column */}
        <div className="lg:col-span-5">
          <CarTripBookingPanel
            locale={appLocale}
            carSlug={car.slug}
            perKmPaisa={car.perKmPaisa}
            bodyRentPaisa={car.bodyRentPaisa}
            minFarePaisa={car.minFarePaisa}
            seats={car.seats}
            luggage={car.luggage}
            hasRoute={hasRoute}
            fromName={hasRoute ? fromName : ""}
            toName={hasRoute ? toName : ""}
            distanceKm={hasRoute ? distanceKm : 0}
            durationMinutes={durationMinutes}
            initialDate={date}
            initialTime={time}
            routeQuery={hasRoute ? routeQuery : ""}
            proceedLabel={t("proceedCheckout")}
            holdNote={t("holdNote")}
          />
        </div>
      </div>
    </div>
  );
}
