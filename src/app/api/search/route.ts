import { NextResponse } from "next/server";
import { searchAvailableCars } from "@/server/services/availability";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const distanceKm = Number(searchParams.get("km")) || 80;
    const durationMinutes = Number(searchParams.get("mins")) || undefined;
    const date = searchParams.get("date") ?? undefined;
    const time = searchParams.get("time") ?? undefined;

    const result = await searchAvailableCars({
      distanceKm,
      durationMinutes,
      date,
      time,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("GET /api/search failed:", err);
    return NextResponse.json(
      { error: "Failed to search available cars." },
      { status: 500 }
    );
  }
}
