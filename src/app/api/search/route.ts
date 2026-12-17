import { NextResponse } from "next/server";
import { searchAvailableCars } from "@/server/services/availability";
import type { RentalMode } from "@/lib/demo-catalog";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const route = searchParams.get("route") ?? undefined;
    const date = searchParams.get("date") ?? undefined;
    const time = searchParams.get("time") ?? undefined;
    const mode: RentalMode =
      searchParams.get("mode") === "self_drive" ? "self_drive" : "with_driver";

    const result = await searchAvailableCars({
      routeSlugOrId: route,
      date,
      time,
      mode,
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
