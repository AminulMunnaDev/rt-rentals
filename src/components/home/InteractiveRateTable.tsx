"use client";

import * as React from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { calculateTripFareBreakdown } from "@/lib/bangladesh-places";
import { formatPaisa, toLocaleDigits } from "@/lib/format";
import type { FleetShowcaseCar } from "@/components/cars/HomeFleetShowcase";
import { cn } from "@/lib/cn";

type RateScenario = "daily_body" | "drop_100" | "stay_2d" | "body_2d";

const SCENARIOS: { id: RateScenario; en: string; bn: string; colEn: string; colBn: string }[] = [
  {
    id: "daily_body",
    en: "Daily Body Rent",
    bn: "দৈনিক বডি ভাড়া",
    colEn: "1-day body rent",
    colBn: "১ দিনের বডি ভাড়া",
  },
  {
    id: "drop_100",
    en: "100 km Drop-Off",
    bn: "১০০ কিমি ড্রপ-অফ",
    colEn: "Est. 100 km drop-off",
    colBn: "১০০ কিমি ড্রপ-অফ",
  },
  {
    id: "stay_2d",
    en: "2-Day Stay (150 km)",
    bn: "২ দিন থাকা (১৫০ কিমি)",
    colEn: "Est. 2d round + stay",
    colBn: "২ দিন রাউন্ড + থাকা",
  },
  {
    id: "body_2d",
    en: "2-Day Body Only",
    bn: "২ দিন শুধু বডি",
    colEn: "2-day body rent only",
    colBn: "২ দিন শুধু বডি ভাড়া",
  },
];

export function InteractiveRateTable({
  cars,
  locale,
}: {
  cars: FleetShowcaseCar[];
  locale: AppLocale;
}) {
  const [scenario, setScenario] = React.useState<RateScenario>("daily_body");
  const current = SCENARIOS.find((s) => s.id === scenario) ?? SCENARIOS[0];

  function computeEstimate(car: FleetShowcaseCar): number {
    if (scenario === "daily_body") {
      return car.bodyRentTaka * 100;
    }
    if (scenario === "drop_100") {
      return calculateTripFareBreakdown({
        tripType: "drop_off",
        distanceKm: 100,
        days: 1,
        perKmPaisa: car.perKmTaka * 100,
        minFarePaisa: car.minFareTaka * 100,
        bodyRentPaisa: car.bodyRentTaka * 100,
      }).totalPaisa;
    }
    if (scenario === "stay_2d") {
      return calculateTripFareBreakdown({
        tripType: "round_trip_stay",
        distanceKm: 150,
        days: 2,
        perKmPaisa: car.perKmTaka * 100,
        minFarePaisa: car.minFareTaka * 100,
        bodyRentPaisa: car.bodyRentTaka * 100,
      }).totalPaisa;
    }
    return calculateTripFareBreakdown({
      tripType: "body_only",
      distanceKm: 0,
      days: 2,
      perKmPaisa: car.perKmTaka * 100,
      minFarePaisa: car.minFareTaka * 100,
      bodyRentPaisa: car.bodyRentTaka * 100,
    }).totalPaisa;
  }

  return (
    <div className="space-y-6">
      {/* Interactive Scenario Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Compare pricing scenarios"
          className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-border-warm bg-canvas p-1.5"
        >
          {SCENARIOS.map((s) => {
            const active = s.id === scenario;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setScenario(s.id)}
                className={cn(
                  "cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-150",
                  active
                    ? "bg-charcoal text-charcoal-ink shadow-xs"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                {locale === "bn" ? s.bn : s.en}
              </button>
            );
          })}
        </div>

        <Link
          href="/cars"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-text hover:underline"
        >
          <span>{locale === "bn" ? "সব গাড়ি তুলনা করুন" : "Compare all vehicles"}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Responsive Clean Table */}
      <div className="overflow-x-auto rounded-2xl border border-border-warm bg-surface">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border-warm bg-canvas/70 text-xs font-semibold text-ink-subtle">
              <th className="whitespace-nowrap px-5 py-3.5">
                {locale === "bn" ? "গাড়ি" : "Vehicle"}
              </th>
              <th className="whitespace-nowrap px-4 py-3.5">
                {locale === "bn" ? "ধরন" : "Class"}
              </th>
              <th className="whitespace-nowrap px-4 py-3.5">
                {locale === "bn" ? "নির্ধারিত ড্রাইভার" : "Assigned driver"}
              </th>
              <th className="whitespace-nowrap px-4 py-3.5 text-right">
                {locale === "bn" ? "প্রতি কিমি" : "Per-km"}
              </th>
              <th className="whitespace-nowrap px-4 py-3.5 text-right text-ink">
                {locale === "bn" ? current.colBn : current.colEn}
              </th>
              <th className="whitespace-nowrap px-5 py-3.5 text-right">
                {locale === "bn" ? "অ্যাকশন" : "Action"}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-warm">
            {cars.map((car) => {
              const estPaisa = computeEstimate(car);
              return (
                <tr
                  key={car.id}
                  className="group transition-colors duration-150 hover:bg-canvas/70"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="hidden h-10 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-warm sm:block">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={car.image}
                          alt=""
                          width={84}
                          height={60}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <span className="font-display font-bold text-ink">
                        {car.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-ink-muted">{car.typeLabel}</td>
                  <td className="px-4 py-4 text-ink-muted">
                    {car.driverName ?? "Dedicated chauffeur"}
                  </td>
                  <td className="px-4 py-4 text-right tabular-nums text-ink-muted">
                    ৳{toLocaleDigits(car.perKmTaka, locale)}/km
                  </td>
                  <td className="font-display px-4 py-4 text-right text-base font-bold tabular-nums text-ink">
                    {formatPaisa(estPaisa, locale)}
                    {scenario === "daily_body" && (
                      <span className="font-sans text-xs font-normal text-ink-subtle">
                        /day
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <Link
                      href={`/cars/${car.slug}`}
                      className="inline-flex h-8 items-center rounded-lg border border-border-strong bg-surface px-3 text-xs font-semibold text-ink transition-colors duration-150 group-hover:border-primary group-hover:bg-primary group-hover:text-primary-ink"
                    >
                      {locale === "bn" ? "বুক করুন" : "Reserve"}
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
