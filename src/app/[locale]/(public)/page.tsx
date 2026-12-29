import { ArrowDownRight, ShieldCheck } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized } from "@/lib/demo-catalog";
import { getPublicCatalog } from "@/server/services/catalog";
import {
  DEFAULT_DEPARTURE,
  DEFAULT_DESTINATION,
  estimateDurationMinutes,
  estimateRoadDistanceKm,
  findPresetPlaceByName,
  type GeoPoint,
} from "@/lib/bangladesh-places";
import { getTomorrowDateIso } from "@/lib/dates";
import { toLocaleDigits } from "@/lib/format";
import { RouteMapPlanner } from "@/components/search/RouteMapPlanner";
import { HomeFleetShowcase } from "@/components/cars/HomeFleetShowcase";
import { RentalModesInteractive } from "@/components/home/RentalModesInteractive";
import { InteractiveRateTable } from "@/components/home/InteractiveRateTable";
import { WhyRtBento } from "@/components/home/WhyRtBento";
import {
  HeroEntrance,
  RevealSection,
} from "@/components/motion/MotionPrimitives";

export const dynamic = "force-dynamic";

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    car?: string;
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
  const { locale } = await params;
  const query = await searchParams;
  const appLocale = locale as AppLocale;
  setRequestLocale(appLocale);

  const catalog = await getPublicCatalog();

  const fromPreset = findPresetPlaceByName(query.from);
  const toPreset = findPresetPlaceByName(query.to);

  const departure: GeoPoint = {
    name: query.from || fromPreset?.name || DEFAULT_DEPARTURE.name,
    lat: Number(query.fromLat) || fromPreset?.lat || DEFAULT_DEPARTURE.lat,
    lng: Number(query.fromLng) || fromPreset?.lng || DEFAULT_DEPARTURE.lng,
  };

  const destination: GeoPoint = {
    name: query.to || toPreset?.name || DEFAULT_DESTINATION.name,
    lat: Number(query.toLat) || toPreset?.lat || DEFAULT_DESTINATION.lat,
    lng: Number(query.toLng) || toPreset?.lng || DEFAULT_DESTINATION.lng,
  };

  const initialKm =
    Number(query.km) > 0
      ? Math.round(Number(query.km))
      : estimateRoadDistanceKm(
          departure.lat,
          departure.lng,
          destination.lat,
          destination.lng
        );

  const initialMins =
    Number(query.mins) > 0
      ? Math.round(Number(query.mins))
      : estimateDurationMinutes(initialKm);

  const initialDate = query.date ?? getTomorrowDateIso();
  const initialTime = query.time ?? "09:00";

  const matchedCar = query.car
    ? catalog.cars.find((c) => c.slug === query.car || c.id === query.car)
    : undefined;
  const initialSelectedCar = matchedCar
    ? {
        slug: matchedCar.slug,
        name: getLocalized(matchedCar.name, appLocale),
        perKmPaisa: matchedCar.perKmPaisa,
        minFarePaisa: matchedCar.minFarePaisa,
      }
    : null;

  const lowestBodyTaka =
    catalog.cars.length > 0
      ? Math.min(...catalog.cars.map((c) => Math.round(c.bodyRentPaisa / 100)))
      : 2500;

  const showcaseCars = catalog.cars.map((car) => ({
    id: car.id,
    slug: car.slug,
    name: getLocalized(car.name, appLocale),
    type: car.type,
    typeLabel: getLocalized(car.typeLabel, appLocale),
    plate: car.plate,
    seats: car.seats,
    luggage: car.luggage,
    transmission: getLocalized(car.transmission, appLocale),
    fuelType: getLocalized(car.fuelType, appLocale),
    image: car.image,
    perKmTaka: Math.round(car.perKmPaisa / 100),
    bodyRentTaka: Math.round(car.bodyRentPaisa / 100),
    minFareTaka: Math.round(car.minFarePaisa / 100),
    driverName: car.driver?.name ?? null,
  }));

  return (
    <div className="bg-canvas text-ink">
      {/* 1. Full-Bleed Dark Automotive Hero Banner */}
      <section className="relative overflow-hidden bg-charcoal text-white">
        {/* Optimized 64 KB WebP Editorial Car Photography */}
        <div className="pointer-events-none absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/hero-chauffeur.webp"
            alt=""
            width={1600}
            height={900}
            fetchPriority="high"
            className="h-full w-full object-cover object-center sm:object-[68%_center]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-charcoal via-charcoal/85 to-charcoal/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-transparent to-charcoal/40" />
        </div>

        <HeroEntrance className="relative z-10 mx-auto max-w-7xl px-6 pb-24 pt-12 sm:pb-28 sm:pt-16 lg:px-8 lg:pb-32 lg:pt-20">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-xs font-medium text-charcoal-ink backdrop-blur-sm">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>
                {appLocale === "bn"
                  ? "ঢাকা ও সারাদেশে ড্রাইভারসহ প্রাইভেট গাড়ি"
                  : "Chauffeur-driven private fleet across Bangladesh"}
              </span>
            </div>

            <h1 className="font-display max-w-[16ch] text-4xl font-extrabold leading-[1.04] tracking-[-0.035em] text-charcoal-ink sm:text-5xl lg:text-6xl">
              {appLocale === "bn" ? (
                <>
                  আপনার যাত্রা,{" "}
                  <span className="text-primary">আমাদের দায়িত্ব</span>
                </>
              ) : (
                <>
                  Your Journey,{" "}
                  <span className="text-primary">Our Responsibility</span>
                </>
              )}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-charcoal-muted sm:text-lg">
              {appLocale === "bn"
                ? "নিজস্ব যাচাইকৃত ড্রাইভার, স্বচ্ছ দৈনিক বডি ভাড়া এবং প্রতি কিমি রেট — ম্যাপে রুট বেছে নিয়ে তাৎক্ষণিক ভাড়া জানুন।"
                : "Dedicated verified drivers, transparent daily body rent, and live Bangladesh route mapping. Book drop-offs, multi-day stays, or Body Rent Only in under a minute."}
            </p>

            {/* Quick Hero Jump Links + Key Operational Figures */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#booking-hub"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-ink transition-all duration-150 hover:bg-primary-hover active:scale-[0.985]"
              >
                <span>
                  {appLocale === "bn" ? "ম্যাপে রুট নির্বাচন করুন" : "Plan your route"}
                </span>
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#rental-modes"
                className="inline-flex h-11 items-center rounded-xl border border-white/20 bg-white/8 px-5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/15"
              >
                {appLocale === "bn" ? "৪টি ভাড়ার ধরন দেখুন" : "Simulate 4 rental modes"}
              </a>
            </div>

            <dl className="grid max-w-lg grid-cols-3 divide-x divide-white/15 border-t border-white/12 pt-6">
              <div className="pr-4">
                <dt className="text-xs text-charcoal-muted">
                  {appLocale === "bn" ? "বডি ভাড়া শুরু" : "Body rent from"}
                </dt>
                <dd className="font-display mt-1 text-xl font-bold tabular-nums text-white sm:text-2xl">
                  ৳{toLocaleDigits(lowestBodyTaka.toLocaleString("en-IN"), appLocale)}
                  <span className="font-sans text-xs font-normal text-charcoal-muted">
                    /day
                  </span>
                </dd>
              </div>
              <div className="px-4">
                <dt className="text-xs text-charcoal-muted">
                  {appLocale === "bn" ? "ড্রাইভারসহ ফ্লিট" : "Chauffeur fleet"}
                </dt>
                <dd className="font-display mt-1 text-xl font-bold tabular-nums text-white sm:text-2xl">
                  {toLocaleDigits(catalog.cars.length, appLocale)}
                  <span className="ml-1 font-sans text-xs font-normal text-charcoal-muted">
                    cars
                  </span>
                </dd>
              </div>
              <div className="pl-4">
                <dt className="text-xs text-charcoal-muted">
                  {appLocale === "bn" ? "স্লট হোল্ড" : "Checkout lock"}
                </dt>
                <dd className="font-display mt-1 text-xl font-bold tabular-nums text-white sm:text-2xl">
                  {toLocaleDigits(15, appLocale)}
                  <span className="ml-1 font-sans text-xs font-normal text-charcoal-muted">
                    min
                  </span>
                </dd>
              </div>
            </dl>
          </div>
        </HeroEntrance>
      </section>

      {/* 2. Elevated Interactive Booking Hub Overlapping the Hero Edge */}
      <section
        id="booking-hub"
        className="relative z-20 mx-auto -mt-14 max-w-7xl px-6 sm:-mt-16 lg:-mt-20 lg:px-8"
      >
        <div className="animate-settle-delay-1">
          <RouteMapPlanner
            initialDeparture={departure}
            initialDestination={destination}
            initialDistanceKm={initialKm}
            initialDurationMinutes={initialMins}
            initialDate={initialDate}
            initialTime={initialTime}
            initialSelectedCar={initialSelectedCar}
          />
        </div>
      </section>

      {/* 3. Interactive Featured Fleet Showroom */}
      <RevealSection className="mx-auto max-w-7xl px-6 py-16 lg:px-8 lg:py-22">
        <div className="space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-3xl font-bold tracking-[-0.025em] text-ink sm:text-4xl">
              {appLocale === "bn" ? "আমাদের ফ্লিট" : "Featured chauffeur fleet"}
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
              {appLocale === "bn"
                ? "ক্যাটাগরি ফিল্টার করুন, দৈনিক বডি ভাড়া বা ১০০ কিমি আনুমানিক খরচ তুলনা করুন এবং পছন্দের গাড়ি বুক করুন।"
                : "Filter by vehicle class, switch between daily body rent and 100 km drop-off estimates, and inspect each car's dedicated driver."}
            </p>
          </div>

          <HomeFleetShowcase cars={showcaseCars} locale={appLocale} />
        </div>
      </RevealSection>

      {/* 4. Dark Charcoal Interactive 4-Mode Rental Simulator */}
      <div id="rental-modes">
        <RentalModesInteractive cars={showcaseCars} locale={appLocale} />
      </div>

      {/* 5. Interactive Executive Rate Comparison Table (#pricing) */}
      <RevealSection className="border-b border-border-warm bg-surface">
        <div id="pricing" className="mx-auto max-w-7xl px-6 py-16 lg:px-8 lg:py-20">
          <div className="mb-8 max-w-2xl space-y-2">
            <h2 className="font-display text-3xl font-bold tracking-[-0.025em] text-ink sm:text-4xl">
              {appLocale === "bn"
                ? "দৈনিক বডি ভাড়া ও প্রতি কিমি রেট"
                : "Published body rent and per-km rates"}
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
              {appLocale === "bn"
                ? "যেকোনো ট্রিপের ধরন বেছে নিয়ে সব গাড়ির ভাড়া পাশাপাশি তুলনা করুন। হাইওয়ে ও ব্রিজ টোল ভাড়ার বাইরে।"
                : "Switch scenarios below to compare transparent BDT pricing side by side across the entire fleet."}
            </p>
          </div>

          <InteractiveRateTable cars={showcaseCars} locale={appLocale} />
        </div>
      </RevealSection>

      {/* 6. Interactive Modern Bento Highlights (#why-rt) */}
      <RevealSection className="mx-auto max-w-7xl px-6 py-16 lg:px-8 lg:py-22">
        <WhyRtBento cars={showcaseCars} locale={appLocale} />
      </RevealSection>
    </div>
  );
}
