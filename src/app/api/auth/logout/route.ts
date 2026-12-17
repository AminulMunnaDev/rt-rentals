import { NextResponse } from "next/server";
import { clearSessionCookie, getCurrentUser } from "@/server/auth/session";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}

export async function POST() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
