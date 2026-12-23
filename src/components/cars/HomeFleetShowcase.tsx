"use client";

import * as React from "react";
import { ArrowUpRight, UserCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import type { CarType } from "@/lib/demo-catalog";
import { toLocaleDigits } from "@/lib/format";
import { cn } from "@/lib/cn";

export interface FleetShowcaseCar {
  id: string;
  slug: string;
  name: string;
  type: CarType;
  typeLabel: string;
  plate: string;
  seats: number;
  luggage: number;
  transmission: string;
  fuelType: string;
  image: string;
  perKmTaka: number;
  minFareTaka: number;
  driverName: string | null;
}

const CATEGORIES: { id: CarType | "all"; en: string; bn: string }[] = [
  { id: "all", en: "All Vehicles", bn: "সব গাড়ি" },
  { id: "sedan", en: "Sedan", bn: "সেডান" },
  { id: "crossover", en: "Crossover", bn: "ক্রসওভার" },
  { id: "mpv", en: "7-Seat MPV", bn: "৭ সিট এমপিভি" },
  { id: "suv", en: "SUV", bn: "এসইউভি" },
];

export function HomeFleetShowcase({
  cars,
  locale,
}: {
  cars: FleetShowcaseCar[];
  locale: AppLocale;
}) {
  const [selected, setSelected] = React.useState<CarType | "all">("all");

  const visibleCars = React.useMemo(
    () =>
      selected === "all"
        ? cars.slice(0, 4)
        : cars.filter((c) => c.type === selected),
    [cars, selected]
  );

  return (
    <div className="space-y-6">
      {/* Instant Zero-Reload Category Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-warm pb-4">
        <div
          role="tablist"
          aria-label="Filter vehicles by class"
          className="flex flex-wrap items-center gap-1.5"
        >
          {CATEGORIES.map((cat) => {
            const active = selected === cat.id;
            const count =
              cat.id === "all"
                ? cars.length
                : cars.filter((c) => c.type === cat.id).length;
            if (cat.id !== "all" && count === 0) return null;

            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelected(cat.id)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-all duration-150 cursor-pointer",
                  active
                    ? "bg-ink text-white"
                    : "bg-transparent text-ink-muted hover:bg-surface-warm hover:text-ink"
                )}
              >
                <span>{locale === "bn" ? cat.bn : cat.en}</span>
                <span
                  className={cn(
                    "text-[10px] font-bold tabular-nums",
                    active ? "text-white/70" : "text-ink-subtle"
                  )}
                >
                  {toLocaleDigits(count, locale)}
                </span>
              </button>
            );
          })}
        </div>

        <Link
          href="/cars"
          className="inline-flex items-center gap-1 text-xs font-semibold text-ink transition-colors hover:text-primary"
        >
          <span>{locale === "bn" ? "সব গাড়ি দেখুন" : "View full fleet"}</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Crisp Fleet Cards Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {visibleCars.map((car, idx) => (
          <Link
            key={car.id}
            href={`/cars/${car.slug}`}
            className="tactile-card tactile-card-interactive group flex flex-col overflow-hidden rounded-2xl"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-warm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={car.image}
                alt={car.name}
                width={640}
                height={400}
                decoding="async"
                loading={idx < 2 ? "eager" : "lazy"}
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-ink/55 via-ink/15 to-transparent" />
              {car.driverName && (
                <span className="absolute bottom-2.5 left-2.5 inline-flex max-w-[85%] items-center gap-1.5 rounded-lg bg-surface/94 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-xs backdrop-blur-sm">
                  <UserCheck
                    className="h-3.5 w-3.5 shrink-0 text-secondary"
                    aria-hidden="true"
                  />
                  <span className="truncate">{car.driverName}</span>
                </span>
              )}
            </div>

            <div className="flex flex-1 flex-col p-4 sm:p-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                {car.typeLabel}
              </p>
              <h3 className="mt-1 text-base font-bold tracking-tight text-ink transition-colors group-hover:text-primary">
                {car.name}
              </h3>

              <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-medium text-ink-muted">
                <span>
                  {toLocaleDigits(car.seats, locale)}{" "}
                  {locale === "bn" ? "সিট" : "seats"}
                </span>
                <span className="text-border-strong">·</span>
                <span>{toLocaleDigits(car.luggage, locale)} bags</span>
                <span className="text-border-strong">·</span>
                <span>{car.fuelType}</span>
              </p>

              <div className="mt-auto flex items-end justify-between border-t border-border-warm pt-3.5">
                <div>
                  <span className="text-lg font-bold tabular-nums text-ink">
                    ৳{toLocaleDigits(car.perKmTaka, locale)}
                    <span className="text-xs font-semibold text-ink-muted">
                      /km
                    </span>
                  </span>
                  <span className="block text-[10px] font-medium text-ink-subtle">
                    Min ৳{toLocaleDigits(car.minFareTaka.toLocaleString("en-IN"), locale)}
                  </span>
                </div>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-warm bg-canvas text-ink transition-all duration-150 group-hover:border-ink group-hover:bg-ink group-hover:text-white">
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
