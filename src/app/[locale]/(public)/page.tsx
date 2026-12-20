import {
  ArrowRight,
  CarFront,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized, type CarType } from "@/lib/demo-catalog";
import {
  getPublicCatalog,
  resolveLowestRoutePricePaisa,
  resolvePricePaisa,
} from "@/server/services/catalog";
import { formatPaisa, toLocaleDigits } from "@/lib/format";
import { TripSearchForm } from "@/components/search/TripSearchForm";
import { CarCard } from "@/components/cars/CarCard";
import { HeroShowroomCard } from "@/components/automotive/HeroShowroomCard";
import {
  CarSilhouette,
  RoadDivider,
  RouteRoadTrack,
} from "@/components/automotive/CarMotifs";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { buttonClasses } from "@/components/ui/Button";
import {
  HeroEntrance,
  RevealSection,
  StaggerGrid,
} from "@/components/motion/MotionPrimitives";

export const dynamic = "force-dynamic";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const appLocale = locale as AppLocale;
  setRequestLocale(appLocale);

  const [tHero, tRoutes, tFleet, tHow, catalog] = await Promise.all([
    getTranslations("hero"),
    getTranslations("routes"),
    getTranslations("fleet"),
    getTranslations("howItWorks"),
    getPublicCatalog(),
  ]);

  const popularRoutes = catalog.routes.filter((r) => r.popular).slice(0, 4);
  const featuredRoute =
    catalog.routes.find((r) => r.slug === "dhaka-city-day") ?? catalog.routes[0];

  const showroomCars = catalog.cars.slice(0, 4).map((car) => ({
    id: car.id,
    slug: car.slug,
    name: car.name,
    type: car.type,
    typeLabel: car.typeLabel,
    plate: car.plate,
    seats: car.seats,
    luggage: car.luggage,
    transmission: car.transmission,
    image: car.image,
    selfDrive: car.modes.includes("self_drive"),
    pricePaisa: featuredRoute
      ? resolvePricePaisa(
          catalog.prices,
          featuredRoute.id,
          car.type,
          "with_driver"
        )
      : 450000,
  }));

  const carClasses: {
    type: CarType;
    en: string;
    bn: string;
    seatsLabel: string;
    image: string;
  }[] = [
    {
      type: "sedan",
      en: "Executive Sedan",
      bn: "এক্সিকিউটিভ সেডান",
      seatsLabel: "4",
      image: "/images/car-sedan.jpg",
    },
    {
      type: "crossover",
      en: "Urban Crossover",
      bn: "আরবান ক্রসওভার",
      seatsLabel: "5",
      image: "/images/car-crossover.jpg",
    },
    {
      type: "mpv",
      en: "7-Seater MPV",
      bn: "৭ সিট ফ্যামিলি এমপিভি",
      seatsLabel: "7",
      image: "/images/car-mpv.jpg",
    },
    {
      type: "suv",
      en: "VIP Executive SUV",
      bn: "ভিআইপি এসইউভি",
      seatsLabel: "5",
      image: "/images/car-suv.jpg",
    },
  ];

  return (
    <div className="overflow-x-clip">
      {/* Automotive Showroom Hero */}
      <section className="relative border-b border-border-warm/80 bg-gradient-to-b from-surface-warm/90 via-canvas/95 to-canvas">
        {/* Subtle curved highway backdrop SVG */}
        <svg
          viewBox="0 0 1200 420"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-full w-full opacity-50"
        >
          <path
            d="M-40 360 C 260 320, 480 90, 1260 60"
            stroke="#E9E0D2"
            strokeWidth="44"
            strokeLinecap="round"
          />
          <path
            d="M-40 360 C 260 320, 480 90, 1260 60"
            stroke="#FFC532"
            strokeWidth="3"
            strokeDasharray="16 14"
            strokeOpacity="0.85"
          />
        </svg>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-20 h-80 w-80 rounded-full bg-accent/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-32 h-72 w-72 rounded-full bg-primary/15 blur-3xl"
        />

        <HeroEntrance className="relative mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-12">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Editorial Copy Column */}
            <div className="lg:col-span-6">
              <div data-hero-animate>
                <Badge tone="accent" className="mb-4 px-3.5 py-1.5 text-xs sm:text-sm">
                  <CarFront className="h-3.5 w-3.5" aria-hidden="true" />
                  {tHero("eyebrow")}
                </Badge>
              </div>

              <h1
                data-hero-animate
                className="text-balance text-3xl font-bold leading-[1.12] tracking-tight text-ink sm:text-5xl lg:text-[3.2rem]"
              >
                {tHero("title")}
              </h1>

              <p
                data-hero-animate
                className="mt-4 max-w-xl text-pretty text-base leading-relaxed text-ink-muted sm:text-lg"
              >
                {tHero("subtitle")}
              </p>

              {/* High-craft Automotive Trust Pillars */}
              <div
                data-hero-animate
                className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
              >
                <div className="flex items-center gap-2.5 rounded-2xl border border-border-warm/90 bg-surface/90 px-3.5 py-2.5 backdrop-blur-xs">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold leading-snug text-ink">
                    {tHero("trust1")}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 rounded-2xl border border-border-warm/90 bg-surface/90 px-3.5 py-2.5 backdrop-blur-xs">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-secondary-soft text-secondary">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold leading-snug text-ink">
                    {tHero("trust2")}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 rounded-2xl border border-border-warm/90 bg-surface/90 px-3.5 py-2.5 backdrop-blur-xs">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-ink">
                    <Smartphone className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold leading-snug text-ink">
                    {tHero("trust3")}
                  </span>
                </div>
              </div>
            </div>

            {/* Interactive 4-Car Live Showroom Column */}
            <div data-hero-animate className="lg:col-span-6">
              <HeroShowroomCard
                cars={showroomCars}
                locale={appLocale}
                routeSlug={featuredRoute?.slug ?? "dhaka-city-day"}
                availableLabel={tFleet("availableNow")}
                fixedFareLabel={tFleet("fixedTripPrice")}
              />
            </div>
          </div>

          {/* Floating Glass Search Dock */}
          <div data-hero-animate className="mt-8 lg:mt-10">
            <TripSearchForm
              routes={catalog.routes.map((r) => ({
                slug: r.slug,
                name: r.name,
                tag: r.tag,
              }))}
            />
          </div>
        </HeroEntrance>
      </section>

      {/* Choose Your Ride — Car Category Showcase Strip */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {carClasses.map((cls) => {
            const samplePrice = featuredRoute
              ? resolvePricePaisa(
                  catalog.prices,
                  featuredRoute.id,
                  cls.type,
                  "with_driver"
                )
              : 450000;

            return (
              <Link
                key={cls.type}
                href={`/cars?route=${featuredRoute?.slug ?? "dhaka-city-day"}&mode=with_driver&type=${cls.type}`}
                className="group block rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Card
                  interactive
                  className="flex items-center gap-3 p-3.5 sm:p-4"
                >
                  <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-2xl showroom-stage">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cls.image}
                      alt={appLocale === "bn" ? cls.bn : cls.en}
                      width={160}
                      height={100}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-primary">
                      <CarSilhouette type={cls.type} className="h-3.5 w-7" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-ink-subtle">
                        {tFleet("seats", {
                          count: toLocaleDigits(cls.seatsLabel, appLocale),
                        })}
                      </span>
                    </div>
                    <p className="truncate text-sm font-bold text-ink group-hover:text-primary transition-colors">
                      {appLocale === "bn" ? cls.bn : cls.en}
                    </p>
                    <p className="text-xs font-bold tabular-nums text-secondary">
                      {tRoutes("from")} {formatPaisa(samplePrice, appLocale)}
                    </p>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      <RoadDivider label="Dhaka • Airport • Chattogram • Sylhet" />

      {/* Popular Fixed-Price Highway Routes */}
      <section
        id="routes"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16"
      >
        <SectionHeading
          eyebrow={tRoutes("eyebrow")}
          eyebrowTone="primary"
          title={tRoutes("title")}
          subtitle={tRoutes("subtitle")}
          className="mb-8"
        />

        <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {popularRoutes.map((route) => {
            const lowestPrice = resolveLowestRoutePricePaisa(
              catalog.prices,
              route.id
            );
            const hours = Math.max(1, Math.round(route.durationMinutes / 60));

            return (
              <Link
                key={route.id}
                href={`/cars?route=${route.slug}&mode=with_driver`}
                className="group block rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Card interactive className="flex h-full flex-col p-5">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <Badge tone="secondary">
                      {getLocalized(route.tag, appLocale)}
                    </Badge>
                    <span className="text-xs font-semibold text-ink-muted">
                      {tRoutes("durationHours", {
                        hours: toLocaleDigits(hours, appLocale),
                      })}
                    </span>
                  </div>

                  <RouteRoadTrack className="mb-3.5" />

                  <h3 className="text-base font-bold leading-snug text-ink transition-colors group-hover:text-primary">
                    {getLocalized(route.name, appLocale)}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    {getLocalized(route.subtitle, appLocale)}
                  </p>

                  <div className="mt-auto flex items-end justify-between border-t border-border-warm pt-4">
                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">
                        {tRoutes("from")}
                      </span>
                      <span className="text-xl font-bold tabular-nums text-ink">
                        {formatPaisa(lowestPrice, appLocale)}
                      </span>
                    </div>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-warm text-ink transition-all group-hover:translate-x-0.5 group-hover:bg-primary group-hover:text-white">
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </StaggerGrid>
      </section>

      {/* Featured Fleet Showroom */}
      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <SectionHeading
          eyebrow={tFleet("eyebrow")}
          eyebrowTone="secondary"
          title={tFleet("title")}
          subtitle={tFleet("subtitle")}
          action={
            <Link
              href="/cars"
              className={buttonClasses({ variant: "outline", size: "sm" })}
            >
              <span>{tFleet("viewAll")}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
          className="mb-8"
        />

        <StaggerGrid className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {catalog.cars.slice(0, 4).map((car, idx) => (
            <CarCard
              key={car.id}
              car={car}
              priority={idx < 2}
              pricePaisa={
                featuredRoute
                  ? resolvePricePaisa(
                      catalog.prices,
                      featuredRoute.id,
                      car.type,
                      "with_driver"
                    )
                  : 450000
              }
              locale={appLocale}
              routeSlug={featuredRoute?.slug ?? "dhaka-city-day"}
              mode="with_driver"
            />
          ))}
        </StaggerGrid>
      </section>

      <RoadDivider label="Book • Lock Slot • Drive" className="mt-10" />

      {/* Editorial Bento: How It Works + Atomic Lock Highlight */}
      <RevealSection className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-[2rem] border border-border-warm bg-surface-warm/85 p-6 sm:p-8 lg:col-span-8">
            <SectionHeading
              eyebrow={tHow("eyebrow")}
              eyebrowTone="accent"
              title={tHow("title")}
              className="mb-6"
            />

            <div className="grid gap-3.5 sm:grid-cols-3">
              {[
                {
                  icon: MapPin,
                  tone: "bg-primary-soft text-primary",
                  title: tHow("step1Title"),
                  desc: tHow("step1Desc"),
                },
                {
                  icon: ShieldCheck,
                  tone: "bg-secondary-soft text-secondary",
                  title: tHow("step2Title"),
                  desc: tHow("step2Desc"),
                },
                {
                  icon: CheckCircle2,
                  tone: "bg-accent text-ink",
                  title: tHow("step3Title"),
                  desc: tHow("step3Desc"),
                },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <Card key={step.title} className="p-4 sm:p-5">
                    <span
                      className={`mb-3.5 inline-flex h-10 w-10 items-center justify-center rounded-2xl ${step.tone}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="text-sm font-bold text-ink sm:text-base">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-muted sm:text-sm">
                      {step.desc}
                    </p>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* High-Contrast Dark Asphalt Trust Bento Tile */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-[2rem] bg-ink p-6 text-white shadow-[0_24px_56px_-22px_rgba(27,31,42,0.5)] sm:p-8 lg:col-span-4">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-primary/30 blur-3xl"
            />
            <div className="relative">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-accent">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Zero Double-Booking
              </span>
              <h3 className="mt-4 text-xl font-bold leading-snug tracking-tight sm:text-2xl">
                15-minute atomic slot lock while you pay.
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-white/75">
                Every car reservation locks 30-minute slots plus a 60-minute turnaround buffer in PostgreSQL so your booked car is guaranteed at pickup.
              </p>
            </div>

            <div className="relative mt-6 space-y-3 border-t border-white/10 pt-5">
              <div className="highway-strip mb-3 h-[2px] w-full opacity-60" />
              <div className="flex flex-wrap gap-2 text-xs font-bold">
                <span className="rounded-full bg-[#E2136E]/20 px-3 py-1 text-[#FF8DC2]">
                  bKash
                </span>
                <span className="rounded-full bg-[#F6921E]/20 px-3 py-1 text-[#FFC47A]">
                  Nagad
                </span>
                <span className="rounded-full bg-[#8C3494]/30 px-3 py-1 text-[#E5A9EC]">
                  Rocket
                </span>
              </div>
              <Link
                href="/checkout/demo-bk-1042"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:underline"
              >
                <span>Try interactive wallet checkout</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </RevealSection>
    </div>
  );
}
