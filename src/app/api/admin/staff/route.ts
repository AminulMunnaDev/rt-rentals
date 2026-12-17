import { NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { users } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { normalizeBdPhone, requireRole } from "@/server/auth/session";

const upsertStaffSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, "Valid BD mobile number required"),
  name: z.string().trim().min(2).max(80),
  role: z.enum(["staff", "admin"]),
});

const patchStaffSchema = z.object({
  id: z.string().uuid(),
  role: z.enum(["customer", "staff", "admin"]),
});

export async function GET() {
  const admin = await requireRole(["admin"]);
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const db = getDb();
  const rows = await db
    .select({
      id: users.id,
      phone: users.phone,
      name: users.name,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(inArray(users.role, ["staff", "admin"]))
    .orderBy(desc(users.createdAt));

  return NextResponse.json({ staff: rows });
}

export async function POST(request: Request) {
  const admin = await requireRole(["admin"]);
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = upsertStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid staff input" },
      { status: 400 }
    );
  }

  const phone = normalizeBdPhone(parsed.data.phone);
  const db = getDb();

  const [saved] = await db
    .insert(users)
    .values({
      phone,
      name: parsed.data.name,
      role: parsed.data.role,
    })
    .onConflictDoUpdate({
      target: users.phone,
      set: {
        name: parsed.data.name,
        role: parsed.data.role,
        updatedAt: new Date(),
      },
    })
    .returning({
      id: users.id,
      phone: users.phone,
      name: users.name,
      role: users.role,
      createdAt: users.createdAt,
    });

  return NextResponse.json({ member: saved }, { status: 201 });
}

export async function PATCH(request: Request) {
  const admin = await requireRole(["admin"]);
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = patchStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid role update" }, { status: 400 });
  }

  if (parsed.data.id === admin.id && parsed.data.role !== "admin") {
    return NextResponse.json(
      { error: "You cannot remove your own Admin role." },
      { status: 400 }
    );
  }

  const db = getDb();
  const [updated] = await db
    .update(users)
    .set({ role: parsed.data.role, updatedAt: new Date() })
    .where(eq(users.id, parsed.data.id))
    .returning({
      id: users.id,
      phone: users.phone,
      name: users.name,
      role: users.role,
    });

  return NextResponse.json({ member: updated });
}
