import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { cars } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { requireRole } from "@/server/auth/session";

const createCarSchema = z.object({
  nameEn: z.string().trim().min(2).max(80),
  nameBn: z.string().trim().min(2).max(80),
  type: z.enum(["sedan", "crossover", "mpv", "suv"]),
  plate: z.string().trim().min(4).max(40),
  seats: z.coerce.number().int().min(2).max(16),
  luggage: z.coerce.number().int().min(1).max(10).default(3),
  modes: z.array(z.enum(["with_driver", "self_drive"])).min(1),
  image: z.string().trim().min(1).default("/images/car-sedan.jpg"),
});

const patchCarSchema = z.object({
  id: z.string().uuid(),
  active: z.boolean(),
});

const TYPE_LABELS = {
  sedan: { en: "Executive Sedan", bn: "এক্সিকিউটিভ সেডান" },
  crossover: { en: "Urban Crossover", bn: "আরবান ক্রসওভার" },
  mpv: { en: "7-Seater Family MPV", bn: "৭ সিটের ফ্যামিলি এমপিভি" },
  suv: { en: "Executive SUV", bn: "এক্সিকিউটিভ এসইউভি" },
} as const;

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) +
    "-" +
    Date.now().toString().slice(-4)
  );
}

export async function GET() {
  const user = await requireRole(["staff", "admin"]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = getDb();
  const rows = await db.select().from(cars).orderBy(desc(cars.createdAt));
  return NextResponse.json({ cars: rows });
}

export async function POST(request: Request) {
  const user = await requireRole(["admin"]);
  if (!user) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createCarSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid car input" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const db = getDb();
    const [created] = await db
      .insert(cars)
      .values({
        slug: slugify(data.nameEn),
        name: { en: data.nameEn, bn: data.nameBn },
        type: data.type,
        typeLabel: TYPE_LABELS[data.type],
        plate: data.plate.toUpperCase(),
        seats: data.seats,
        luggage: data.luggage,
        transmission: { en: "Automatic", bn: "অটোমেটিক" },
        fuelType: { en: "Octane / Hybrid", bn: "অকটেন / হাইব্রিড" },
        images: [data.image],
        modes: data.modes,
        accentBadge: null,
        active: true,
      })
      .returning();

    return NextResponse.json({ car: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/cars failed:", err);
    return NextResponse.json(
      { error: "Could not add car (plate number may already exist)." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const user = await requireRole(["admin"]);
  if (!user) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = patchCarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const db = getDb();
  const [updated] = await db
    .update(cars)
    .set({ active: parsed.data.active, updatedAt: new Date() })
    .where(eq(cars.id, parsed.data.id))
    .returning();

  return NextResponse.json({ car: updated });
}

export async function DELETE(request: Request) {
  const user = await requireRole(["admin"]);
  if (!user) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing car id" }, { status: 400 });
  }

  const db = getDb();
  await db.delete(cars).where(eq(cars.id, id));
  return NextResponse.json({ ok: true });
}
