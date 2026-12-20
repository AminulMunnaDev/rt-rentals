"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import {
  ArrowUpDown,
  Calendar,
  Check,
  Clock,
  Info,
  Loader2,
  Maximize2,
  Navigation,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import {
  BANGLADESH_PLACES,
  calculateDistanceFarePaisa,
  estimateDurationMinutes,
  estimateRoadDistanceKm,
  type GeoPoint,
} from "@/lib/bangladesh-places";
import { LocationInput } from "./LocationInput";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

const RouteLeafletMap = dynamic(
  () =>
    import("@/components/map/RouteLeafletMap").then((m) => m.RouteLeafletMap),
  {
    ssr: false,
    loading: () => (
      <div className="shimmer-skeleton flex h-full w-full items-center justify-center rounded-2xl text-xs font-semibold text-ink-muted">
        Loading map...
      </div>
    ),
  }
);

const QUICK_ROUTES: { label: string; fromName: string; toName: string }[] = [
  {
    label: "Dhaka → Pakundia",
    fromName: "Dhaka City",
    toName: "Pakundia, Kishoreganj",
  },
  {
    label: "Dhaka → Chattogram",
    fromName: "Dhaka City",
    toName: "Chattogram",
  },
  {
    label: "Dhaka → Sylhet",
    fromName: "Dhaka City",
    toName: "Sylhet",
  },
  {
    label: "Airport → Dhaka",
    fromName: "Hazrat Shahjalal Airport, Dhaka",
    toName: "Gulshan / Banani, Dhaka",
  },
];

export interface PreselectedCar {
  slug: string;
  name: string;
  perKmPaisa: number;
  minFarePaisa: number;
}

interface RouteMapPlannerProps {
  initialDeparture: GeoPoint;
  initialDestination: GeoPoint;
  initialDistanceKm: number;
  initialDurationMinutes: number;
  initialDate: string;
  initialTime: string;
  selectedCarType?: string;
  initialSelectedCar?: PreselectedCar | null;
}

export function RouteMapPlanner({
  initialDeparture,
  initialDestination,
  initialDistanceKm,
  initialDurationMinutes,
  initialDate,
  initialTime,
  selectedCarType,
  initialSelectedCar = null,
}: RouteMapPlannerProps) {
  const router = useRouter();

  const [selectedCar, setSelectedCar] =
    React.useState<PreselectedCar | null>(initialSelectedCar);
  const [departure, setDeparture] = React.useState<GeoPoint>(initialDeparture);
  const [destination, setDestination] =
    React.useState<GeoPoint>(initialDestination);
  const [date, setDate] = React.useState(initialDate);
  const [time, setTime] = React.useState(initialTime);
  const [pinMode, setPinMode] = React.useState<"departure" | "destination">(
    "destination"
  );
  const [fitVersion, setFitVersion] = React.useState(0);
  const [fullscreen, setFullscreen] = React.useState(false);

  const [distanceKm, setDistanceKm] = React.useState(initialDistanceKm);
  const [durationMinutes, setDurationMinutes] = React.useState(
    initialDurationMinutes
  );
  const [routeCoords, setRouteCoords] = React.useState<[number, number][]>([
    [initialDeparture.lat, initialDeparture.lng],
    [initialDestination.lat, initialDestination.lng],
  ]);
  const [routing, setRouting] = React.useState(false);

  // Lock page scroll & support Escape key when full-screen map is open
  React.useEffect(() => {
    if (!fullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [fullscreen]);

  // Fetch live OSRM road route & distance whenever departure or destination changes
  React.useEffect(() => {
    let active = true;
    async function computeRoute() {
      setRouting(true);
      try {
        const params = new URLSearchParams({
          fromLat: String(departure.lat),
          fromLng: String(departure.lng),
          toLat: String(destination.lat),
          toLng: String(destination.lng),
        });
        const res = await fetch(`/api/geo/route?${params.toString()}`);
        if (!res.ok || !active) return;
        const data = await res.json();
        if (!active) return;
        setDistanceKm(data.distanceKm);
        setDurationMinutes(data.durationMinutes);
        setRouteCoords(data.coordinates ?? []);
      } catch {
        if (!active) return;
        const km = estimateRoadDistanceKm(
          departure.lat,
          departure.lng,
          destination.lat,
          destination.lng
        );
        setDistanceKm(km);
        setDurationMinutes(estimateDurationMinutes(km));
        setRouteCoords([
          [departure.lat, departure.lng],
          [destination.lat, destination.lng],
        ]);
      } finally {
        if (active) setRouting(false);
      }
    }

    computeRoute();
    return () => {
      active = false;
    };
  }, [departure.lat, departure.lng, destination.lat, destination.lng]);

  const handleSelectDeparture = React.useCallback((place: GeoPoint) => {
    setDeparture(place);
    setFitVersion((v) => v + 1);
  }, []);

  const handleSelectDestination = React.useCallback((place: GeoPoint) => {
    setDestination(place);
    setFitVersion((v) => v + 1);
  }, []);

  const handleMapPick = React.useCallback(
    async (mode: "departure" | "destination", lat: number, lng: number) => {
      const tempPoint: GeoPoint = {
        name: "Fetching place name...",
        lat,
        lng,
      };
      if (mode === "departure") setDeparture(tempPoint);
      else setDestination(tempPoint);

      try {
        const res = await fetch(`/api/geo/reverse?lat=${lat}&lng=${lng}`);
        const data = res.ok
          ? await res.json()
          : { name: `${lat.toFixed(4)}, ${lng.toFixed(4)}` };
        const resolved: GeoPoint = { name: data.name, lat, lng };
        if (mode === "departure") {
          setDeparture(resolved);
          toast.success(`Departure pinned: ${resolved.name}`);
        } else {
          setDestination(resolved);
          toast.success(`Destination pinned: ${resolved.name}`);
        }
      } catch {
        const fallback: GeoPoint = {
          name: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          lat,
          lng,
        };
        if (mode === "departure") setDeparture(fallback);
        else setDestination(fallback);
      }
    },
    []
  );

  function handleSwap() {
    setDeparture(destination);
    setDestination(departure);
    setFitVersion((v) => v + 1);
  }

  function applyQuickRoute(fromName: string, toName: string) {
    const f = BANGLADESH_PLACES.find((p) => p.name === fromName);
    const t = BANGLADESH_PLACES.find((p) => p.name === toName);
    if (f && t) {
      setDeparture(f);
      setDestination(t);
      setFitVersion((v) => v + 1);
    }
  }

  function navigateToCars() {
    const sp = new URLSearchParams({
      from: departure.name,
      fromLat: departure.lat.toFixed(5),
      fromLng: departure.lng.toFixed(5),
      to: destination.name,
      toLat: destination.lat.toFixed(5),
      toLng: destination.lng.toFixed(5),
      km: String(distanceKm),
      mins: String(durationMinutes),
      date,
      time,
      ...(selectedCarType && selectedCarType !== "all"
        ? { type: selectedCarType }
        : {}),
    });
    setFullscreen(false);
    if (selectedCar) {
      router.push(`/cars/${selectedCar.slug}?${sp.toString()}`);
    } else {
      router.push(`/cars?${sp.toString()}`);
    }
  }

  const estimatedSelectedCarTaka = selectedCar
    ? Math.round(
        calculateDistanceFarePaisa({
          distanceKm,
          perKmPaisa: selectedCar.perKmPaisa,
          minFarePaisa: selectedCar.minFarePaisa,
        }) / 100
      )
    : null;

  function handleApplyRoute(e: React.FormEvent) {
    e.preventDefault();
    navigateToCars();
  }

  const hours = Math.floor(durationMinutes / 60);
  const mins = durationMinutes % 60;
  const durationLabel = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

  return (
    <>
      <Card id="route-planner" className="overflow-visible p-5 sm:p-6 lg:p-7">
        {/* Selected Car Context Banner (when user picked a car first from /cars) */}
        {selectedCar && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-secondary/25 bg-secondary-soft/70 px-4 py-2.5 text-xs">
            <span className="font-semibold text-ink">
              Booking for:{" "}
              <strong className="text-secondary">{selectedCar.name}</strong> (৳
              {Math.round(selectedCar.perKmPaisa / 100)}/km)
              {estimatedSelectedCarTaka !== null && (
                <span className="ml-2 font-bold text-ink">
                  • Est. ৳{estimatedSelectedCarTaka.toLocaleString("en-IN")}
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={() => setSelectedCar(null)}
              className="font-semibold text-ink-muted hover:text-ink cursor-pointer"
            >
              Show all cars instead
            </button>
          </div>
        )}

        {/* Quick Popular Route Chips */}
        <div className="mb-5 flex flex-wrap items-center gap-2 border-b border-border-warm pb-4">
          <span className="text-xs font-semibold text-ink-subtle">
            Quick routes:
          </span>
          {QUICK_ROUTES.map((qr) => {
            const active =
              departure.name === qr.fromName &&
              destination.name === qr.toName;
            return (
              <button
                key={qr.label}
                type="button"
                onClick={() => applyQuickRoute(qr.fromName, qr.toName)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
                  active
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border-warm bg-canvas text-ink-muted hover:border-border-strong hover:text-ink"
                )}
              >
                {qr.label}
              </button>
            );
          })}
        </div>

        <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Left: Clean Departure / Destination Controls */}
          <form
            onSubmit={handleApplyRoute}
            className="relative z-20 flex flex-col justify-between space-y-5 lg:col-span-5"
          >
            <div className="space-y-4">
              <LocationInput
                label="Departure (Pickup)"
                markerLetter="A"
                markerColor="secondary"
                value={departure}
                onSelect={handleSelectDeparture}
                isPinActive={pinMode === "departure"}
                onActivatePin={() => setPinMode("departure")}
                placeholder="e.g. Dhaka City"
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSwap}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-canvas px-3 py-1 text-xs font-semibold text-ink-muted transition-colors hover:border-ink/25 hover:text-ink cursor-pointer"
                >
                  <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Swap</span>
                </button>
              </div>

              <LocationInput
                label="Destination (Drop-off)"
                markerLetter="B"
                markerColor="primary"
                value={destination}
                onSelect={handleSelectDestination}
                isPinActive={pinMode === "destination"}
                onActivatePin={() => setPinMode("destination")}
                placeholder="e.g. Pakundia, Kishoreganj"
              />

              <div className="grid grid-cols-2 gap-3 pt-1">
                <label className="block">
                  <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
                    <Calendar className="h-3.5 w-3.5 text-primary" />
                    Pickup date
                  </span>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="h-11 w-full rounded-2xl border border-border-warm bg-canvas px-3 text-sm font-semibold text-ink focus:border-primary focus:bg-surface focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    Pickup time
                  </span>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    required
                    className="h-11 w-full rounded-2xl border border-border-warm bg-canvas px-3 text-sm font-semibold text-ink focus:border-primary focus:bg-surface focus:outline-none"
                  />
                </label>
              </div>
            </div>

            {/* Live Distance & Pricing Rule Summary */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-border-warm bg-surface-warm/70 px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface text-primary shadow-2xs">
                    {routing ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Navigation className="h-4 w-4" />
                    )}
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                      Road Distance
                    </p>
                    <p className="text-base font-bold tabular-nums text-ink">
                      {distanceKm} km{" "}
                      <span className="text-xs font-medium text-ink-muted">
                        • est. {durationLabel}
                      </span>
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-secondary-soft px-2.5 py-1 text-[11px] font-bold text-secondary">
                  With Driver
                </span>
              </div>

              <p className="flex items-center gap-1.5 px-1 text-xs font-medium text-ink-muted">
                <Info className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span>
                  Per-km pricing by distance. Highway &amp; bridge tolls are excluded.
                </span>
              </p>

              <Button type="submit" size="md" className="w-full">
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>
                  {selectedCar
                    ? `Continue to Book ${selectedCar.name}`
                    : "See Available Cars & Prices"}
                </span>
              </Button>
            </div>
          </form>

          {/* Right: Live Interactive Leaflet Map */}
          <div className="relative z-0 isolate flex flex-col lg:col-span-7">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPinMode("departure")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
                    pinMode === "departure"
                      ? "bg-secondary text-white"
                      : "bg-surface-warm text-ink-muted hover:text-ink"
                  )}
                >
                  <span>Pin Departure (A)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPinMode("destination")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
                    pinMode === "destination"
                      ? "bg-primary text-white"
                      : "bg-surface-warm text-ink-muted hover:text-ink"
                  )}
                >
                  <span>Pin Destination (B)</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setFullscreen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-canvas px-3 py-1 text-xs font-semibold text-ink transition-colors hover:border-primary hover:text-primary cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Full Screen Map</span>
              </button>
            </div>

            <div className="h-[360px] w-full overflow-hidden rounded-2xl border border-border-warm lg:h-[440px]">
              {!fullscreen && (
                <RouteLeafletMap
                  departure={departure}
                  destination={destination}
                  routeCoordinates={routeCoords}
                  pinMode={pinMode}
                  fitVersion={fitVersion}
                  isFullscreen={false}
                  onToggleFullscreen={() => setFullscreen(true)}
                  onMapPick={handleMapPick}
                />
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Full-Screen Interactive Map Picker Overlay */}
      {fullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full screen route map selector"
          data-lenis-prevent
          className="fixed inset-0 z-50 flex flex-col bg-surface"
        >
          {/* Full-Screen Top Control Bar */}
          <div className="relative z-[1100] border-b border-border-warm bg-surface px-4 py-3.5 shadow-xs sm:px-6">
            <div className="mx-auto flex max-w-7xl flex-col gap-3 lg:flex-row lg:items-end lg:gap-4">
              <div className="grid flex-1 gap-3 sm:grid-cols-2">
                <LocationInput
                  label="Departure (A)"
                  markerLetter="A"
                  markerColor="secondary"
                  value={departure}
                  onSelect={handleSelectDeparture}
                  isPinActive={pinMode === "departure"}
                  onActivatePin={() => setPinMode("departure")}
                  placeholder="Search or click map..."
                />
                <LocationInput
                  label="Destination (B)"
                  markerLetter="B"
                  markerColor="primary"
                  value={destination}
                  onSelect={handleSelectDestination}
                  isPinActive={pinMode === "destination"}
                  onActivatePin={() => setPinMode("destination")}
                  placeholder="Search or click map..."
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 lg:justify-end">
                <div className="flex items-center gap-2 rounded-2xl border border-border-warm bg-canvas px-3.5 py-2 text-xs font-bold text-ink">
                  {routing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                  ) : (
                    <Navigation className="h-3.5 w-3.5 text-primary" />
                  )}
                  <span className="tabular-nums">{distanceKm} km</span>
                  <span className="font-medium text-ink-muted">
                    • {durationLabel}
                  </span>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setFullscreen(false)}
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Done</span>
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={navigateToCars}
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  <span>See Cars</span>
                </Button>

                <button
                  type="button"
                  onClick={() => setFullscreen(false)}
                  aria-label="Close full screen map"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border-warm bg-canvas text-ink transition-colors hover:border-border-strong cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Full-Viewport Map Area */}
          <div className="relative z-0 isolate flex-1 bg-[#f2f0eb] p-2 sm:p-3">
            <RouteLeafletMap
              departure={departure}
              destination={destination}
              routeCoordinates={routeCoords}
              pinMode={pinMode}
              fitVersion={fitVersion}
              isFullscreen={true}
              onToggleFullscreen={() => setFullscreen(false)}
              onMapPick={handleMapPick}
            />
          </div>
        </div>
      )}
    </>
  );
}
