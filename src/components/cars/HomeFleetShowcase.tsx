"use client";

import * as React from "react";
import {
  ArrowRight,
  ArrowUpDown,
  Briefcase,
  Cog,
  Fuel,
  UserCheck,
  Users,
} from "lucide-react";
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
  bodyRentTaka: number;
  minFareTaka: number;
  driverName: string | null;
}

const CATEGORIES: { id: CarType | "all"; en: string; bn: string }[] = [
  { id: "all", en: "All vehicles", bn: "সব গাড়ি" },
  { id: "sedan", en: "Sedan", bn: "সেডান" },
  { id: "crossover", en: "Crossover", bn: "ক্রসওভার" },
  { id: "mpv", en: "7-Seat MPV", bn: "এমপিভি" },
  { id: "suv", en: "VIP SUV", bn: "এসইউভি" },
];

type PriceView = "body_day" | "sample_100km";
type SortBy = "default" | "price_asc" | "seats_desc";

export function HomeFleetShowcase({
  cars,
  locale,
}: {
  cars: FleetShowcaseCar[];
  locale: AppLocale;
}) {
  const [selected, setSelected] = React.useState<string>("all");
  const [priceView, setPriceView] = React.useState<PriceView>("body_day");
  const [sortBy, setSortBy] = React.useState<SortBy>("default");

  const visibleCars = React.useMemo(() => {
    const filtered =
      selected === "all"
        ? [...cars]
        : cars.filter((c) => c.type === selected);

    if (sortBy === "price_asc") {
      filtered.sort((a, b) => a.bodyRentTaka - b.bodyRentTaka);
    } else if (sortBy === "seats_desc") {
      filtered.sort((a, b) => b.seats - a.seats);
    }
    return filtered;
  }, [cars, selected, sortBy]);

  return (
    <div className="space-y-6">
      {/* Interactive Toolbar: Category Filter + Live Price Mode + Sort */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Filter vehicles by category"
          className="flex flex-wrap items-center gap-2"
        >
          {CATEGORIES.map((cat) => {
            const count =
              cat.id === "all"
                ? cars.length
                : cars.filter((c) => c.type === cat.id).length;
            if (cat.id !== "all" && count === 0) return null;
            const active = selected === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelected(cat.id)}
                className={cn(
                  "inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all duration-150",
                  active
                    ? "bg-charcoal text-charcoal-ink shadow-xs"
                    : "border border-border-warm bg-surface text-ink-muted hover:border-border-strong hover:text-ink"
                )}
              >
                <span>{locale === "bn" ? cat.bn : cat.en}</span>
                <span
                  className={cn(
                    "rounded-md px-1.5 py-0.5 text-xs tabular-nums",
                    active
                      ? "bg-white/14 text-white"
                      : "bg-surface-warm text-ink-subtle"
                  )}
                >
                  {toLocaleDigits(count, locale)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Live Pricing Preview & Sort Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Preview fare mode"
            className="inline-flex rounded-xl border border-border-warm bg-surface p-1"
          >
            <button
              type="button"
              onClick={() => setPriceView("body_day")}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                priceView === "body_day"
                  ? "bg-primary text-primary-ink"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              {locale === "bn" ? "দৈনিক বডি ভাড়া" : "Daily body rent"}
            </button>
            <button
              type="button"
              onClick={() => setPriceView("sample_100km")}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                priceView === "sample_100km"
                  ? "bg-primary text-primary-ink"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              {locale === "bn" ? "১০০ কিমি ড্রপ-অফ" : "100 km drop-off"}
            </button>
          </div>

          <label className="relative inline-flex items-center">
            <ArrowUpDown
              className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-ink-subtle"
              aria-hidden="true"
            />
            <select
              aria-label="Sort vehicles"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="h-10 cursor-pointer rounded-xl border border-border-warm bg-surface pl-8 pr-8 text-xs font-semibold text-ink focus:border-primary focus:outline-none"
            >
              <option value="default">
                {locale === "bn" ? "সাজান: বাছাইকৃত" : "Sort: Featured"}
              </option>
              <option value="price_asc">
                {locale === "bn" ? "কম ভাড়া আগে" : "Lowest rate first"}
              </option>
              <option value="seats_desc">
                {locale === "bn" ? "বেশি সিট আগে" : "Most seats first"}
              </option>
            </select>
          </label>
        </div>
      </div>

      {/* Tactile Fleet Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {visibleCars.map((car, idx) => {
          const sampleDropOffTaka =
            car.bodyRentTaka + Math.round((100 * car.perKmTaka) / 10) * 10;

          return (
            <article
              key={car.id}
              className="group tactile-card tactile-card-interactive flex min-w-0 flex-col overflow-hidden rounded-2xl"
            >
              {/* 16:10 Vehicle Photo with Smooth GPU Hover Zoom */}
              <Link
                href={`/cars/${car.slug}`}
                className="relative block aspect-[16/10] w-full overflow-hidden bg-surface-warm"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={car.image}
                  alt={car.name}
                  width={640}
                  height={400}
                  decoding="async"
                  loading={idx < 2 ? "eager" : "lazy"}
                  className="car-image-zoom h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-charcoal/70 via-charcoal/20 to-transparent" />

                <span className="absolute left-3 top-3 rounded-lg bg-surface/95 px-2.5 py-1 text-[11px] font-semibold text-secondary shadow-xs backdrop-blur-xs">
                  {locale === "bn" ? "উপলব্ধ" : "Available"}
                </span>

                <span className="absolute right-3 top-3 rounded-lg bg-charcoal/80 px-2 py-1 font-mono text-[10px] font-semibold text-white backdrop-blur-xs">
                  {car.plate.replace(/^DHAKA METRO-/i, "DM-")}
                </span>

                {car.driverName && (
                  <span className="absolute bottom-2.5 left-3 inline-flex max-w-[90%] items-center gap-1.5 text-xs font-medium text-white">
                    <UserCheck
                      className="h-3.5 w-3.5 shrink-0 text-primary"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span className="truncate">{car.driverName}</span>
                  </span>
                )}
              </Link>

              {/* Card Body */}
              <div className="flex flex-1 flex-col justify-between gap-5 p-5">
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-medium text-ink-subtle">
                      {car.typeLabel}
                    </p>
                    <h3 className="font-display mt-0.5 text-lg font-bold leading-snug text-ink">
                      <Link
                        href={`/cars/${car.slug}`}
                        className="transition-colors duration-150 hover:text-primary-text"
                      >
                        {car.name}
                      </Link>
                    </h3>
                  </div>

                  {/* Clean Spec Chips */}
                  <dl className="grid grid-cols-2 gap-2 border-y border-border-warm py-3 text-xs text-ink-muted">
                    <div className="flex items-center gap-1.5">
                      <Users
                        className="h-3.5 w-3.5 shrink-0 text-ink-subtle"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <dd className="truncate tabular-nums">
                        {toLocaleDigits(car.seats, locale)}{" "}
                        {locale === "bn" ? "সিট" : "seats"}
                      </dd>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Briefcase
                        className="h-3.5 w-3.5 shrink-0 text-ink-subtle"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <dd className="truncate tabular-nums">
                        {toLocaleDigits(car.luggage, locale)}{" "}
                        {locale === "bn" ? "ব্যাগ" : "bags"}
                      </dd>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Cog
                        className="h-3.5 w-3.5 shrink-0 text-ink-subtle"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <dd className="truncate">{car.transmission}</dd>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Fuel
                        className="h-3.5 w-3.5 shrink-0 text-ink-subtle"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <dd className="truncate">{car.fuelType}</dd>
                    </div>
                  </dl>
                </div>

                {/* Live Price + Reserve Action */}
                <div className="flex items-end justify-between gap-3">
                  <div>
                    {priceView === "body_day" ? (
                      <>
                        <p className="font-display text-2xl font-bold tabular-nums leading-none text-ink">
                          ৳
                          {toLocaleDigits(
                            car.bodyRentTaka.toLocaleString("en-IN"),
                            locale
                          )}
                          <span className="ml-1 font-sans text-xs font-normal text-ink-subtle">
                            /day
                          </span>
                        </p>
                        <p className="mt-1 text-xs tabular-nums text-ink-muted">
                          +৳{toLocaleDigits(car.perKmTaka, locale)}/km distance
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-display text-2xl font-bold tabular-nums leading-none text-ink">
                          ৳
                          {toLocaleDigits(
                            sampleDropOffTaka.toLocaleString("en-IN"),
                            locale
                          )}
                        </p>
                        <p className="mt-1 text-xs tabular-nums text-ink-muted">
                          Est. 100 km + 1d body
                        </p>
                      </>
                    )}
                  </div>

                  <Link
                    href={`/cars/${car.slug}`}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-charcoal px-3.5 text-xs font-semibold text-charcoal-ink transition-all duration-150 group-hover:bg-primary group-hover:text-primary-ink"
                  >
                    <span>{locale === "bn" ? "বুক করুন" : "Reserve"}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
