import { NextResponse } from "next/server";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";
import { otps, users } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import {
  normalizeBdPhone,
  setSessionCookie,
  verifyOtpHash,
} from "@/server/auth/session";

const verifyOtpSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, "Invalid phone number"),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit OTP code"),
  name: z.string().trim().max(80).optional(),
});

const MAX_ATTEMPTS = 5;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = verifyOtpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid verification input" },
        { status: 400 }
      );
    }

    const phone = normalizeBdPhone(parsed.data.phone);
    const db = getDb();
    const now = new Date();

    const [latestOtp] = await db
      .select()
      .from(otps)
      .where(
        and(
          eq(otps.phone, phone),
          isNull(otps.consumedAt),
          gt(otps.expiresAt, now)
        )
      )
      .orderBy(desc(otps.createdAt))
      .limit(1);

    if (!latestOtp) {
      return NextResponse.json(
        { error: "OTP expired or not found. Please request a new code." },
        { status: 400 }
      );
    }

    if (latestOtp.attempts >= MAX_ATTEMPTS) {
      return NextResponse.json(
        { error: "Too many wrong attempts. Please request a new OTP." },
        { status: 429 }
      );
    }

    const isValid = verifyOtpHash(phone, parsed.data.code, latestOtp.codeHash);
    if (!isValid) {
      await db
        .update(otps)
        .set({ attempts: latestOtp.attempts + 1 })
        .where(eq(otps.id, latestOtp.id));

      return NextResponse.json(
        { error: "Incorrect OTP code. Please try again." },
        { status: 401 }
      );
    }

    await db
      .update(otps)
      .set({ consumedAt: now })
      .where(eq(otps.id, latestOtp.id));

    let [user] = await db
      .select()
      .from(users)
      .where(eq(users.phone, phone))
      .limit(1);

    if (!user) {
      const [created] = await db
        .insert(users)
        .values({
          phone,
          name: parsed.data.name?.trim() || "Customer",
          role: "customer",
        })
        .returning();
      user = created;
    } else if (parsed.data.name?.trim() && !user.name) {
      const [updated] = await db
        .update(users)
        .set({ name: parsed.data.name.trim(), updatedAt: now })
        .where(eq(users.id, user.id))
        .returning();
      user = updated;
    }

    await setSessionCookie(user.id);

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("POST /api/auth/verify failed:", err);
    return NextResponse.json(
      { error: "Could not verify OTP right now." },
      { status: 500 }
    );
  }
}
