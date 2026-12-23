import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/server/lib/db";
import { checkRedisHealth } from "@/server/lib/redis";
import { isStripeConfigured } from "@/server/lib/stripe";

export async function GET() {
  const [db, redis] = await Promise.all([
    checkDatabaseHealth(),
    checkRedisHealth(),
  ]);

  return NextResponse.json(
    {
      status: db.connected || !db.configured ? "ok" : "degraded",
      database: db.connected
        ? "connected"
        : db.configured
        ? "unreachable"
        : "not_configured",
      redis: redis.connected
        ? "connected"
        : redis.configured
        ? "unreachable"
        : "not_configured",
      ...(typeof redis.latencyMs === "number"
        ? { redisLatencyMs: redis.latencyMs }
        : {}),
      stripe: isStripeConfigured() ? "configured" : "not_configured",
      timeZone: "Asia/Dhaka",
      timestamp: new Date().toISOString(),
    },
    { status: db.configured && !db.connected ? 503 : 200 }
  );
}
