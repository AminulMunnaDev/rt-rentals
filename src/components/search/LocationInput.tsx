"use client";

import * as React from "react";
import { Crosshair, Loader2, MapPin } from "lucide-react";
import { BANGLADESH_PLACES, type GeoPoint } from "@/lib/bangladesh-places";
import { cn } from "@/lib/cn";

interface LocationInputProps {
  label: string;
  markerLetter: "A" | "B";
  markerColor: "secondary" | "primary";
  value: GeoPoint;
  onSelect: (place: GeoPoint) => void;
  isPinActive?: boolean;
  onActivatePin?: () => void;
  placeholder?: string;
}

export function LocationInput({
  label,
  markerLetter,
  markerColor,
  value,
  onSelect,
  isPinActive,
  onActivatePin,
  placeholder,
}: LocationInputProps) {
  const [draftQuery, setDraftQuery] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);
  const [remoteResults, setRemoteResults] = React.useState<GeoPoint[]>(
    BANGLADESH_PLACES.slice(0, 7)
  );
  const [loading, setLoading] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  const displayValue = draftQuery ?? value.name;
  const trimmed = displayValue.trim();
  const isPresetQuery = trimmed.length < 2 || trimmed === value.name;
  const results = isPresetQuery ? BANGLADESH_PLACES.slice(0, 7) : remoteResults;

  // Close dropdown on outside click
  React.useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setDraftQuery(null);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  // Debounced search via /api/geo/search
  React.useEffect(() => {
    if (!open || isPresetQuery) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/geo/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = await res.json();
          setRemoteResults(data.places ?? []);
        }
      } catch {
        // Ignore aborted search requests
      } finally {
        setLoading(false);
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, open, isPresetQuery]);

  return (
    <div ref={containerRef} className="relative">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-xs font-semibold text-ink-muted">
          <span
            className={cn(
              "inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold text-white",
              markerColor === "secondary" ? "bg-secondary" : "bg-primary"
            )}
          >
            {markerLetter}
          </span>
          {label}
        </span>

        {onActivatePin && (
          <button
            type="button"
            onClick={onActivatePin}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer",
              isPinActive
                ? markerColor === "secondary"
                  ? "bg-secondary text-white"
                  : "bg-primary text-white"
                : "bg-surface-warm text-ink-muted hover:text-ink"
            )}
          >
            <Crosshair className="h-3 w-3" aria-hidden="true" />
            <span>{isPinActive ? "Click map now" : "Pin on map"}</span>
          </button>
        )}
      </div>

      <div className="relative">
        <input
          type="text"
          value={displayValue}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setDraftQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className={cn(
            "h-12 w-full rounded-2xl border bg-canvas px-4 pr-9 text-sm font-semibold text-ink transition-colors focus:bg-surface focus:outline-none",
            isPinActive
              ? markerColor === "secondary"
                ? "border-secondary ring-2 ring-secondary/15"
                : "border-primary ring-2 ring-primary/15"
              : "border-border-warm focus:border-primary"
          )}
        />
        {loading && (
          <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-ink-subtle" />
        )}
      </div>

      {open && results.length > 0 && (
        <ul className="absolute left-0 right-0 top-full z-[1200] mt-1.5 max-h-60 overflow-y-auto rounded-2xl border border-border-warm bg-surface p-1.5 shadow-[0_18px_40px_-14px_rgba(24,26,32,0.2)]">
          {results.map((place) => (
            <li key={`${place.name}-${place.lat}-${place.lng}`}>
              <button
                type="button"
                onClick={() => {
                  onSelect(place);
                  setDraftQuery(null);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-ink transition-colors hover:bg-surface-warm cursor-pointer"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span className="truncate">{place.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
