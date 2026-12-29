"use client";

import * as React from "react";
import {
  ArrowUpRight,
  Check,
  Clock,
  Lock,
  MapPin,
  PhoneCall,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import type { FleetShowcaseCar } from "@/components/cars/HomeFleetShowcase";
import { toLocaleDigits } from "@/lib/format";
import { cn } from "@/lib/cn";

const HUBS = [
  { id: "gulshan", name: "Gulshan / Banani", eta: "25 min pickup" },
  { id: "hsia", name: "HSIA Airport (DAC)", eta: "20 min pickup" },
  { id: "dhanmondi", name: "Dhanmondi / Uttara", eta: "30 min pickup" },
  { id: "pakundia", name: "Pakundia / Kishoreganj", eta: "Intercity corridor" },
  { id: "ctg", name: "Chattogram / Sylhet", eta: "Pre-booked highway" },
];

export function WhyRtBento({
  cars,
  locale,
}: {
  cars: FleetShowcaseCar[];
  locale: AppLocale;
}) {
  const [driverIdx, setDriverIdx] = React.useState(0);
  const [billingView, setBillingView] = React.useState<"standard" | "body_only">(
    "standard"
  );
  const [activeHub, setActiveHub] = React.useState(HUBS[0].id);
  const [lockSeconds, setLockSeconds] = React.useState(900);
  const [lockDemoRunning, setLockDemoRunning] = React.useState(false);

  React.useEffect(() => {
    if (!lockDemoRunning) return;
    const timer = window.setInterval(() => {
      setLockSeconds((s) => (s > 1 ? s - 1 : 900));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockDemoRunning]);

  const activeCar = cars[driverIdx] ?? cars[0];
  const selectedHub = HUBS.find((h) => h.id === activeHub) ?? HUBS[0];

  const mins = String(Math.floor(lockSeconds / 60)).padStart(2, "0");
  const secs = String(lockSeconds % 60).padStart(2, "0");

  return (
    <div id="why-rt" className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-display text-3xl font-bold tracking-[-0.025em] text-ink sm:text-4xl">
            {locale === "bn"
              ? "কেন RT RENTAL বেছে নেবেন"
              : "Built for dependable travel across Bangladesh"}
          </h2>
          <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
            {locale === "bn"
              ? "প্রতিটি গাড়িতে নিজস্ব ড্রাইভার, ১৫ মিনিট স্লট লক এবং স্বচ্ছ বডি ভাড়া — নিচের কার্ডগুলোতে ক্লিক করে দেখুন।"
              : "Explore how our 1-to-1 chauffeur assignment, atomic slot locks, and flexible body-rent billing work before you book."}
          </p>
        </div>
        <a
          href="tel:+8801700000000"
          className="inline-flex items-center gap-2 rounded-xl border border-border-warm bg-surface px-4 py-2.5 text-sm font-semibold tabular-nums text-ink transition-colors hover:border-primary hover:text-primary-text"
        >
          <PhoneCall className="h-4 w-4 text-primary-text" aria-hidden="true" />
          <span>24/7 Dispatch: +880 1700-000000</span>
        </a>
      </div>

      {/* 12-Column Asymmetric Interactive Bento Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Bento 01 (7 cols): Interactive Dedicated 1-to-1 Chauffeur Inspector */}
        <div className="tactile-card flex flex-col justify-between gap-6 rounded-3xl p-6 sm:p-7 lg:col-span-7">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <span className="font-mono text-xs font-semibold text-primary-text">
                01 / DEDICATED CHAUFFEURS
              </span>
              <h3 className="font-display text-xl font-bold text-ink">
                {locale === "bn"
                  ? "প্রতিটি গাড়ির নিজস্ব নির্ধারিত ড্রাইভার"
                  : "Every vehicle has its own 1-to-1 dedicated driver"}
              </h3>
              <p className="text-sm leading-relaxed text-ink-muted">
                {locale === "bn"
                  ? "কোনো র‍্যান্ডম ড্রাইভার পরিবর্তন নয়। বুকিংয়ের আগেই আপনার গাড়ির ড্রাইভারের নাম ও তথ্য দেখুন।"
                  : "Zero last-minute swaps. Inspect the verified chauffeur assigned to each car before you confirm."}
              </p>
            </div>
            <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary-soft text-secondary sm:inline-flex">
              <UserCheck className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>

          {activeCar && (
            <div className="space-y-4">
              {/* Interactive Car Switcher */}
              <div className="flex flex-wrap gap-1.5">
                {cars.map((car, i) => (
                  <button
                    key={car.id}
                    type="button"
                    onClick={() => setDriverIdx(i)}
                    className={cn(
                      "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                      i === driverIdx
                        ? "bg-charcoal text-charcoal-ink"
                        : "bg-surface-warm text-ink-muted hover:text-ink"
                    )}
                  >
                    {car.name}
                  </button>
                ))}
              </div>

              {/* Active Driver Preview Strip */}
              <div className="flex flex-col justify-between gap-4 rounded-2xl bg-surface-warm p-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3.5">
                  <div className="h-12 w-16 shrink-0 overflow-hidden rounded-xl bg-surface">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeCar.image}
                      alt={activeCar.name}
                      width={96}
                      height={64}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div>
                    <p className="font-display text-sm font-bold text-ink">
                      {activeCar.driverName ?? "Verified RT Chauffeur"}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {activeCar.name} —{" "}
                      <span className="font-mono">{activeCar.plate}</span>
                    </p>
                  </div>
                </div>

                <Link
                  href={`/cars/${activeCar.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary-text hover:underline"
                >
                  <span>Inspect car & driver</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Bento 02 (5 cols, Dark Accent Card): Interactive 15-Minute Slot Lock */}
        <div className="flex flex-col justify-between gap-6 rounded-3xl bg-charcoal p-6 text-charcoal-ink sm:p-7 lg:col-span-5">
          <div className="space-y-2">
            <span className="font-mono text-xs font-semibold text-primary">
              02 / ZERO DOUBLE-BOOKING
            </span>
            <h3 className="font-display text-xl font-bold text-white">
              {locale === "bn"
                ? "১৫ মিনিট অ্যাটমিক স্লট লক"
                : "15-minute atomic checkout lock"}
            </h3>
            <p className="text-sm leading-relaxed text-charcoal-muted">
              {locale === "bn"
                ? "পেমেন্টের সময় গাড়ি ও ড্রাইভার উভয় স্লট আপনার নামে লক থাকে, যাতে অন্য কেউ একই সময়ে বুক করতে না পারে।"
                : "Both car and chauffeur schedules lock atomically while you pay via Stripe or mobile wallet."}
            </p>
          </div>

          <div className="rounded-2xl border border-charcoal-rule bg-charcoal-surface p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary/18 text-primary">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-medium text-charcoal-muted">
                    {lockDemoRunning ? "Live hold timer preview" : "Checkout hold window"}
                  </p>
                  <p className="font-display text-2xl font-bold tabular-nums text-white">
                    {toLocaleDigits(`${mins}:${secs}`, locale)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setLockDemoRunning((v) => !v)}
                className="cursor-pointer rounded-xl border border-charcoal-rule bg-charcoal px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-primary hover:text-primary"
              >
                {lockDemoRunning ? "Pause" : "Preview lock"}
              </button>
            </div>
          </div>
        </div>

        {/* Bento 03 (5 cols): Interactive Standard vs Body Rent Only Flip */}
        <div className="tactile-card flex flex-col justify-between gap-5 rounded-3xl p-6 sm:p-7 lg:col-span-5">
          <div className="space-y-2">
            <span className="font-mono text-xs font-semibold text-primary-text">
              03 / FLEXIBLE BILLING
            </span>
            <h3 className="font-display text-xl font-bold text-ink">
              {locale === "bn"
                ? "বডি ভাড়া নাকি সম্পূর্ণ ট্রিপ — পছন্দ আপনার"
                : "Full fare or Body Rent Only"}
            </h3>
          </div>

          <div className="space-y-4">
            <div
              role="tablist"
              aria-label="Billing comparison"
              className="grid grid-cols-2 gap-1.5 rounded-xl bg-surface-warm p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={billingView === "standard"}
                onClick={() => setBillingView("standard")}
                className={cn(
                  "cursor-pointer rounded-lg py-2 text-xs font-semibold transition-colors",
                  billingView === "standard"
                    ? "bg-surface text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                Standard Trip
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={billingView === "body_only"}
                onClick={() => setBillingView("body_only")}
                className={cn(
                  "cursor-pointer rounded-lg py-2 text-xs font-semibold transition-colors",
                  billingView === "body_only"
                    ? "bg-primary text-primary-ink shadow-xs"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                Body Rent Only
              </button>
            </div>

            <ul className="space-y-2 text-xs text-ink-muted">
              {billingView === "standard" ? (
                <>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                    <span>Daily body rent + transparent per-km rate</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                    <span>Fuel & driver cost handled by RT RENTAL</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-secondary" aria-hidden="true" />
                    <span>Highway & bridge tolls excluded (actual receipt)</span>
                  </li>
                </>
              ) : (
                <>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-primary-text" aria-hidden="true" />
                    <span>Pay RT RENTAL strictly the car&apos;s daily body fare</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-primary-text" aria-hidden="true" />
                    <span>Fuel, driver allowance & tolls managed on your side</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-primary-text" aria-hidden="true" />
                    <span>Ideal for multi-day family & corporate travel</span>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>

        {/* Bento 04 (7 cols): Interactive Pickup Hubs & Refund Policy */}
        <div className="tactile-card flex flex-col justify-between gap-6 rounded-3xl p-6 sm:p-7 lg:col-span-7">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <span className="font-mono text-xs font-semibold text-primary-text">
                04 / NATIONWIDE COVERAGE
              </span>
              <h3 className="font-display text-xl font-bold text-ink">
                {locale === "bn"
                  ? "২৪/৭ ঢাকা ডিসপ্যাচ ও দেশব্যাপী রুট"
                  : "24/7 Dhaka dispatch and intercity pickup hubs"}
              </h3>
              <p className="text-sm leading-relaxed text-ink-muted">
                {locale === "bn"
                  ? "হযরত শাহজালাল বিমানবন্দর থেকে দেশের যেকোনো জেলা — স্ট্যান্ডবাই ব্যাকআপ গাড়ি ও স্বচ্ছ রিফান্ড নীতিসহ।"
                  : "Rapid airport & city dispatch with standby backup vehicles and published admin-reviewed refund protection."}
              </p>
            </div>
            <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary-text sm:inline-flex">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {HUBS.map((hub) => {
                const active = hub.id === activeHub;
                return (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => setActiveHub(hub.id)}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors",
                      active
                        ? "bg-charcoal text-charcoal-ink"
                        : "bg-surface-warm text-ink-muted hover:text-ink"
                    )}
                  >
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{hub.name}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface-warm px-4 py-3 text-xs">
              <div className="flex items-center gap-2 font-medium text-ink">
                <Clock className="h-4 w-4 text-primary-text" aria-hidden="true" />
                <span>
                  <strong>{selectedHub.name}:</strong> {selectedHub.eta}
                </span>
              </div>
              <Link
                href="/refund-policy"
                className="font-semibold text-primary-text hover:underline"
              >
                {locale === "bn" ? "রিফান্ড নীতি পড়ুন" : "Read refund policy"}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
