"use client";

import * as React from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import {
  calculateTripFareBreakdown,
  TRIP_TYPE_OPTIONS,
  type TripType,
} from "@/lib/bangladesh-places";
import { formatPaisa, toLocaleDigits } from "@/lib/format";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

interface CarTripBookingPanelProps {
  locale: AppLocale;
  carSlug: string;
  perKmPaisa: number;
  bodyRentPaisa: number;
  minFarePaisa: number;
  seats: number;
  luggage: number;
  hasRoute: boolean;
  fromName: string;
  toName: string;
  distanceKm: number;
  durationMinutes: number;
  initialDate: string;
  initialTime: string;
  routeQuery: string;
  proceedLabel: string;
  holdNote: string;
}

export function CarTripBookingPanel({
  locale,
  carSlug,
  perKmPaisa,
  bodyRentPaisa,
  minFarePaisa,
  seats,
  luggage,
  hasRoute,
  fromName,
  toName,
  distanceKm,
  durationMinutes,
  initialDate,
  initialTime,
  routeQuery,
  proceedLabel,
  holdNote,
}: CarTripBookingPanelProps) {
  const router = useRouter();

  const [tripType, setTripType] = React.useState<TripType>("drop_off");
  const [days, setDays] = React.useState<number>(1);
  const [date, setDate] = React.useState(initialDate);
  const [time, setTime] = React.useState(initialTime);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const perKmTaka = Math.round(perKmPaisa / 100);
  const bodyRentTaka = Math.round(bodyRentPaisa / 100);

  function selectTripType(next: TripType) {
    setTripType(next);
    setError(null);
    if (next === "drop_off") {
      setDays(1);
    } else if (next === "round_trip_stay" && days < 2) {
      setDays(2);
    }
  }

  const minDays = tripType === "round_trip_stay" ? 2 : 1;
  const canAdjustDays = tripType !== "drop_off";
  const isBodyOnly = tripType === "body_only";
  const canBookDirectly = hasRoute || isBodyOnly;

  const breakdown = calculateTripFareBreakdown({
    tripType,
    days,
    distanceKm,
    perKmPaisa,
    bodyRentPaisa,
    minFarePaisa,
  });

  async function handleHoldCar() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carId: carSlug,
          tripType: breakdown.tripType,
          days: breakdown.days,
          fromName: isBodyOnly ? "Custom Pickup (Body Rent)" : fromName,
          toName: isBodyOnly
            ? `Body Rent Only (${breakdown.days} ${breakdown.days === 1 ? "day" : "days"})`
            : toName,
          distanceKm: isBodyOnly ? 0 : distanceKm,
          durationMinutes,
          date,
          time,
        }),
      });

      if (res.status === 401) {
        toast.info("Sign in with your phone OTP to hold this car.");
        const returnPath = hasRoute
          ? `/cars/${carSlug}?${routeQuery}`
          : `/cars/${carSlug}`;
        router.push(`/login?next=${encodeURIComponent(returnPath)}`);
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        const msg =
          data.error ?? "Slot unavailable. Please choose another car or time.";
        setError(msg);
        toast.error(msg);
        return;
      }

      toast.success("Car and driver slot locked for 15 minutes");
      router.push(`/checkout/${data.booking.id}`);
    } catch {
      const msg = "Network error while holding this car. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Card className="sticky top-24 p-6">
        <div className="mb-5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-secondary-soft px-2.5 py-1 text-xs font-semibold text-secondary">
            <UserCheck className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>
              {locale === "bn" ? "ড্রাইভারসহ সেবা" : "Dedicated driver included"}
            </span>
          </span>
          {hasRoute && !isBodyOnly && (
            <Link
              href={`/?${routeQuery}&car=${carSlug}#route-planner`}
              className="text-xs font-semibold text-primary-text hover:underline"
            >
              {locale === "bn" ? "রুট পরিবর্তন" : "Change route"}
            </Link>
          )}
        </div>

        {/* 4 Trip Package Options */}
        <div className="space-y-2.5">
          <p className="text-xs font-medium text-ink-muted">
            {locale === "bn" ? "ভাড়ার ধরন বেছে নিন" : "Choose rental option"}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {TRIP_TYPE_OPTIONS.map((opt) => {
              const active = tripType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => selectTripType(opt.id)}
                  className={cn(
                    "flex cursor-pointer flex-col items-start rounded-xl border p-3 text-left transition-colors duration-150",
                    active
                      ? "border-charcoal bg-charcoal text-charcoal-ink"
                      : "border-border-warm bg-surface text-ink hover:border-border-strong hover:bg-surface-warm/60"
                  )}
                >
                  <span className="text-xs font-semibold leading-snug">
                    {locale === "bn" ? opt.labelBn : opt.shortEn}
                  </span>
                  <span
                    className={cn(
                      "mt-1 text-[11px] leading-tight",
                      active ? "text-charcoal-muted" : "text-ink-subtle"
                    )}
                  >
                    {opt.id === "drop_off" && "1x km + 1d body"}
                    {opt.id === "round_trip" && "2x km + body/day"}
                    {opt.id === "round_trip_stay" && "2x km + stay days"}
                    {opt.id === "body_only" && "Body fare only"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Option Explanation (tinted well, no nested border) */}
        <div
          className={cn(
            "mt-4 rounded-xl px-4 py-3 text-xs leading-relaxed",
            isBodyOnly
              ? "bg-secondary-soft text-ink"
              : "bg-surface-warm text-ink-muted"
          )}
        >
          {isBodyOnly ? (
            <p className="flex items-start gap-2 font-medium">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-secondary"
                strokeWidth={1.5}
              />
              <span>
                {locale === "bn"
                  ? "জ্বালানি, ড্রাইভারের খরচ ও সকল টোল আপনি বহন করবেন। RT RENTAL শুধুমাত্র গাড়ির বডি ভাড়া পাবে।"
                  : "All on your side: you pay fuel, driver allowance, and tolls directly. RT RENTAL receives ONLY the car's body rent."}
              </span>
            </p>
          ) : (
            <p>
              {
                TRIP_TYPE_OPTIONS.find((o) => o.id === tripType)?.[
                  locale === "bn" ? "descBn" : "descEn"
                ]
              }
            </p>
          )}
        </div>

        {/* Multi-Day Stepper */}
        {canAdjustDays && (
          <div className="mt-4 flex items-center justify-between rounded-xl bg-surface-warm px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-ink">
                {tripType === "round_trip_stay"
                  ? locale === "bn"
                    ? "গাড়ি কয়দিন থাকবে?"
                    : "Stay duration"
                  : locale === "bn"
                  ? "মোট দিন"
                  : "Rental days"}
              </p>
              <p className="text-xs tabular-nums text-ink-muted">
                ৳{toLocaleDigits(bodyRentTaka.toLocaleString("en-IN"), locale)}/day body rent
              </p>
            </div>

            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease days"
                disabled={days <= minDays}
                onClick={() => setDays((d) => Math.max(minDays, d - 1))}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border-strong bg-surface text-ink transition-colors duration-150 hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Minus className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
              <span className="min-w-[56px] text-center text-sm font-semibold tabular-nums text-ink">
                {toLocaleDigits(breakdown.days, locale)}{" "}
                {breakdown.days === 1 ? "day" : "days"}
              </span>
              <button
                type="button"
                aria-label="Increase days"
                disabled={days >= 30}
                onClick={() => setDays((d) => Math.min(30, d + 1))}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border-strong bg-surface text-ink transition-colors duration-150 hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        )}

        {/* Pickup Date/Time for Body Rent Only without route */}
        {isBodyOnly && !hasRoute && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <Calendar className="h-3.5 w-3.5 text-ink-subtle" strokeWidth={1.5} />
                <span>Pickup date</span>
              </span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-11 w-full rounded-lg border border-border-warm bg-surface px-3 text-sm font-medium text-ink focus:border-primary focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <Clock className="h-3.5 w-3.5 text-ink-subtle" strokeWidth={1.5} />
                <span>Pickup time</span>
              </span>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="h-11 w-full rounded-lg border border-border-warm bg-surface px-3 text-sm font-medium text-ink focus:border-primary focus:outline-none"
              />
            </label>
          </div>
        )}

        {/* Selected Route Well */}
        {hasRoute && !isBodyOnly && (
          <div className="mt-4 space-y-2.5 rounded-xl bg-surface-warm p-4 text-xs">
            <div className="flex items-start gap-2.5">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-secondary"
                strokeWidth={1.5}
              />
              <div>
                <span className="block text-ink-subtle">Departure</span>
                <span className="font-semibold text-ink">{fromName}</span>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-primary-text"
                strokeWidth={1.5}
              />
              <div>
                <span className="block text-ink-subtle">Destination</span>
                <span className="font-semibold text-ink">{toName}</span>
              </div>
            </div>
          </div>
        )}

        {/* Itemized Fare Breakdown */}
        <dl className="mt-5 space-y-2.5 border-t border-border-warm pt-4 text-xs sm:text-sm">
          <div className="flex justify-between gap-2">
            <dt className="text-ink-muted">
              Car body rent (৳
              {toLocaleDigits(bodyRentTaka.toLocaleString("en-IN"), locale)} x{" "}
              {toLocaleDigits(breakdown.days, locale)}d)
            </dt>
            <dd className="font-semibold tabular-nums text-ink">
              {formatPaisa(breakdown.bodyRentTotalPaisa, locale)}
            </dd>
          </div>

          {!isBodyOnly && hasRoute && (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">
                Distance ({toLocaleDigits(breakdown.billableDistanceKm, locale)}{" "}
                km x ৳{toLocaleDigits(perKmTaka, locale)}/km)
              </dt>
              <dd className="font-semibold tabular-nums text-ink">
                {formatPaisa(breakdown.distanceChargePaisa, locale)}
              </dd>
            </div>
          )}

          {!isBodyOnly && !hasRoute && (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Distance rate</dt>
              <dd className="font-semibold tabular-nums text-ink">
                ৳{toLocaleDigits(perKmTaka, locale)} / km
              </dd>
            </div>
          )}

          {isBodyOnly ? (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Fuel, driver cost, tolls</dt>
              <dd className="font-semibold text-secondary">Guest side (৳0 to RT)</dd>
            </div>
          ) : (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Highway and bridge tolls</dt>
              <dd className="text-ink-subtle">Excluded</dd>
            </div>
          )}

          {!hasRoute && !isBodyOnly && (
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Capacity</dt>
              <dd className="font-semibold text-ink">
                {toLocaleDigits(seats, locale)} seats,{" "}
                {toLocaleDigits(luggage, locale)} bags
              </dd>
            </div>
          )}
        </dl>

        {/* Total / Rate Summary */}
        <div className="my-5 border-t border-border-warm pt-4">
          {canBookDirectly ? (
            <>
              <span className="block text-xs text-ink-muted">
                {isBodyOnly
                  ? locale === "bn"
                    ? "মোট গাড়ি বডি ভাড়া (RT RENTAL)"
                    : "Total car body fare (payable to RT RENTAL)"
                  : locale === "bn"
                  ? "মোট আনুমানিক ভাড়া (টোল ছাড়া)"
                  : "Total estimated fare (without tolls)"}
              </span>
              <span className="mt-1 block text-3xl font-bold tabular-nums tracking-tight text-ink">
                {formatPaisa(breakdown.totalPaisa, locale)}
              </span>
            </>
          ) : (
            <>
              <span className="block text-xs text-ink-muted">
                Car body rent plus per-km rate
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-3xl font-bold tabular-nums tracking-tight text-ink">
                  ৳{toLocaleDigits(bodyRentTaka.toLocaleString("en-IN"), locale)}
                  <span className="text-sm font-normal text-ink-subtle">/day</span>
                </span>
                <span className="text-sm font-semibold tabular-nums text-primary-text">
                  + ৳{toLocaleDigits(perKmTaka, locale)}/km
                </span>
              </div>
            </>
          )}
        </div>

        {/* Action CTA */}
        {canBookDirectly ? (
          <div>
            <Button
              type="button"
              size="lg"
              disabled={busy}
              onClick={handleHoldCar}
              className="w-full"
            >
              {busy ? "Locking slot..." : proceedLabel}
            </Button>
            {error && (
              <div className="mt-3 flex items-start gap-2 rounded-xl bg-primary-soft px-3.5 py-2.5 text-xs font-medium text-primary-text">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-ink-muted">
              <Clock className="h-3.5 w-3.5 text-ink-subtle" strokeWidth={1.5} aria-hidden="true" />
              <span>{holdNote}</span>
            </p>
          </div>
        ) : (
          <div>
            <Link
              href={`/?car=${carSlug}#route-planner`}
              className={buttonClasses({
                variant: "primary",
                size: "lg",
                className: "w-full",
              })}
            >
              {locale === "bn"
                ? "ম্যাপে রুট বেছে নিয়ে বুক করুন"
                : "Choose route on map to book"}
            </Link>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-ink-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-secondary" strokeWidth={1.5} aria-hidden="true" />
              <span>
                Or select <strong className="font-semibold text-ink">Body Rent Only</strong> above to book without distance
              </span>
            </p>
          </div>
        )}
      </Card>

      {/* Mobile Sticky Bottom Bar */}
      <div className="fixed inset-x-0 bottom-0 z-[200] border-t border-border-warm bg-surface/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div>
            <span className="block text-xs text-ink-muted">
              {isBodyOnly
                ? `Body only (${breakdown.days}d)`
                : hasRoute
                ? `${toLocaleDigits(breakdown.billableDistanceKm, locale)} km + ${breakdown.days}d body`
                : `Body + ৳${toLocaleDigits(perKmTaka, locale)}/km`}
            </span>
            <span className="text-xl font-bold tabular-nums text-ink">
              {canBookDirectly
                ? formatPaisa(breakdown.totalPaisa, locale)
                : `৳${toLocaleDigits(bodyRentTaka.toLocaleString("en-IN"), locale)}/d`}
            </span>
          </div>

          {canBookDirectly ? (
            <Button
              type="button"
              size="md"
              disabled={busy}
              onClick={handleHoldCar}
              className="shrink-0 px-5"
            >
              {busy ? "Locking..." : proceedLabel}
            </Button>
          ) : (
            <Link
              href={`/?car=${carSlug}#route-planner`}
              className={buttonClasses({
                variant: "primary",
                size: "md",
                className: "shrink-0 px-5",
              })}
            >
              Select route
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
