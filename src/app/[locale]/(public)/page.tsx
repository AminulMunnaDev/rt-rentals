import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized } from "@/lib/demo-catalog";
import {
  getPublicCatalog,
  resolveLowestRoutePricePaisa,
  resolvePricePaisa,
} from "@/server/services/catalog";
import { formatPaisa, toLocaleDigits } from "@/lib/format";
import { TripSearchForm } from "@/components/search/TripSearchForm";
import { CarCard } from "@/components/cars/CarCard";
import { Badge } from "@/components/ui/Badge";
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

  return (
    <div className="overflow-x-clip">
      {/* Hero Section */}
      <section className="relative border-b border-border-warm/80 bg-gradient-to-b from-surface-warm/90 via-canvas to-canvas">
        <div className="warm-dot-pattern pointer-events-none absolute inset-0 opacity-70" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 top-28 h-72 w-72 rounded-full bg-primary/15 blur-3xl"
        />

        <HeroEntrance className="relative mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-14">
          <div className="mx-auto max-w-3xl text-center">
            <div data-hero-animate>
              <Badge tone="accent" className="mb-4 px-3.5 py-1.5 text-xs sm:text-sm">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {tHero("eyebrow")}
              </Badge>
            </div>

            <h1
              data-hero-animate
              className="text-balance text-3xl font-bold leading-[1.15] tracking-tight text-ink sm:text-5xl"
            >
              {tHero("title")}
            </h1>

            <p
              data-hero-animate
              className="mx-auto mt-4 max-w-2xl text-pretty text-base leading-relaxed text-ink-muted sm:text-lg"
            >
              {tHero("subtitle")}
            </p>
          </div>

          <div data-hero-animate className="mx-auto mt-7 max-w-5xl sm:mt-9">
            <TripSearchForm
              routes={catalog.routes.map((r) => ({ slug: r.slug, name: r.name }))}
            />
          </div>

          <div
            data-hero-animate
            className="mx-auto mt-6 flex max-w-4xl flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs font-semibold text-ink-muted sm:text-sm"
          >
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
              {tHero("trust1")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-secondary" aria-hidden="true" />
              {tHero("trust2")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Smartphone className="h-4 w-4 text-primary" aria-hidden="true" />
              {tHero("trust3")}
            </span>
          </div>
        </HeroEntrance>
      </section>

      {/* Popular Fixed-Price Routes */}
      <section id="routes" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge tone="primary" className="mb-2">
              {tRoutes("eyebrow")}
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {tRoutes("title")}
            </h2>
            <p className="mt-1.5 max-w-xl text-sm text-ink-muted sm:text-base">
              {tRoutes("subtitle")}
            </p>
          </div>
        </div>

        <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {popularRoutes.map((route) => {
            const lowestPrice = resolveLowestRoutePricePaisa(catalog.prices, route.id);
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

                  <h3 className="text-base font-bold leading-snug text-ink transition-colors group-hover:text-primary">
                    {getLocalized(route.name, appLocale)}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    {getLocalized(route.subtitle, appLocale)}
                  </p>

                  <div className="mt-auto flex items-end justify-between border-t border-border-warm pt-4">
                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                        {tRoutes("from")}
                      </span>
                      <span className="text-xl font-bold text-ink">
                        {formatPaisa(lowestPrice, appLocale)}
                      </span>
                    </div>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface-warm text-ink transition-colors group-hover:bg-primary group-hover:text-white">
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </StaggerGrid>
      </section>

      {/* Featured Fleet */}
      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge tone="secondary" className="mb-2">
              {tFleet("eyebrow")}
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {tFleet("title")}
            </h2>
            <p className="mt-1.5 max-w-xl text-sm text-ink-muted sm:text-base">
              {tFleet("subtitle")}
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

        <StaggerGrid className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {catalog.cars.slice(0, 4).map((car) => (
            <CarCard
              key={car.id}
              car={car}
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

      {/* How It Works */}
      <RevealSection className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="rounded-[2rem] border border-border-warm bg-surface-warm/75 p-6 sm:p-10">
          <div className="mx-auto mb-8 max-w-2xl text-center">
            <Badge tone="accent" className="mb-2.5">
              {tHow("eyebrow")}
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {tHow("title")}
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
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
                <Card key={step.title} className="p-5 sm:p-6">
                  <span
                    className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl ${step.tone}`}
                  >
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
        </div>
      </RevealSection>
    </div>
  );
}
