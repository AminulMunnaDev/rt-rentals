"use client";

import * as React from "react";
import {
  ArrowRight,
  Building2,
  Check,
  KeyRound,
  Minus,
  Navigation,
  Plus,
  Repeat,
  UserCheck,
  Wallet,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import {
  calculateTripFareBreakdown,
  type TripType,
} from "@/lib/bangladesh-places";
import { formatPaisa, toLocaleDigits } from "@/lib/format";
import type { FleetShowcaseCar } from "@/components/cars/HomeFleetShowcase";
import { cn } from "@/lib/cn";

const MODES: {
  id: TripType;
  en: string;
  bn: string;
  tagEn: string;
  tagBn: string;
  descEn: string;
  descBn: string;
  icon: typeof Navigation;
}[] = [
  {
    id: "drop_off",
    en: "Drop-Off",
    bn: "ড্রপ-অফ",
    tagEn: "1× distance + 1d body",
    tagBn: "১× দূরত্ব + ১ দিন বডি",
    descEn: "Point-to-point city or intercity transfer with driver.",
    descBn: "একমুখী শহর বা আন্তঃজেলা যাত্রা।",
    icon: Navigation,
  },
  {
    id: "round_trip",
    en: "Round Trip",
    bn: "রাউন্ড ট্রিপ",
    tagEn: "2× distance + body",
    tagBn: "২× দূরত্ব + বডি",
    descEn: "Same-day go and return with your chauffeur waiting.",
    descBn: "একই দিনে যাওয়া-আসা ও ড্রাইভার অপেক্ষা।",
    icon: Repeat,
  },
  {
    id: "round_trip_stay",
    en: "Round Trip + Stay",
    bn: "রাউন্ড ট্রিপ + থাকা",
    tagEn: "2× distance + multi-day body",
    tagBn: "২× দূরত্ব + একাধিক দিন বডি",
    descEn: "Car & dedicated driver stay with you across multiple days.",
    descBn: "একাধিক দিন গাড়ি ও ড্রাইভার আপনার সাথে থাকবে।",
    icon: Building2,
  },
  {
    id: "body_only",
    en: "Body Rent Only",
    bn: "শুধু বডি ভাড়া",
    tagEn: "Fuel, driver & tolls on guest",
    tagBn: "জ্বালানি, ড্রাইভার ও টোল আপনার",
    descEn: "Pay RT RENTAL strictly for the car body per day.",
    descBn: "শুধুমাত্র গাড়ির দৈনিক বডি ভাড়া দিন।",
    icon: KeyRound,
  },
];

export function RentalModesInteractive({
  cars,
  locale,
}: {
  cars: FleetShowcaseCar[];
  locale: AppLocale;
}) {
  const [tripType, setTripType] = React.useState<TripType>("drop_off");
  const [carIndex, setCarIndex] = React.useState(0);
  const [distanceKm, setDistanceKm] = React.useState(100);
  const [days, setDays] = React.useState(2);

  const selectedCar = cars[carIndex] ?? cars[0];
  if (!selectedCar) return null;

  const effectiveDays =
    tripType === "drop_off" || tripType === "round_trip" ? 1 : days;

  const quote = calculateTripFareBreakdown({
    tripType,
    distanceKm,
    days: effectiveDays,
    perKmPaisa: selectedCar.perKmTaka * 100,
    minFarePaisa: selectedCar.minFareTaka * 100,
    bodyRentPaisa: selectedCar.bodyRentTaka * 100,
  });

  const isBodyOnly = tripType === "body_only";
  const needsDays = tripType === "round_trip_stay" || tripType === "body_only";

  return (
    <section className="relative overflow-hidden bg-charcoal text-charcoal-ink">
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8 lg:py-22">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-2.5">
            <h2 className="font-display text-3xl font-bold tracking-[-0.025em] text-white sm:text-4xl">
              {locale === "bn"
                ? "যাত্রার ধরন অনুযায়ী তাৎক্ষণিক ভাড়া হিসাব করুন"
                : "Simulate your trip across all 4 rental modes"}
            </h2>
            <p className="text-sm leading-relaxed text-charcoal-muted sm:text-base">
              {locale === "bn"
                ? "ড্রপ-অফ, রাউন্ড ট্রিপ, একাধিক দিন গাড়ি রাখা অথবা জ্বালানি-টোল নিজের রেখে শুধু বডি ভাড়া — সাথে সাথেই মোট হিসাব দেখুন।"
                : "Switch between Drop-Off, Round Trip, Multi-Day Stay, or Body Rent Only. Adjust the car, distance, and days to preview real BDT pricing before checkout."}
            </p>
          </div>
          <Link
            href={`/cars/${selectedCar.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-white"
          >
            <span>
              {locale === "bn" ? "সব শর্ত দেখুন" : "Open full vehicle calculator"}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Interactive 2-Column Simulator */}
        <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left 7 Cols: Interactive Controls */}
          <div className="flex flex-col justify-between gap-7 lg:col-span-7">
            {/* 1. Mode Cards */}
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                {locale === "bn" ? "১. ভাড়ার ধরন বেছে নিন" : "1. Select rental mode"}
              </p>
              <div
                role="radiogroup"
                aria-label="Rental mode simulator"
                className="grid gap-3 sm:grid-cols-2"
              >
                {MODES.map((m) => {
                  const Icon = m.icon;
                  const active = tripType === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setTripType(m.id)}
                      className={cn(
                        "group flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-left transition-all duration-200",
                        active
                          ? "border-primary bg-charcoal-surface shadow-lg"
                          : "border-charcoal-rule bg-charcoal-surface/40 hover:border-white/25 hover:bg-charcoal-surface/80"
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span
                          className={cn(
                            "inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors",
                            active
                              ? "bg-primary text-primary-ink"
                              : "bg-white/8 text-charcoal-muted group-hover:text-white"
                          )}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5 text-[11px] font-medium",
                            active
                              ? "bg-primary/18 text-primary"
                              : "bg-white/6 text-charcoal-muted"
                          )}
                        >
                          {locale === "bn" ? m.tagBn : m.tagEn}
                        </span>
                      </div>
                      <span className="font-display mt-3 text-base font-bold text-white">
                        {locale === "bn" ? m.bn : m.en}
                      </span>
                      <span className="mt-1 text-xs leading-relaxed text-charcoal-muted">
                        {locale === "bn" ? m.descBn : m.descEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Fleet Car Selector Pills */}
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                {locale === "bn" ? "২. গাড়ি পরিবর্তন করুন" : "2. Choose a vehicle"}
              </p>
              <div className="flex flex-wrap gap-2">
                {cars.map((car, idx) => {
                  const active = idx === carIndex;
                  return (
                    <button
                      key={car.id}
                      type="button"
                      onClick={() => setCarIndex(idx)}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-150",
                        active
                          ? "border-primary bg-primary text-primary-ink"
                          : "border-charcoal-rule bg-charcoal-surface/50 text-charcoal-muted hover:border-white/25 hover:text-white"
                      )}
                    >
                      <span>{car.name}</span>
                      <span
                        className={cn(
                          "tabular-nums",
                          active ? "text-white/90" : "text-charcoal-muted"
                        )}
                      >
                        ৳{toLocaleDigits(car.bodyRentTaka.toLocaleString("en-IN"), locale)}/d
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Distance Slider & Days Stepper */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div
                className={cn(
                  "rounded-2xl border border-charcoal-rule bg-charcoal-surface/60 p-4 transition-opacity",
                  isBodyOnly && "opacity-55"
                )}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <label
                    htmlFor="sim-distance"
                    className="text-xs font-semibold text-charcoal-muted"
                  >
                    {locale === "bn" ? "একমুখী দূরত্ব" : "One-way distance"}
                  </label>
                  <span className="font-display text-sm font-bold tabular-nums text-white">
                    {isBodyOnly
                      ? locale === "bn"
                        ? "প্রযোজ্য নয়"
                        : "Not billed"
                      : `${toLocaleDigits(distanceKm, locale)} km`}
                  </span>
                </div>
                <input
                  id="sim-distance"
                  type="range"
                  min={20}
                  max={360}
                  step={10}
                  disabled={isBodyOnly}
                  value={distanceKm}
                  onChange={(e) => setDistanceKm(Number(e.target.value))}
                  className="rt-slider"
                />
                <div className="mt-2 flex justify-between text-[11px] tabular-nums text-charcoal-muted">
                  <span>20 km</span>
                  <span>85 km (Pakundia)</span>
                  <span>360 km</span>
                </div>
              </div>

              <div className="rounded-2xl border border-charcoal-rule bg-charcoal-surface/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-charcoal-muted">
                      {locale === "bn" ? "ভাড়ার দিন" : "Rental duration"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-charcoal-muted">
                      {needsDays
                        ? locale === "bn"
                          ? "প্রতি দিন বডি ভাড়া যোগ হবে"
                          : "Daily body rent × days"
                        : locale === "bn"
                        ? "১ দিনের বডি ভাড়া অন্তর্ভুক্ত"
                        : "Includes 1 day body rent"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!needsDays || days <= 1}
                      onClick={() => setDays((d) => Math.max(1, d - 1))}
                      aria-label="Decrease days"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-charcoal-rule bg-charcoal text-white transition-colors hover:border-white/30 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="font-display w-12 text-center text-base font-bold tabular-nums text-white">
                      {toLocaleDigits(effectiveDays, locale)}d
                    </span>
                    <button
                      type="button"
                      disabled={!needsDays || days >= 14}
                      onClick={() => setDays((d) => Math.min(14, d + 1))}
                      aria-label="Increase days"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-charcoal-rule bg-charcoal text-white transition-colors hover:border-white/30 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Live Executive Estimate Card */}
          <div className="flex flex-col justify-between rounded-3xl border border-charcoal-rule bg-charcoal-surface p-6 shadow-2xl lg:col-span-5">
            <div className="space-y-5">
              {/* Car Mini Preview */}
              <div className="flex items-center gap-4 border-b border-charcoal-rule pb-5">
                <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-charcoal">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedCar.image}
                    alt={selectedCar.name}
                    width={160}
                    height={100}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-charcoal-muted">
                    {selectedCar.typeLabel}
                  </p>
                  <h3 className="font-display truncate text-lg font-bold text-white">
                    {selectedCar.name}
                  </h3>
                  {selectedCar.driverName && (
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-charcoal-muted">
                      <UserCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      <span className="truncate">{selectedCar.driverName}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Big Live Total */}
              <div>
                <p className="text-xs font-medium text-charcoal-muted">
                  {isBodyOnly
                    ? locale === "bn"
                      ? "RT RENTAL প্রদেয় (শুধুমাত্র বডি ভাড়া)"
                      : "Payable to RT RENTAL (body rent only)"
                    : locale === "bn"
                    ? "আনুমানিক মোট ভাড়া (টোল ব্যতীত)"
                    : "Estimated RT RENTAL fare (excl. tolls)"}
                </p>
                <p className="font-display mt-1.5 text-4xl font-extrabold tracking-tight tabular-nums text-white sm:text-5xl">
                  {formatPaisa(quote.totalPaisa, locale)}
                </p>
              </div>

              {/* Itemized Breakdown */}
              <dl className="space-y-2.5 rounded-2xl bg-charcoal/80 p-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-charcoal-muted">
                    {locale === "bn"
                      ? `বডি ভাড়া (${toLocaleDigits(quote.days, locale)} দিন × ৳${toLocaleDigits(selectedCar.bodyRentTaka.toLocaleString("en-IN"), locale)})`
                      : `Car body rent (${quote.days}d × ৳${selectedCar.bodyRentTaka.toLocaleString("en-IN")})`}
                  </dt>
                  <dd className="font-semibold tabular-nums text-white">
                    {formatPaisa(quote.bodyRentTotalPaisa, locale)}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <dt className="text-charcoal-muted">
                    {isBodyOnly
                      ? locale === "bn"
                        ? "দূরত্ব চার্জ"
                        : "Distance charge"
                      : locale === "bn"
                      ? `দূরত্ব (${toLocaleDigits(quote.billableDistanceKm, locale)} কিমি × ৳${toLocaleDigits(selectedCar.perKmTaka, locale)})`
                      : `Distance (${quote.billableDistanceKm} km × ৳${selectedCar.perKmTaka}/km)`}
                  </dt>
                  <dd className="font-semibold tabular-nums text-white">
                    {isBodyOnly
                      ? locale === "bn"
                        ? "৳০ (গ্রাহকের)"
                        : "৳0 (Guest side)"
                      : formatPaisa(quote.distanceChargePaisa, locale)}
                  </dd>
                </div>
              </dl>

              {/* Cost Responsibility Indicator */}
              <div className="space-y-2 text-xs">
                <div className="flex items-start gap-2 text-charcoal-ink">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  <span>
                    {locale === "bn"
                      ? "নির্ধারিত যাচাইকৃত ড্রাইভার ও ১৫ মিনিট স্লট লক অন্তর্ভুক্ত।"
                      : "Dedicated verified chauffeur & 15-min checkout slot lock included."}
                  </span>
                </div>
                <div className="flex items-start gap-2 text-charcoal-muted">
                  <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    {isBodyOnly
                      ? locale === "bn"
                        ? "জ্বালানি, ড্রাইভারের খরচ এবং হাইওয়ে টোল সম্পূর্ণভাবে আপনার পক্ষ থেকে বহন করবেন।"
                        : "Fuel, driver allowance, parking & highway tolls are handled directly on your side."
                      : locale === "bn"
                      ? "হাইওয়ে ও ব্রিজ টোল যাত্রার সময় বাস্তব রশিদ অনুযায়ী প্রযোজ্য।"
                      : "Highway & bridge tolls are excluded and settled at actual receipt."}
                  </span>
                </div>
              </div>
            </div>

            <Link
              href={`/cars/${selectedCar.slug}`}
              className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-ink transition-all duration-150 hover:bg-primary-hover active:scale-[0.985]"
            >
              <span>
                {locale === "bn"
                  ? `${selectedCar.name} বুক করুন`
                  : `Reserve ${selectedCar.name}`}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
