import { NextResponse } from "next/server";
import { requireRole } from "@/server/auth/session";
import { getLiveAdminAnalytics } from "@/server/services/analytics-db";

export async function GET() {
  const staff = await requireRole(["staff", "admin"]);
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const analytics = await getLiveAdminAnalytics();
  return NextResponse.json({ analytics });
}
