import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { drivers } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { normalizeBdPhone, requireRole } from "@/server/auth/session";

const createDriverSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, "Valid BD mobile number required"),
  licenceNo: z.string().trim().min(4).max(40),
});

const patchDriverSchema = z.object({
  id: z.string().uuid(),
  active: z.boolean(),
});

export async function GET() {
  const user = await requireRole(["staff", "admin"]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = getDb();
  const rows = await db.select().from(drivers).orderBy(desc(drivers.createdAt));
  return NextResponse.json({ drivers: rows });
}

export async function POST(request: Request) {
  const user = await requireRole(["staff", "admin"]);
  if (!user) {
    return NextResponse.json({ error: "Staff or Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createDriverSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid driver input" },
        { status: 400 }
      );
    }

    const db = getDb();
    const [created] = await db
      .insert(drivers)
      .values({
        name: parsed.data.name,
        phone: normalizeBdPhone(parsed.data.phone),
        licenceNo: parsed.data.licenceNo.toUpperCase(),
        active: true,
      })
      .returning();

    return NextResponse.json({ driver: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/drivers failed:", err);
    return NextResponse.json(
      { error: "Driver phone or licence number already exists." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const user = await requireRole(["staff", "admin"]);
  if (!user) {
    return NextResponse.json({ error: "Staff or Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = patchDriverSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid driver update" }, { status: 400 });
  }

  const db = getDb();
  const [updated] = await db
    .update(drivers)
    .set({ active: parsed.data.active, updatedAt: new Date() })
    .where(eq(drivers.id, parsed.data.id))
    .returning();

  return NextResponse.json({ driver: updated });
}

export async function DELETE(request: Request) {
  const user = await requireRole(["admin"]);
  if (!user) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing driver id" }, { status: 400 });
  }

  const db = getDb();
  await db.delete(drivers).where(eq(drivers.id, id));
  return NextResponse.json({ ok: true });
}
