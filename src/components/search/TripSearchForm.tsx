"use client";

import * as React from "react";
import {
  Calendar,
  Clock,
  KeyRound,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized, type LocalizedText, type RentalMode } from "@/lib/demo-catalog";
import { getTomorrowDateIso } from "@/lib/dates";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export interface SearchRouteOption {
  slug: string;
  name: LocalizedText;
  tag?: LocalizedText;
}

interface TripSearchFormProps {
  routes: SearchRouteOption[];
  initialRouteSlug?: string;
  initialMode?: RentalMode;
  initialDate?: string;
  initialTime?: string;
  compact?: boolean;
}

export function TripSearchForm({
  routes,
  initialRouteSlug,
  initialMode = "with_driver",
  initialDate,
  initialTime = "09:00",
  compact = false,
}: TripSearchFormProps) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("search");
  const router = useRouter();

  const [mode, setMode] = React.useState<RentalMode>(initialMode);
  const [routeSlug, setRouteSlug] = React.useState<string>(
    initialRouteSlug ?? routes[0]?.slug ?? ""
  );
  const [date, setDate] = React.useState<string>(
    initialDate ?? getTomorrowDateIso()
  );
  const [time, setTime] = React.useState<string>(initialTime);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams({
      route: routeSlug,
      mode,
      date,
      time,
    });
    router.push(`/cars?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "rounded-[1.75rem] p-4 sm:p-6",
        compact ? "tactile-card bg-surface" : "glass-dock"
      )}
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="text-sm font-bold text-ink">{t("title")}</span>
        </div>

        <div
          role="radiogroup"
          aria-label={t("modeLabel")}
          className="grid grid-cols-2 rounded-2xl border border-border-warm bg-surface-warm p-1"
        >
          <button
            type="button"
            role="radio"
            aria-checked={mode === "with_driver"}
            onClick={() => setMode("with_driver")}
            className={cn(
              "flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-all sm:text-sm cursor-pointer",
              mode === "with_driver"
                ? "bg-surface text-ink shadow-[0_2px_10px_-3px_rgba(27,31,42,0.16)]"
                : "text-ink-muted hover:text-ink"
            )}
          >
            <UserCheck className="h-4 w-4 text-secondary" aria-hidden="true" />
            <span>{t("withDriver")}</span>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={mode === "self_drive"}
            onClick={() => setMode("self_drive")}
            className={cn(
              "flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition-all sm:text-sm cursor-pointer",
              mode === "self_drive"
                ? "bg-surface text-ink shadow-[0_2px_10px_-3px_rgba(27,31,42,0.16)]"
                : "text-ink-muted hover:text-ink"
            )}
          >
            <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>{t("selfDrive")}</span>
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <label className="block sm:col-span-2 lg:col-span-5">
          <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
            <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            {t("routeLabel")}
          </span>
          <select
            value={routeSlug}
            onChange={(e) => setRouteSlug(e.target.value)}
            className="h-12 w-full rounded-2xl border border-border-warm bg-canvas px-3.5 text-sm font-semibold text-ink transition-colors hover:border-border-strong focus:border-primary focus:bg-surface focus:outline-none"
          >
            {routes.map((route) => (
              <option key={route.slug} value={route.slug}>
                {getLocalized(route.name, locale)}
              </option>
            ))}
          </select>
        </label>

        <label className="block lg:col-span-2">
          <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
            <Calendar className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
            {t("dateLabel")}
          </span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="h-12 w-full rounded-2xl border border-border-warm bg-canvas px-3 text-sm font-semibold text-ink transition-colors hover:border-border-strong focus:border-primary focus:bg-surface focus:outline-none"
          />
        </label>

        <label className="block lg:col-span-2">
          <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
            <Clock className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
            {t("timeLabel")}
          </span>
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            required
            className="h-12 w-full rounded-2xl border border-border-warm bg-canvas px-3 text-sm font-semibold text-ink transition-colors hover:border-border-strong focus:border-primary focus:bg-surface focus:outline-none"
          />
        </label>

        <div className="flex items-end sm:col-span-2 lg:col-span-3">
          <Button type="submit" size="md" className="w-full">
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{t("cta")}</span>
          </Button>
        </div>
      </div>

      {/* 1-tap quick route pills on non-compact hero search dock */}
      {!compact && routes.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border-warm/70 pt-3.5">
          {routes.slice(0, 4).map((r) => {
            const active = r.slug === routeSlug;
            const chipLabel = r.tag
              ? getLocalized(r.tag, locale)
              : getLocalized(r.name, locale);
            return (
              <button
                key={r.slug}
                type="button"
                onClick={() => setRouteSlug(r.slug)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold transition-all cursor-pointer",
                  active
                    ? "bg-ink text-white shadow-xs"
                    : "border border-border-warm bg-surface-warm/70 text-ink-muted hover:border-ink/25 hover:text-ink"
                )}
              >
                {chipLabel}
              </button>
            );
          })}
        </div>
      )}

      {mode === "self_drive" && (
        <div className="mt-3.5 flex items-start gap-2 rounded-2xl border border-accent/60 bg-accent-soft px-3.5 py-2.5 text-xs font-medium text-ink">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
          <span>{t("selfDriveNote")}</span>
        </div>
      )}
    </form>
  );
}
