import { NextResponse } from "next/server";
import {
  estimateDurationMinutes,
  estimateRoadDistanceKm,
} from "@/lib/bangladesh-places";
import { CACHE_KEYS, cacheGetOrSet } from "@/server/lib/redis";

const GEO_ROUTE_TTL_SECONDS = 60 * 60 * 12; // 12 hours

interface RoutePayload {
  distanceKm: number;
  durationMinutes: number;
  coordinates: [number, number][];
  source: "osrm" | "estimate";
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const fromLat = Number(searchParams.get("fromLat"));
  const fromLng = Number(searchParams.get("fromLng"));
  const toLat = Number(searchParams.get("toLat"));
  const toLng = Number(searchParams.get("toLng"));

  if (
    !Number.isFinite(fromLat) ||
    !Number.isFinite(fromLng) ||
    !Number.isFinite(toLat) ||
    !Number.isFinite(toLng)
  ) {
    return NextResponse.json(
      { error: "Valid from/to coordinates required" },
      { status: 400 }
    );
  }

  const fallbackKm = estimateRoadDistanceKm(fromLat, fromLng, toLat, toLng);
  const fallbackMins = estimateDurationMinutes(fallbackKm);
  const fallbackCoords: [number, number][] = [
    [fromLat, fromLng],
    [toLat, toLng],
  ];

  const { value, cacheStatus } = await cacheGetOrSet<RoutePayload>(
    CACHE_KEYS.geoRoute(fromLat, fromLng, toLat, toLng),
    GEO_ROUTE_TTL_SECONDS,
    async () => {
      try {
        const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
        const res = await fetch(osrmUrl, {
          signal: AbortSignal.timeout(4500),
          headers: { "User-Agent": "RT-Rentals-BD/1.0" },
        });

        if (!res.ok) {
          return {
            distanceKm: fallbackKm,
            durationMinutes: fallbackMins,
            coordinates: fallbackCoords,
            source: "estimate",
          };
        }

        const data = (await res.json()) as {
          routes?: {
            distance: number;
            duration: number;
            geometry?: { coordinates?: [number, number][] };
          }[];
        };

        const best = data.routes?.[0];
        if (!best) {
          return {
            distanceKm: fallbackKm,
            durationMinutes: fallbackMins,
            coordinates: fallbackCoords,
            source: "estimate",
          };
        }

        const distanceKm = Math.max(1, Math.round(best.distance / 1000));
        const durationMinutes = Math.max(30, Math.round(best.duration / 60));
        // OSRM returns [lng, lat] -> convert to Leaflet [lat, lng]
        const coordinates: [number, number][] =
          best.geometry?.coordinates?.map(([lng, lat]) => [lat, lng]) ??
          fallbackCoords;

        return {
          distanceKm,
          durationMinutes,
          coordinates,
          source: "osrm",
        };
      } catch {
        return {
          distanceKm: fallbackKm,
          durationMinutes: fallbackMins,
          coordinates: fallbackCoords,
          source: "estimate",
        };
      }
    },
    (result) => result.source === "osrm"
  );

  return NextResponse.json(value, {
    headers: { "X-Cache": cacheStatus },
  });
}
