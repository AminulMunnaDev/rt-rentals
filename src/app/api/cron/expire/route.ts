import { NextResponse } from "next/server";
import { expireOverdueBookings } from "@/server/services/availability";

export async function POST(request: Request) {
  const configuredSecret = process.env.CRON_SECRET?.trim();
  const provided =
    request.headers.get("x-cron-secret") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (configuredSecret && provided !== configuredSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const expiredCount = await expireOverdueBookings();
  return NextResponse.json({
    ok: true,
    expiredCount,
    timestamp: new Date().toISOString(),
  });
}
