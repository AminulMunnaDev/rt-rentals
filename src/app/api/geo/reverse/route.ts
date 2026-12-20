import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json(
      { error: "Valid lat and lng required" },
      { status: 400 }
    );
  }

  const fallbackName = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;

  try {
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.searchParams.set("lat", String(lat));
    url.searchParams.set("lon", String(lng));
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("zoom", "14");

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": "RT-Rentals-BD/1.0 (contact@rt-rentals.local)",
        "Accept-Language": "en,bn",
      },
      signal: AbortSignal.timeout(4500),
    });

    if (!res.ok) {
      return NextResponse.json({ name: fallbackName, lat, lng });
    }

    const data = (await res.json()) as {
      display_name?: string;
      name?: string;
      address?: Record<string, string>;
    };

    const addr = data.address ?? {};
    const primary =
      data.name ||
      addr.suburb ||
      addr.town ||
      addr.village ||
      addr.city_district ||
      addr.city;
    const secondary = addr.county || addr.state_district || addr.city;
    const niceLabel = [primary, secondary]
      .filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i)
      .join(", ");

    const name =
      niceLabel ||
      (data.display_name
        ? data.display_name
            .split(",")
            .slice(0, 3)
            .map((s) => s.trim())
            .join(", ")
        : fallbackName);

    return NextResponse.json({ name, lat, lng });
  } catch {
    return NextResponse.json({ name: fallbackName, lat, lng });
  }
}
