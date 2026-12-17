"use client";

import * as React from "react";
import { Calendar, Clock, KeyRound, MapPin, Search, ShieldCheck, UserCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized, type LocalizedText, type RentalMode } from "@/lib/demo-catalog";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export interface SearchRouteOption {
  slug: string;
  name: LocalizedText;
}

interface TripSearchFormProps {
  routes: SearchRouteOption[];
  initialRouteSlug?: string;
  initialMode?: RentalMode;
  initialDate?: string;
  initialTime?: string;
  compact?: boolean;
}

function getDefaultDate(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().slice(0, 10);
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
  const [date, setDate] = React.useState<string>(initialDate ?? getDefaultDate());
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
        "tactile-card rounded-3xl p-4 sm:p-6",
        compact
          ? "bg-surface"
          : "bg-surface shadow-[0_2px_6px_rgba(27,31,42,0.06),0_20px_44px_-16px_rgba(27,31,42,0.14)]"
      )}
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-sm font-bold text-ink">{t("title")}</span>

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
              "flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-all cursor-pointer",
              mode === "with_driver"
                ? "bg-surface text-ink shadow-[0_2px_8px_-2px_rgba(27,31,42,0.14)]"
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
              "flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-all cursor-pointer",
              mode === "self_drive"
                ? "bg-surface text-ink shadow-[0_2px_8px_-2px_rgba(27,31,42,0.14)]"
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
            className="h-12 w-full rounded-2xl border border-border-warm bg-canvas px-3.5 text-sm font-semibold text-ink transition-colors focus:border-primary focus:bg-surface focus:outline-none"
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
            className="h-12 w-full rounded-2xl border border-border-warm bg-canvas px-3 text-sm font-semibold text-ink transition-colors focus:border-primary focus:bg-surface focus:outline-none"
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
            className="h-12 w-full rounded-2xl border border-border-warm bg-canvas px-3 text-sm font-semibold text-ink transition-colors focus:border-primary focus:bg-surface focus:outline-none"
          />
        </label>

        <div className="flex items-end sm:col-span-2 lg:col-span-3">
          <Button type="submit" size="md" className="w-full">
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{t("cta")}</span>
          </Button>
        </div>
      </div>

      {mode === "self_drive" && (
        <div className="mt-3.5 flex items-start gap-2 rounded-2xl border border-accent/50 bg-accent-soft px-3.5 py-2.5 text-xs font-medium text-ink">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
          <span>{t("selfDriveNote")}</span>
        </div>
      )}
    </form>
  );
}
