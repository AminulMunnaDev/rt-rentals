import { NextResponse } from "next/server";
import { BANGLADESH_PLACES } from "@/lib/bangladesh-places";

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

  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", q);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("countrycodes", "bd");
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
      return NextResponse.json({ places: localMatches });
    }

    const raw = (await res.json()) as {
      display_name: string;
      lat: string;
      lon: string;
    }[];

    const remotePlaces = raw.map((item) => {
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

    return NextResponse.json({ places: combined });
  } catch {
    return NextResponse.json({ places: localMatches });
  }
}
