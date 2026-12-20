"use client";

import * as React from "react";
import { ArrowUpRight, Briefcase, Cog, KeyRound, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized, type CarType, type LocalizedText } from "@/lib/demo-catalog";
import { formatPaisa, toLocaleDigits } from "@/lib/format";
import { cn } from "@/lib/cn";

export interface ShowroomCarItem {
  id: string;
  slug: string;
  name: LocalizedText;
  type: CarType;
  typeLabel: LocalizedText;
  plate: string;
  seats: number;
  luggage: number;
  transmission: LocalizedText;
  image: string;
  selfDrive: boolean;
  pricePaisa: number;
}

interface HeroShowroomCardProps {
  cars: ShowroomCarItem[];
  locale: AppLocale;
  routeSlug: string;
  availableLabel: string;
  fixedFareLabel: string;
}

export function HeroShowroomCard({
  cars,
  locale,
  routeSlug,
  availableLabel,
  fixedFareLabel,
}: HeroShowroomCardProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const current = cars[activeIndex] ?? cars[0];

  if (!current) return null;

  return (
    <div
      data-hero-float
      className="relative rounded-[2rem] border border-border-warm bg-surface p-3.5 shadow-[0_24px_60px_-24px_rgba(27,31,42,0.24)]"
    >
      {/* Showroom Stage */}
      <Link
        href={`/cars/${current.slug}?route=${routeSlug}&mode=with_driver`}
        className="group relative block aspect-[16/10] overflow-hidden rounded-[1.45rem] showroom-stage"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={current.id}
          src={current.image}
          alt={getLocalized(current.name, locale)}
          width={720}
          height={450}
          fetchPriority="high"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />

        {/* Top Showroom Badges */}
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface/92 px-3 py-1 text-xs font-bold text-secondary shadow-xs backdrop-blur-sm">
            <span className="h-2 w-2 animate-pulse rounded-full bg-secondary" />
            {availableLabel}
          </span>
          <span className="licence-plate">{current.plate}</span>
        </div>

        {/* Bottom Mini Automotive Telemetry Pills */}
        <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-ink/80 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
            <Users className="h-3 w-3 text-accent" aria-hidden="true" />
            {toLocaleDigits(current.seats, locale)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-ink/80 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
            <Briefcase className="h-3 w-3 text-accent" aria-hidden="true" />
            {toLocaleDigits(current.luggage, locale)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-ink/80 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
            <Cog className="h-3 w-3 text-primary" aria-hidden="true" />
            {getLocalized(current.transmission, locale)}
          </span>
          {current.selfDrive && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-white shadow-xs">
              <KeyRound className="h-3 w-3" aria-hidden="true" />
              Self-Drive
            </span>
          )}
        </div>
      </Link>

      {/* Active Car Info + Price */}
      <div className="flex items-center justify-between gap-3 px-1.5 pb-3 pt-3.5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
            {getLocalized(current.typeLabel, locale)}
          </p>
          <Link
            href={`/cars/${current.slug}?route=${routeSlug}&mode=with_driver`}
            className="text-base font-bold text-ink transition-colors hover:text-primary"
          >
            {getLocalized(current.name, locale)}
          </Link>
        </div>

        <Link
          href={`/cars/${current.slug}?route=${routeSlug}&mode=with_driver`}
          className="group flex items-center gap-2.5 rounded-2xl bg-surface-warm px-3 py-1.5 transition-colors hover:bg-primary-soft"
        >
          <div className="text-right">
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
              {fixedFareLabel}
            </span>
            <span className="text-lg font-bold tabular-nums text-ink">
              {formatPaisa(current.pricePaisa, locale)}
            </span>
          </div>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white shadow-xs transition-transform group-hover:translate-x-0.5">
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </Link>
      </div>

      {/* Interactive 4-Car Fleet Switcher Strip */}
      {cars.length > 1 && (
        <div
          role="tablist"
          aria-label="Preview fleet vehicles"
          className="grid grid-cols-4 gap-1.5 border-t border-border-warm pt-3"
        >
          {cars.slice(0, 4).map((car, index) => {
            const selected = index === activeIndex;
            return (
              <button
                key={car.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveIndex(index)}
                className={cn(
                  "group relative overflow-hidden rounded-xl border p-1 text-left transition-all cursor-pointer",
                  selected
                    ? "border-primary bg-primary-soft/60 ring-2 ring-primary/25"
                    : "border-border-warm bg-canvas hover:border-border-strong"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={car.image}
                  alt={getLocalized(car.name, locale)}
                  width={120}
                  height={75}
                  className="aspect-[16/10] w-full rounded-lg object-cover"
                />
                <span
                  className={cn(
                    "mt-1 block truncate text-center text-[10px] font-bold uppercase",
                    selected ? "text-primary" : "text-ink-muted"
                  )}
                >
                  {car.type}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
