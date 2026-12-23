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

  const lowestPerKmTaka =
    catalog.cars.length > 0
      ? Math.min(...catalog.cars.map((c) => Math.round(c.perKmPaisa / 100)))
      : 28;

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
    minFareTaka: Math.round(car.minFarePaisa / 100),
    driverName: car.driver?.name ?? null,
  }));

  return (
    <div>
      {/* Editorial Asymmetric Hero + Interactive Route Map */}
      <section className="border-b border-border-warm bg-surface">
        <HeroEntrance className="mx-auto max-w-6xl px-5 pb-12 pt-8 sm:px-8 sm:pb-14 sm:pt-11">
          <div className="mb-8 grid items-end gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                {appLocale === "bn"
                  ? "ড্রাইভারসহ প্রাইভেট কার • বাংলাদেশ"
                  : "Dhaka & Intercity Chauffeur Fleet"}
              </p>
              <h1 className="mt-2 text-balance text-3xl font-bold leading-[1.12] tracking-[-0.025em] text-ink sm:text-[2.65rem]">
                {appLocale === "bn"
                  ? "ম্যাপে রুট ঠিক করুন, প্রতি কিমি ভাড়ায় গাড়ি নিন।"
                  : "Private cars with dedicated drivers across Bangladesh."}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-[15px]">
                {appLocale === "bn"
                  ? "পিকআপ ও গন্তব্য সার্চ করুন বা ম্যাপে পিন করুন। দূরত্ব অনুযায়ী স্পষ্ট ভাড়া, হাইওয়ে টোল আলাদা।"
                  : "Search any town or drop pins directly on the map. Fares calculate strictly per kilometer with highway tolls excluded."}
              </p>
            </div>

            {/* Grounded Operational Facts Strip */}
            <div className="grid grid-cols-3 divide-x divide-border-warm rounded-2xl border border-border-warm bg-canvas/80 py-3.5 text-left lg:col-span-5">
              <div className="px-4">
                <p className="text-[11px] font-medium text-ink-subtle">
                  {appLocale === "bn" ? "শুরু ভাড়া" : "Starts from"}
                </p>
                <p className="mt-0.5 text-base font-bold tabular-nums text-ink sm:text-lg">
                  ৳{toLocaleDigits(lowestPerKmTaka, appLocale)}
                  <span className="text-xs font-medium text-ink-muted">/km</span>
                </p>
              </div>
              <div className="px-4">
                <p className="text-[11px] font-medium text-ink-subtle">
                  {appLocale === "bn" ? "ফ্লিট" : "Vehicles"}
                </p>
                <p className="mt-0.5 text-base font-bold tabular-nums text-ink sm:text-lg">
                  {toLocaleDigits(catalog.cars.length, appLocale)}{" "}
                  <span className="text-xs font-medium text-ink-muted">
                    {appLocale === "bn" ? "ড্রাইভারসহ" : "w/ driver"}
                  </span>
                </p>
              </div>
              <div className="px-4">
                <p className="text-[11px] font-medium text-ink-subtle">
                  {appLocale === "bn" ? "স্লট লক" : "Slot lock"}
                </p>
                <p className="mt-0.5 text-base font-bold tabular-nums text-ink sm:text-lg">
                  {toLocaleDigits(15, appLocale)}{" "}
                  <span className="text-xs font-medium text-ink-muted">min</span>
                </p>
              </div>
            </div>
          </div>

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
        </HeroEntrance>
      </section>

      {/* Interactive Fleet Showcase (Instant Class Filtering) */}
      <RevealSection className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-18">
        <div className="mb-7 max-w-xl">
          <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-[1.75rem]">
            {appLocale === "bn" ? "আমাদের গাড়ি ও নির্ধারিত ড্রাইভার" : "Explore the fleet"}
          </h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            {appLocale === "bn"
              ? "প্রতিটি গাড়ির নিজস্ব যাচাইকৃত ড্রাইভার রয়েছে। বিস্তারিত দেখতে যেকোনো গাড়িতে ক্লিক করুন।"
              : "Each vehicle is paired with its own verified driver. Click any car to inspect specs, licence details, and per-km rates."}
          </p>
        </div>

        <HomeFleetShowcase cars={showcaseCars} locale={appLocale} />
      </RevealSection>

      {/* Editorial Process Index (No AI Icon Boxes) */}
      <RevealSection className="mx-auto max-w-6xl px-5 pb-16 sm:px-8 sm:pb-20">
        <div className="overflow-hidden rounded-2xl border border-border-warm bg-surface">
          <div className="grid divide-y divide-border-warm md:grid-cols-3 md:divide-x md:divide-y-0">
            {[
              {
                num: "01",
                title:
                  appLocale === "bn"
                    ? "ম্যাপে রুট নির্বাচন"
                    : "Mark departure & destination",
                desc:
                  appLocale === "bn"
                    ? "যেকোনো জেলা বা উপজেলা সার্চ করুন অথবা ফুল-স্ক্রিন ম্যাপে পিন বসিয়ে সঠিক সড়ক দূরত্ব বের করুন।"
                    : "Search any town in Bangladesh or drop pins on the full-screen map to pull the exact driving distance.",
              },
              {
                num: "02",
                title:
                  appLocale === "bn"
                    ? "প্রতি কিমি স্বচ্ছ হিসাব"
                    : "Clear per-km fare, no surge",
                desc:
                  appLocale === "bn"
                    ? "দূরত্ব × প্রতি কিমি হারে সরাসরি ভাড়া নির্ধারিত হয়। হাইওয়ে ও সেতুর টোল রসিদ অনুযায়ী আলাদা।"
                    : "Fares multiply road distance by the car’s published per-km rate. Highway and bridge tolls are paid separately by receipt.",
              },
              {
                num: "03",
                title:
                  appLocale === "bn"
                    ? "নির্ধারিত ড্রাইভারসহ বুকিং"
                    : "Locked slot & dedicated driver",
                desc:
                  appLocale === "bn"
                    ? "বুকিংয়ের সময় ১৫ মিনিটের জন্য গাড়ি ও তার ড্রাইভার আপনার নামে লক থাকে—ডাবল বুকিংয়ের ঝুঁকি নেই।"
                    : "Checkout holds the car and its assigned driver atomically for 15 minutes so your trip is never double-booked.",
              },
            ].map((item) => (
              <div key={item.num} className="p-6 sm:p-7">
                <span className="font-mono text-xs font-bold tracking-widest text-primary">
                  {item.num}
                </span>
                <h3 className="mt-2.5 text-base font-bold text-ink">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>

          {/* Transparent Rate Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-warm bg-canvas/75 px-6 py-3.5 text-xs text-ink-muted">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
              {showcaseCars.slice(0, 4).map((c) => (
                <span key={c.id} className="inline-flex items-center gap-1.5">
                  <span className="font-semibold text-ink">{c.typeLabel}</span>
                  <span className="font-mono font-bold text-primary">
                    ৳{toLocaleDigits(c.perKmTaka, appLocale)}/km
                  </span>
                </span>
              ))}
            </div>
            <span className="font-medium text-ink-subtle">
              {appLocale === "bn"
                ? "হাইওয়ে ও ব্রিজ টোল আলাদা"
                : "Highway & bridge tolls excluded"}
            </span>
          </div>
        </div>
      </RevealSection>
    </div>
  );
}
