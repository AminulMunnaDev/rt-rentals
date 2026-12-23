import { NextResponse } from "next/server";
import { BANGLADESH_PLACES, type GeoPoint } from "@/lib/bangladesh-places";
import { CACHE_KEYS, cacheGetOrSet } from "@/server/lib/redis";

const GEO_SEARCH_TTL_SECONDS = 60 * 60 * 24; // 24 hours

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();

  if (q.length < 2) {
    return NextResponse.json({
      places: BANGLADESH_PLACES.slice(0, 8),
    });
  }

  const lower = q.toLowerCase();
  const localMatches = BANGLADESH_PLACES.filter(
    (p) =>
      p.name.toLowerCase().includes(lower) ||
      (p.nameBn && p.nameBn.includes(q))
  ).slice(0, 5);

  const { value, cacheStatus } = await cacheGetOrSet<{
    places: GeoPoint[];
    usedRemote: boolean;
  }>(
    CACHE_KEYS.geoSearch(q),
    GEO_SEARCH_TTL_SECONDS,
    async () => {
      try {
        const url = new URL("https://nominatim.openstreetmap.org/search");
        url.searchParams.set("q", q);
        url.searchParams.set("format", "jsonv2");
        url.searchParams.set("countrycodes", "bd");
        url.searchParams.set("viewbox", "87.95,26.75,92.75,20.55");
        url.searchParams.set("bounded", "1");
        url.searchParams.set("limit", "6");
        url.searchParams.set("addressdetails", "1");

        const res = await fetch(url.toString(), {
          headers: {
            "User-Agent": "RT-Rentals-BD/1.0 (contact@rt-rentals.local)",
            "Accept-Language": "en,bn",
          },
          signal: AbortSignal.timeout(4500),
        });

        if (!res.ok) {
          return { places: localMatches, usedRemote: false };
        }

        const raw = (await res.json()) as {
          display_name: string;
          lat: string;
          lon: string;
        }[];

        const remotePlaces: GeoPoint[] = raw.map((item) => {
          const parts = item.display_name
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
          const shortName = parts.slice(0, 3).join(", ");
          return {
            name: shortName || item.display_name,
            lat: Number(item.lat),
            lng: Number(item.lon),
          };
        });

        const seen = new Set(localMatches.map((p) => p.name.toLowerCase()));
        const combined = [
          ...localMatches,
          ...remotePlaces.filter((p) => !seen.has(p.name.toLowerCase())),
        ].slice(0, 8);

        return { places: combined, usedRemote: true };
      } catch {
        return { places: localMatches, usedRemote: false };
      }
    },
    (result) => result.usedRemote && result.places.length > 0
  );

  return NextResponse.json(
    { places: value.places },
    { headers: { "X-Cache": cacheStatus } }
  );
}
