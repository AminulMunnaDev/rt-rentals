import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { users } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import {
  createSessionToken,
  hashOtp,
  normalizeBdPhone,
  parseSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  verifyOtpHash,
} from "./crypto";

export {
  createSessionToken,
  hashOtp,
  normalizeBdPhone,
  parseSessionToken,
  SESSION_COOKIE_NAME,
  verifyOtpHash,
};

export type UserRole = "customer" | "staff" | "admin";

export interface SessionUser {
  id: string;
  phone: string;
  name: string;
  role: UserRole;
}

export async function setSessionCookie(userId: string): Promise<void> {
  const token = createSessionToken(userId);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = parseSessionToken(token);
  if (!payload) return null;

  try {
    const db = getDb();
    const [user] = await db
      .select({
        id: users.id,
        phone: users.phone,
        name: users.name,
        role: users.role,
      })
      .from(users)
      .where(eq(users.id, payload.uid))
      .limit(1);

    return user ?? null;
  } catch {
    return null;
  }
}

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<SessionUser | null> {
  const user = await getCurrentUser();
  if (!user || !allowedRoles.includes(user.role)) {
    return null;
  }
  return user;
}
