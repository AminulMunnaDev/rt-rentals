import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/server/lib/db";

export async function GET() {
  const db = await checkDatabaseHealth();
  return NextResponse.json(
    {
      status: db.connected || !db.configured ? "ok" : "degraded",
      database: db.connected
        ? "connected"
        : db.configured
        ? "unreachable"
        : "not_configured",
      timeZone: "Asia/Dhaka",
      timestamp: new Date().toISOString(),
    },
    { status: db.configured && !db.connected ? 503 : 200 }
  );
}
