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
        <span className="flex items-center gap-2 text-xs font-medium text-ink-muted">
          <span
            className={cn(
              "inline-flex h-5 w-5 items-center justify-center rounded-md text-[11px] font-semibold",
              markerColor === "secondary"
                ? "bg-secondary-soft text-secondary"
                : "bg-primary-soft text-primary-text"
            )}
          >
            {markerLetter}
          </span>
          <span>{label}</span>
        </span>

        {onActivatePin && (
          <button
            type="button"
            onClick={onActivatePin}
            className={cn(
              "inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors duration-150",
              isPinActive
                ? "bg-primary text-primary-ink"
                : "text-ink-muted hover:bg-surface-warm hover:text-ink"
            )}
          >
            <Crosshair className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>{isPinActive ? "Click map" : "Pin on map"}</span>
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
          aria-label={label}
          className={cn(
            "h-11 w-full rounded-lg border bg-surface px-3.5 pr-9 text-sm font-medium text-ink placeholder:text-ink-subtle transition-colors duration-150 focus:outline-none",
            isPinActive
              ? "border-primary bg-primary-soft/25"
              : "border-border-warm hover:border-border-strong focus:border-primary"
          )}
        />
        {loading && (
          <Loader2
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-ink-subtle"
            strokeWidth={1.5}
          />
        )}
      </div>

      {open && results.length > 0 && (
        <ul
          role="listbox"
          aria-label={`${label} suggestions`}
          className="exec-panel-elevated absolute left-0 right-0 top-full z-[1200] mt-2 max-h-60 overflow-y-auto rounded-xl border border-border-warm p-1.5"
        >
          {results.map((place) => (
            <li key={`${place.name}-${place.lat}-${place.lng}`}>
              <button
                type="button"
                onClick={() => {
                  onSelect(place);
                  setDraftQuery(null);
                  setOpen(false);
                }}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-ink transition-colors duration-150 hover:bg-surface-warm"
              >
                <MapPin
                  className="h-4 w-4 shrink-0 text-ink-subtle"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="truncate">{place.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
