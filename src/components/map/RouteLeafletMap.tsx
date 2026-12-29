"use client";

import * as React from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, Maximize2, Minimize2, Minus, Plus } from "lucide-react";
import type { GeoPoint } from "@/lib/bangladesh-places";

interface RouteLeafletMapProps {
  departure: GeoPoint;
  destination: GeoPoint;
  routeCoordinates: [number, number][];
  pinMode: "departure" | "destination";
  fitVersion?: number;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onMapPick: (mode: "departure" | "destination", lat: number, lng: number) => void;
}

// Hard geographic lock to Bangladesh (Tetulia to Teknaf, Satkhira to Bandarban)
const BD_MIN_LAT = 20.55;
const BD_MAX_LAT = 26.75;
const BD_MIN_LNG = 87.95;
const BD_MAX_LNG = 92.75;
const BD_BOUNDS = L.latLngBounds([BD_MIN_LAT, BD_MIN_LNG], [BD_MAX_LAT, BD_MAX_LNG]);

function clampToBangladesh(lat: number, lng: number): [number, number] {
  return [
    Math.min(BD_MAX_LAT, Math.max(BD_MIN_LAT, lat)),
    Math.min(BD_MAX_LNG, Math.max(BD_MIN_LNG, lng)),
  ];
}

function createPinIcon(label: "A" | "B", bg: string) {
  return L.divIcon({
    className: "",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `<div style="width:34px;height:34px;border-radius:9999px;background:${bg};color:#fff;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;border:3px solid #ffffff;box-shadow:0 6px 16px rgba(24,26,32,0.3);font-family:system-ui,sans-serif;cursor:grab;">${label}</div>`,
  });
}

export function RouteLeafletMap({
  departure,
  destination,
  routeCoordinates,
  pinMode,
  fitVersion = 0,
  isFullscreen = false,
  onToggleFullscreen,
  onMapPick,
}: RouteLeafletMapProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<L.Map | null>(null);
  const fromMarkerRef = React.useRef<L.Marker | null>(null);
  const toMarkerRef = React.useRef<L.Marker | null>(null);
  const polylineRef = React.useRef<L.Polyline | null>(null);
  const lastFitVersionRef = React.useRef<number>(-1);

  const pinModeRef = React.useRef(pinMode);
  const onMapPickRef = React.useRef(onMapPick);

  React.useEffect(() => {
    pinModeRef.current = pinMode;
  }, [pinMode]);

  React.useEffect(() => {
    onMapPickRef.current = onMapPick;
  }, [onMapPick]);

  // Initialize Leaflet map once with scroll-wheel zoom enabled
  React.useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [23.85, 90.45],
      zoom: 9,
      minZoom: 7,
      maxZoom: 18,
      maxBounds: BD_BOUNDS,
      maxBoundsViscosity: 1.0,
      zoomControl: false,
      scrollWheelZoom: true,
      wheelDebounceTime: 60,
      wheelPxPerZoomLevel: 90,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      minZoom: 7,
      maxZoom: 18,
      bounds: BD_BOUNDS,
      noWrap: true,
    }).addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      const [lat, lng] = clampToBangladesh(e.latlng.lat, e.latlng.lng);
      onMapPickRef.current(pinModeRef.current, lat, lng);
    });

    const fromMarker = L.marker([departure.lat, departure.lng], {
      draggable: true,
      icon: createPinIcon("A", "#146C5E"),
    }).addTo(map);

    fromMarker.on("dragend", () => {
      const pos = fromMarker.getLatLng();
      const [lat, lng] = clampToBangladesh(pos.lat, pos.lng);
      fromMarker.setLatLng([lat, lng]);
      onMapPickRef.current("departure", lat, lng);
    });

    const toMarker = L.marker([destination.lat, destination.lng], {
      draggable: true,
      icon: createPinIcon("B", "#D94E1F"),
    }).addTo(map);

    toMarker.on("dragend", () => {
      const pos = toMarker.getLatLng();
      const [lat, lng] = clampToBangladesh(pos.lat, pos.lng);
      toMarker.setLatLng([lat, lng]);
      onMapPickRef.current("destination", lat, lng);
    });

    const polyline = L.polyline(
      [
        [departure.lat, departure.lng],
        [destination.lat, destination.lng],
      ],
      {
        color: "#D94E1F",
        weight: 4.5,
        opacity: 0.92,
        lineJoin: "round",
      }
    ).addTo(map);

    mapRef.current = map;
    fromMarkerRef.current = fromMarker;
    toMarkerRef.current = toMarker;
    polylineRef.current = polyline;

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      fromMarkerRef.current = null;
      toMarkerRef.current = null;
      polylineRef.current = null;
      lastFitVersionRef.current = -1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fitRouteBounds = React.useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const coords: [number, number][] =
      routeCoordinates.length >= 2
        ? routeCoordinates
        : [
            [departure.lat, departure.lng],
            [destination.lat, destination.lng],
          ];
    const bounds = L.latLngBounds(coords);
    if (bounds.isValid()) {
      map.fitBounds(bounds, {
        padding: isFullscreen ? [72, 72] : [48, 48],
        maxZoom: 14,
      });
    }
  }, [departure.lat, departure.lng, destination.lat, destination.lng, routeCoordinates, isFullscreen]);

  // Sync markers and polyline cleanly; only refit bounds when fitVersion increments (or on initial load)
  React.useEffect(() => {
    const map = mapRef.current;
    const fromMarker = fromMarkerRef.current;
    const toMarker = toMarkerRef.current;
    const polyline = polylineRef.current;
    if (!map || !fromMarker || !toMarker || !polyline) return;

    fromMarker.setLatLng([departure.lat, departure.lng]);
    fromMarker.bindTooltip(`A: ${departure.name}`, {
      direction: "top",
      offset: [0, -16],
    });

    toMarker.setLatLng([destination.lat, destination.lng]);
    toMarker.bindTooltip(`B: ${destination.name}`, {
      direction: "top",
      offset: [0, -16],
    });

    const coords: [number, number][] =
      routeCoordinates.length >= 2
        ? routeCoordinates
        : [
            [departure.lat, departure.lng],
            [destination.lat, destination.lng],
          ];

    polyline.setLatLngs(coords);

    if (lastFitVersionRef.current !== fitVersion) {
      lastFitVersionRef.current = fitVersion;
      const bounds = L.latLngBounds(coords);
      if (bounds.isValid()) {
        map.fitBounds(bounds, {
          padding: isFullscreen ? [72, 72] : [48, 48],
          maxZoom: 14,
        });
      }
    }
  }, [departure, destination, routeCoordinates, fitVersion, isFullscreen]);

  // Ensure crisp tile layout when toggling fullscreen
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 80);
    return () => window.clearTimeout(timer);
  }, [isFullscreen]);

  return (
    <div
      data-lenis-prevent
      className="relative h-full w-full overflow-hidden rounded-2xl bg-surface-warm"
    >
      <div
        ref={containerRef}
        className="h-full w-full [&_.leaflet-control-attribution]:text-[10px]"
      />

      {/* Custom Map Controls: Fullscreen, Zoom +/-, Fit Route */}
      <div className="pointer-events-auto absolute right-3 top-3 z-[450] flex flex-col gap-2">
        {onToggleFullscreen && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFullscreen();
            }}
            title={isFullscreen ? "Exit full screen" : "Open full screen map"}
            aria-label={isFullscreen ? "Exit full screen" : "Open full screen map"}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-warm bg-surface/95 text-ink shadow-md backdrop-blur-sm transition-colors hover:bg-surface hover:text-primary cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        )}

        <div className="flex flex-col overflow-hidden rounded-xl border border-border-warm bg-surface/95 shadow-md backdrop-blur-sm">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              mapRef.current?.zoomIn();
            }}
            title="Zoom in"
            aria-label="Zoom in"
            className="flex h-10 w-10 items-center justify-center border-b border-border-warm text-ink transition-colors hover:bg-surface-warm hover:text-primary cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              mapRef.current?.zoomOut();
            }}
            title="Zoom out"
            aria-label="Zoom out"
            className="flex h-10 w-10 items-center justify-center text-ink transition-colors hover:bg-surface-warm hover:text-primary cursor-pointer"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            fitRouteBounds();
          }}
          title="Fit full route"
          aria-label="Fit full route"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-warm bg-surface/95 text-ink shadow-md backdrop-blur-sm transition-colors hover:bg-surface hover:text-secondary cursor-pointer"
        >
          <LocateFixed className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Subtle Scroll & Pin Tip */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[450] hidden rounded-full border border-border-warm bg-surface/95 px-3 py-1 text-[11px] font-medium text-ink-muted shadow-xs backdrop-blur-sm sm:block">
        Scroll to zoom, click map to place{" "}
        <span className={pinMode === "departure" ? "font-semibold text-secondary" : "font-semibold text-primary"}>
          {pinMode === "departure" ? "Pin A" : "Pin B"}
        </span>
        , drag pins to adjust
      </div>
    </div>
  );
}
