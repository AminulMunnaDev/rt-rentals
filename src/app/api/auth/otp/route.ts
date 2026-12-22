import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { and, count, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { otps } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { CACHE_KEYS, checkRateLimit } from "@/server/lib/redis";
import { hashOtp, normalizeBdPhone } from "@/server/auth/session";
import { sendOtpSms } from "@/server/services/sms";

const requestOtpSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, "Enter a valid Bangladesh phone number (01XXXXXXXXX)"),
});

const MAX_OTPS_PER_15_MIN = 5;
const MAX_IP_OTPS_PER_15_MIN = 15;
const RATE_WINDOW_SECONDS = 15 * 60;
const OTP_TTL_MINUTES = 5;

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip")?.trim() || "local";
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = requestOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid phone number" },
        { status: 400 }
      );
    }

    const phone = normalizeBdPhone(parsed.data.phone);
    const clientIp = getClientIp(request);

    // Fast Redis rate limit (phone + IP) before touching PostgreSQL
    const [phoneLimit, ipLimit] = await Promise.all([
      checkRateLimit(
        CACHE_KEYS.otpPhoneRate(phone),
        MAX_OTPS_PER_15_MIN,
        RATE_WINDOW_SECONDS
      ),
      checkRateLimit(
        CACHE_KEYS.otpIpRate(clientIp),
        MAX_IP_OTPS_PER_15_MIN,
        RATE_WINDOW_SECONDS
      ),
    ]);

    if (!phoneLimit.allowed || !ipLimit.allowed) {
      const retryAfter = Math.max(
        phoneLimit.retryAfterSeconds,
        ipLimit.retryAfterSeconds
      );
      return NextResponse.json(
        { error: "Too many OTP requests. Please wait 15 minutes and try again." },
        {
          status: 429,
          headers: { "Retry-After": String(retryAfter) },
        }
      );
    }

    const db = getDb();

    // Fallback PostgreSQL check when Redis is bypassed/offline
    if (phoneLimit.enforcedBy !== "redis") {
      const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
      const [recent] = await db
        .select({ total: count() })
        .from(otps)
        .where(and(eq(otps.phone, phone), gte(otps.createdAt, fifteenMinutesAgo)));

      if ((recent?.total ?? 0) >= MAX_OTPS_PER_15_MIN) {
        return NextResponse.json(
          { error: "Too many OTP requests. Please wait 15 minutes and try again." },
          { status: 429 }
        );
      }
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const codeHash = hashOtp(phone, code);
    const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

    await db.insert(otps).values({
      phone,
      codeHash,
      expiresAt,
      attempts: 0,
    });

    const smsConfigured = Boolean(
      process.env.SMS_API_KEY?.trim() && process.env.SMS_API_URL?.trim()
    );
    await sendOtpSms(phone, code, OTP_TTL_MINUTES);

    return NextResponse.json({
      ok: true,
      phone,
      expiresInSeconds: OTP_TTL_MINUTES * 60,
      ...(smsConfigured ? {} : { devOtp: code }),
    });
  } catch (err) {
    console.error("POST /api/auth/otp failed:", err);
    return NextResponse.json(
      { error: "Could not send OTP right now. Check database connection." },
      { status: 500 }
    );
  }
}
