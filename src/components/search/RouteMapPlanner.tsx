"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import {
  ArrowUpDown,
  Calendar,
  CarFront,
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
import { cn } from "@/lib/cn";

const RouteLeafletMap = dynamic(
  () =>
    import("@/components/map/RouteLeafletMap").then((m) => m.RouteLeafletMap),
  {
    ssr: false,
    loading: () => (
      <div className="shimmer-skeleton flex h-full w-full items-center justify-center rounded-xl text-xs font-medium text-ink-muted">
        Loading Bangladesh route map
      </div>
    ),
  }
);

const QUICK_ROUTES: { label: string; fromName: string; toName: string }[] = [
  {
    label: "Dhaka to Pakundia",
    fromName: "Dhaka City",
    toName: "Pakundia, Kishoreganj",
  },
  {
    label: "Dhaka to Chattogram",
    fromName: "Dhaka City",
    toName: "Chattogram",
  },
  {
    label: "Dhaka to Sylhet",
    fromName: "Dhaka City",
    toName: "Sylhet",
  },
  {
    label: "Airport to Dhaka",
    fromName: "Hazrat Shahjalal Airport, Dhaka",
    toName: "Gulshan / Banani, Dhaka",
  },
];

const VEHICLE_CATEGORIES = [
  { value: "all", label: "All vehicles" },
  { value: "sedan", label: "Sedan" },
  { value: "crossover", label: "Crossover" },
  { value: "mpv", label: "7-Seat MPV" },
  { value: "suv", label: "VIP SUV" },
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
  selectedCarType = "all",
  initialSelectedCar = null,
}: RouteMapPlannerProps) {
  const router = useRouter();

  const [selectedCar, setSelectedCar] =
    React.useState<PreselectedCar | null>(initialSelectedCar);
  const [departure, setDeparture] = React.useState<GeoPoint>(initialDeparture);
  const [destination, setDestination] =
    React.useState<GeoPoint>(initialDestination);
  const [pickupDate, setPickupDate] = React.useState(initialDate);
  const [returnDate, setReturnDate] = React.useState(initialDate);
  const [pickupTime, setPickupTime] = React.useState(initialTime);
  const [carCategory, setCarCategory] = React.useState(selectedCarType);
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

  React.useEffect(() => {
    if (!fullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.__rtLenis?.stop();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.__rtLenis?.start();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [fullscreen]);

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
        name: "Locating place",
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
          toast.success(`Pickup pinned: ${resolved.name}`);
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

  function handlePickupDateChange(nextDate: string) {
    setPickupDate(nextDate);
    if (returnDate < nextDate) {
      setReturnDate(nextDate);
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
      date: pickupDate,
      returnDate,
      time: pickupTime,
      ...(carCategory && carCategory !== "all" ? { type: carCategory } : {}),
    });
    setFullscreen(false);
    if (selectedCar) {
      router.push(`/cars/${selectedCar.slug}?${sp.toString()}`);
    } else {
      router.push(`/cars?${sp.toString()}`);
    }
  }

  function handleApplyRoute(e: React.FormEvent) {
    e.preventDefault();
    navigateToCars();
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

  const hours = Math.floor(durationMinutes / 60);
  const mins = durationMinutes % 60;
  const durationLabel = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

  return (
    <>
      <div
        id="route-planner"
        className="exec-panel-elevated rounded-2xl p-5 sm:p-6 lg:p-7"
      >
        {/* Selected Car Context Bar */}
        {selectedCar && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-primary-soft px-4 py-3 text-sm">
            <p className="font-medium text-ink">
              Booking for{" "}
              <span className="font-semibold text-primary-text">
                {selectedCar.name}
              </span>{" "}
              <span className="tabular-nums text-ink-muted">
                (৳{Math.round(selectedCar.perKmPaisa / 100)}/km
                {estimatedSelectedCarTaka !== null
                  ? `, est. ৳${estimatedSelectedCarTaka.toLocaleString("en-IN")}`
                  : ""}
                )
              </span>
            </p>
            <button
              type="button"
              onClick={() => setSelectedCar(null)}
              className="cursor-pointer text-xs font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline"
            >
              Show all vehicles
            </button>
          </div>
        )}

        {/* Popular Route Presets */}
        <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-border-warm pb-4">
          <span className="mr-1 text-xs font-medium text-ink-subtle">
            Popular routes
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
                  "h-8 cursor-pointer rounded-lg px-3 text-xs font-medium transition-colors duration-150",
                  active
                    ? "bg-charcoal text-charcoal-ink"
                    : "bg-surface-warm text-ink-muted hover:bg-surface-tint hover:text-ink"
                )}
              >
                {qr.label}
              </button>
            );
          })}
        </div>

        {/* Main Booking Form + Interactive Bangladesh Route Map */}
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
          <form
            onSubmit={handleApplyRoute}
            className="relative z-20 flex flex-col justify-between gap-5 lg:col-span-5"
          >
            <div className="space-y-4">
              <LocationInput
                label="Pickup location"
                markerLetter="A"
                markerColor="secondary"
                value={departure}
                onSelect={handleSelectDeparture}
                isPinActive={pinMode === "departure"}
                onActivatePin={() => setPinMode("departure")}
                placeholder="Dhaka City, Airport, Banani"
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSwap}
                  className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md bg-surface-warm px-2.5 text-xs font-medium text-ink-muted transition-colors duration-150 hover:bg-surface-tint hover:text-ink"
                >
                  <ArrowUpDown className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  <span>Swap</span>
                </button>
              </div>

              <LocationInput
                label="Destination"
                markerLetter="B"
                markerColor="primary"
                value={destination}
                onSelect={handleSelectDestination}
                isPinActive={pinMode === "destination"}
                onActivatePin={() => setPinMode("destination")}
                placeholder="Pakundia, Chattogram, Sylhet"
              />

              <div className="grid grid-cols-2 gap-3 pt-1">
                <label className="block">
                  <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                    <Calendar className="h-3.5 w-3.5 text-ink-subtle" strokeWidth={1.5} aria-hidden="true" />
                    <span>Pickup date</span>
                  </span>
                  <input
                    type="date"
                    value={pickupDate}
                    onChange={(e) => handlePickupDateChange(e.target.value)}
                    required
                    className="h-11 w-full rounded-lg border border-border-warm bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 hover:border-border-strong focus:border-primary focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                    <Calendar className="h-3.5 w-3.5 text-ink-subtle" strokeWidth={1.5} aria-hidden="true" />
                    <span>Return date</span>
                  </span>
                  <input
                    type="date"
                    value={returnDate}
                    min={pickupDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    required
                    className="h-11 w-full rounded-lg border border-border-warm bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 hover:border-border-strong focus:border-primary focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                    <Clock className="h-3.5 w-3.5 text-ink-subtle" strokeWidth={1.5} aria-hidden="true" />
                    <span>Pickup time</span>
                  </span>
                  <input
                    type="time"
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                    required
                    className="h-11 w-full rounded-lg border border-border-warm bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 hover:border-border-strong focus:border-primary focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                    <CarFront className="h-3.5 w-3.5 text-ink-subtle" strokeWidth={1.5} aria-hidden="true" />
                    <span>Vehicle category</span>
                  </span>
                  <select
                    value={carCategory}
                    onChange={(e) => setCarCategory(e.target.value)}
                    className="h-11 w-full cursor-pointer rounded-lg border border-border-warm bg-surface px-3 text-sm font-medium text-ink transition-colors duration-150 hover:border-border-strong focus:border-primary focus:outline-none"
                  >
                    {VEHICLE_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {/* Live Distance Well (tinted surface, no nested border) + Primary Orange CTA */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-warm px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface text-primary-text">
                    {routing ? (
                      <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} aria-hidden="true" />
                    ) : (
                      <Navigation className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    )}
                  </span>
                  <div>
                    <p className="text-xs text-ink-subtle">Estimated road distance</p>
                    <p className="text-sm font-semibold tabular-nums text-ink">
                      {distanceKm} km{" "}
                      <span className="font-normal text-ink-muted">
                        ({durationLabel})
                      </span>
                    </p>
                  </div>
                </div>
                <span className="rounded-md bg-secondary-soft px-2.5 py-1 text-xs font-medium text-secondary">
                  Chauffeur included
                </span>
              </div>

              <p className="flex items-center gap-2 text-xs text-ink-muted">
                <Info className="h-4 w-4 shrink-0 text-ink-subtle" strokeWidth={1.5} aria-hidden="true" />
                <span>
                  Daily body rent plus per-km fare. Highway and bridge tolls excluded.
                </span>
              </p>

              <button
                type="submit"
                className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-ink transition-colors duration-150 hover:bg-primary-hover active:scale-[0.985]"
              >
                <Search className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>
                  {selectedCar
                    ? `Continue with ${selectedCar.name}`
                    : "Search available vehicles"}
                </span>
              </button>
            </div>
          </form>

          {/* Interactive Bangladesh Map */}
          <div className="relative z-0 isolate flex flex-col gap-3 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                role="group"
                aria-label="Map pin selector"
                className="inline-flex rounded-lg bg-surface-warm p-1"
              >
                <button
                  type="button"
                  onClick={() => setPinMode("departure")}
                  className={cn(
                    "h-8 cursor-pointer rounded-md px-3 text-xs font-medium transition-colors duration-150",
                    pinMode === "departure"
                      ? "bg-surface text-ink"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  Pin pickup (A)
                </button>
                <button
                  type="button"
                  onClick={() => setPinMode("destination")}
                  className={cn(
                    "h-8 cursor-pointer rounded-md px-3 text-xs font-medium transition-colors duration-150",
                    pinMode === "destination"
                      ? "bg-primary text-primary-ink"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  Pin destination (B)
                </button>
              </div>

              <button
                type="button"
                onClick={() => setFullscreen(true)}
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border-warm bg-surface px-3.5 text-xs font-medium text-ink transition-colors duration-150 hover:border-border-strong hover:bg-surface-warm"
              >
                <Maximize2 className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                <span>Full screen map</span>
              </button>
            </div>

            <div className="h-[360px] w-full overflow-hidden rounded-xl border border-border-warm bg-surface-warm lg:h-[472px]">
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
      </div>

      {/* Full-Screen Interactive Map Picker Overlay (portaled to body so it covers 100% viewport above navbar & transforms) */}
      {fullscreen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Full screen route map selector"
            data-lenis-prevent
            className="fixed inset-0 z-[9999] flex flex-col bg-surface"
          >
            <div className="relative z-[1100] border-b border-border-warm bg-surface px-4 py-3.5 sm:px-6">
              <div className="mx-auto flex max-w-7xl flex-col gap-3 lg:flex-row lg:items-end lg:gap-4">
                <div className="grid flex-1 gap-3 sm:grid-cols-2">
                  <LocationInput
                    label="Pickup (A)"
                    markerLetter="A"
                    markerColor="secondary"
                    value={departure}
                    onSelect={handleSelectDeparture}
                    isPinActive={pinMode === "departure"}
                    onActivatePin={() => setPinMode("departure")}
                    placeholder="Search or click map"
                  />
                  <LocationInput
                    label="Destination (B)"
                    markerLetter="B"
                    markerColor="primary"
                    value={destination}
                    onSelect={handleSelectDestination}
                    isPinActive={pinMode === "destination"}
                    onActivatePin={() => setPinMode("destination")}
                    placeholder="Search or click map"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <span className="inline-flex h-10 items-center gap-2 rounded-lg bg-surface-warm px-3 text-xs font-medium tabular-nums text-ink">
                    {routing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-primary-text" strokeWidth={1.5} />
                    ) : (
                      <Navigation className="h-3.5 w-3.5 text-primary-text" strokeWidth={1.5} />
                    )}
                    <span>
                      {distanceKm} km ({durationLabel})
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={() => setFullscreen(false)}
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 text-xs font-medium text-ink transition-colors duration-150 hover:bg-surface-warm"
                  >
                    <Check className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    <span>Done</span>
                  </button>

                  <button
                    type="button"
                    onClick={navigateToCars}
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-ink transition-colors duration-150 hover:bg-primary-hover"
                  >
                    <Search className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>See vehicles</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFullscreen(false)}
                    aria-label="Close full screen map"
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg bg-surface-warm text-ink transition-colors duration-150 hover:bg-surface-tint"
                  >
                    <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            <div className="relative z-0 isolate flex-1 bg-canvas p-2 sm:p-3">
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
          </div>,
          document.body
        )}
    </>
  );
}
