import { ArrowRight, CarFront, MapPin, ShieldCheck, UserCheck } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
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
import { RouteMapPlanner } from "@/components/search/RouteMapPlanner";
import { CarCard } from "@/components/cars/CarCard";
import { Card } from "@/components/ui/Card";
import { buttonClasses } from "@/components/ui/Button";
import {
  HeroEntrance,
  RevealSection,
  StaggerGrid,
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

  const [tFleet, catalog] = await Promise.all([
    getTranslations("fleet"),
    getPublicCatalog(),
  ]);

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

  return (
    <div>
      {/* Clean Minimal Hero + Full Interactive Departure -> Destination Map */}
      <section className="border-b border-border-warm bg-surface">
        <HeroEntrance className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
          <div className="mx-auto max-w-3xl text-center">
            <p
              data-hero-animate
              className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary-soft px-3.5 py-1 text-xs font-bold text-primary"
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {appLocale === "bn"
                  ? "শুধুমাত্র ড্রাইভারসহ গাড়ি ভাড়া • কিলোমিটার ভিত্তিক ভাড়া"
                  : "Chauffeur-Driven Car Rentals • Per-KM Pricing (Excl. Tolls)"}
              </span>
            </p>

            <h1
              data-hero-animate
              className="text-balance text-3xl font-bold leading-[1.15] tracking-tight text-ink sm:text-5xl"
            >
              {appLocale === "bn"
                ? "ম্যাপে রুট বেছে নিন, নিশ্চিত ভাড়ায় গাড়ি বুক করুন।"
                : "Pin your route. Book a car with driver."}
            </h1>

            <p
              data-hero-animate
              className="mx-auto mt-3.5 max-w-xl text-pretty text-sm leading-relaxed text-ink-muted sm:text-base"
            >
              {appLocale === "bn"
                ? "যাত্রা ও গন্তব্য সার্চ করুন অথবা ম্যাপে পিন করুন—দূরত্ব অনুযায়ী স্বচ্ছ ভাড়া দেখুন (হাইওয়ে টোল আলাদা)।"
                : "Select or pin your departure and destination on the map—zoom or open full screen for exact spots—and see per-km fares instantly."}
            </p>
          </div>

          <div data-hero-animate className="mt-8 sm:mt-10">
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
        </HeroEntrance>
      </section>

      {/* Clean Fleet Preview */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {appLocale === "bn" ? "আমাদের গাড়িসমূহ" : "Our Chauffeur Fleet"}
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted sm:text-base">
              {appLocale === "bn"
                ? "প্রতিটি গাড়ির সাথে দক্ষ ড্রাইভার অন্তর্ভুক্ত। দূরত্ব অনুযায়ী ভাড়া (টোল ব্যতীত)।"
                : "Every car comes with a verified driver. Pay per kilometer, tolls paid separately."}
            </p>
          </div>

          <Link
            href="/cars"
            className={buttonClasses({ variant: "outline", size: "sm" })}
          >
            <span>{tFleet("viewAll")}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <StaggerGrid className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {catalog.cars.slice(0, 4).map((car, idx) => (
            <CarCard
              key={car.id}
              car={car}
              locale={appLocale}
              priority={idx < 2}
              detailHref={`/cars/${car.slug}`}
            />
          ))}
        </StaggerGrid>
      </section>

      {/* Minimal 3-Step Summary */}
      <RevealSection className="mx-auto max-w-6xl px-5 pb-16 sm:px-8 sm:pb-20">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              icon: MapPin,
              title:
                appLocale === "bn"
                  ? "১. ম্যাপে রুট চিহ্নিত করুন"
                  : "1. Pick or Pin Route",
              desc:
                appLocale === "bn"
                  ? "রুট সার্চ করুন অথবা ম্যাপে পিন করে পিকআপ ও গন্তব্য ঠিক করুন।"
                  : "Search any town in Bangladesh or drop a pin directly on the map to fetch the exact road distance.",
            },
            {
              icon: CarFront,
              title:
                appLocale === "bn"
                  ? "২. কিলোমিটার অনুযায়ী ভাড়া"
                  : "2. Per-KM Transparent Fare",
              desc:
                appLocale === "bn"
                  ? "দূরত্ব × প্রতি কিমি হারে স্পষ্ট ভাড়া দেখুন (হাইওয়ে টোল আলাদা)।"
                  : "Instant fare calculated by road distance × per-km rate. Highway & bridge tolls are excluded.",
            },
            {
              icon: ShieldCheck,
              title:
                appLocale === "bn"
                  ? "৩. ড্রাইভারসহ নিশ্চিত বুকিং"
                  : "3. Verified Driver Assigned",
              desc:
                appLocale === "bn"
                  ? "১৫ মিনিটের স্লট লকসহ অনলাইনে বুকিং নিশ্চিত করুন।"
                  : "Lock your car for 15 minutes during checkout—no double bookings, verified chauffeur every trip.",
            },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <Card key={step.title} className="p-6 sm:p-7">
                <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="text-base font-bold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {step.desc}
                </p>
              </Card>
            );
          })}
        </div>
      </RevealSection>
    </div>
  );
}
