import * as React from "react";
import { CarFront, MapPin } from "lucide-react";
import type { CarType } from "@/lib/demo-catalog";
import { Badge, type BadgeProps } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";

export function CarSilhouette({
  type = "sedan",
  className,
}: {
  type?: CarType | "all";
  className?: string;
}) {
  if (type === "suv" || type === "crossover") {
    return (
      <svg
        viewBox="0 0 48 22"
        fill="none"
        aria-hidden="true"
        className={cn("h-5 w-10", className)}
      >
        <path
          d="M5 15.5h3.2a3.3 3.3 0 0 0 6.6 0h18.4a3.3 3.3 0 0 0 6.6 0H43a2 2 0 0 0 2-2v-3.2c0-1.1-.8-2-1.8-2.2l-5.7-1.1-4.8-4.2A3 3 0 0 0 30.7 2H14.5a3 3 0 0 0-2.5 1.3L8.2 8.2 4.8 9.1A2.5 2.5 0 0 0 3 11.5v2a2 2 0 0 0 2 2Z"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <circle cx="11.5" cy="15.5" r="2.6" stroke="currentColor" strokeWidth="1.7" />
        <circle cx="36.5" cy="15.5" r="2.6" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    );
  }

  if (type === "mpv") {
    return (
      <svg
        viewBox="0 0 48 22"
        fill="none"
        aria-hidden="true"
        className={cn("h-5 w-10", className)}
      >
        <path
          d="M5 15.5h3.2a3.3 3.3 0 0 0 6.6 0h18.4a3.3 3.3 0 0 0 6.6 0H43a2 2 0 0 0 2-2V9.8c0-1.1-.7-2-1.7-2.3l-4.5-1.2-3.4-3.7A2.6 2.6 0 0 0 33.5 2H10.5A2.5 2.5 0 0 0 8 4.5V8l-3.4 1.1A2.2 2.2 0 0 0 3 11.2v2.3a2 2 0 0 0 2 2Z"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <circle cx="11.5" cy="15.5" r="2.6" stroke="currentColor" strokeWidth="1.7" />
        <circle cx="36.5" cy="15.5" r="2.6" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 48 22"
      fill="none"
      aria-hidden="true"
      className={cn("h-5 w-10", className)}
    >
      <path
        d="M5 15.5h3.2a3.3 3.3 0 0 0 6.6 0h18.4a3.3 3.3 0 0 0 6.6 0H43a2 2 0 0 0 2-2v-2c0-1.1-.7-2-1.8-2.3l-5.7-1.4-4.7-4.3A3 3 0 0 0 30.8 3H17.2a3 3 0 0 0-2.3 1.1L10.8 8.7 5.2 9.8A2.5 2.5 0 0 0 3 12.2v1.3a2 2 0 0 0 2 2Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle cx="11.5" cy="15.5" r="2.6" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="36.5" cy="15.5" r="2.6" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

/**
 * Sleek asphalt-and-amber dashed highway divider between landing sections.
 */
export function RoadDivider({
  label,
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden={!label}
      className={cn("mx-auto max-w-6xl px-4 sm:px-6", className)}
    >
      <div className="relative flex h-7 items-center overflow-hidden rounded-full bg-ink px-4 shadow-xs">
        <div className="highway-strip h-[2.5px] flex-1 opacity-85" />
        <span className="mx-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-accent">
          <CarFront className="h-3 w-3 text-primary" aria-hidden="true" />
          {label ?? "RT Highway Fleet"}
        </span>
        <div className="highway-strip h-[2.5px] flex-1 opacity-85" />
      </div>
    </div>
  );
}

/**
 * Visual mini highway route track inside route cards.
 */
export function RouteRoadTrack({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex items-center gap-2 rounded-xl bg-surface-warm/90 px-3 py-1.5",
        className
      )}
    >
      <span className="h-2 w-2 rounded-full bg-secondary ring-4 ring-secondary/15" />
      <div className="relative flex flex-1 items-center">
        <div className="h-[2px] w-full border-t-2 border-dashed border-ink/20" />
        <span className="absolute left-1/2 -translate-x-1/2 rounded-full bg-surface px-1.5 py-0.5 text-primary shadow-2xs">
          <CarFront className="h-3 w-3" />
        </span>
      </div>
      <MapPin className="h-3.5 w-3.5 text-primary" />
    </div>
  );
}

/**
 * Automotive themed top banner for inner pages so every screen feels unmistakably car-rental.
 */
export function PageCarBanner({
  eyebrow,
  eyebrowTone = "accent",
  title,
  subtitle,
  rightSlot,
  className,
}: {
  eyebrow: string;
  eyebrowTone?: BadgeProps["tone"];
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[2rem] border border-border-warm bg-ink px-5 py-6 text-white shadow-[0_18px_44px_-20px_rgba(27,31,42,0.5)] sm:px-8 sm:py-7",
        className
      )}
    >
      {/* Subtle highway curve SVG */}
      <svg
        viewBox="0 0 600 180"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 bottom-0 h-full w-[340px] opacity-25 sm:w-[440px]"
      >
        <path
          d="M40 175 C 180 120, 320 40, 590 24"
          stroke="#FFC532"
          strokeWidth="2.5"
          strokeDasharray="10 10"
        />
        <path
          d="M0 180 C 160 150, 340 86, 600 66"
          stroke="#FF5A36"
          strokeWidth="3"
          strokeOpacity="0.65"
        />
      </svg>

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <Badge tone={eyebrowTone} className="mb-2.5">
            <CarFront className="h-3.5 w-3.5" aria-hidden="true" />
            {eyebrow}
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 text-sm leading-relaxed text-white/75 sm:text-base">
              {subtitle}
            </p>
          )}
        </div>
        {rightSlot && <div className="relative shrink-0">{rightSlot}</div>}
      </div>

      <div className="relative mt-5 h-[2px] w-full overflow-hidden rounded-full bg-white/10">
        <div className="highway-strip h-full w-full opacity-75" />
      </div>
    </div>
  );
}
