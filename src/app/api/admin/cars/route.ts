import { NextResponse } from "next/server";
import { and, desc, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { cars, drivers } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { CACHE_KEYS, cacheDel } from "@/server/lib/redis";
import { normalizeBdPhone, requireRole } from "@/server/auth/session";

const createCarSchema = z
  .object({
    nameEn: z.string().trim().min(2).max(80),
    nameBn: z.string().trim().min(2).max(80),
    type: z.enum(["sedan", "crossover", "mpv", "suv"]),
    plate: z.string().trim().min(4).max(40),
    seats: z.coerce.number().int().min(2).max(16),
    luggage: z.coerce.number().int().min(1).max(10).default(3),
    perKmTaka: z.coerce.number().int().min(10).max(500).default(30),
    minFareTaka: z.coerce.number().int().min(500).max(50000).default(1200),
    bodyRentTaka: z.coerce.number().int().min(500).max(100000).default(2500),
    image: z.string().trim().min(1).default("/images/car-sedan.jpg"),
    driverMode: z.enum(["existing", "new"]).default("new"),
    driverId: z.string().uuid().optional().or(z.literal("")),
    driverName: z.string().trim().max(80).optional(),
    driverPhone: z.string().trim().max(20).optional(),
    driverLicenceNo: z.string().trim().max(50).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.driverMode === "existing") {
      if (!data.driverId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Please select an unassigned driver for this car.",
        });
      }
    } else {
      if (!data.driverName || data.driverName.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Driver name is required when adding a car.",
        });
      }
      if (
        !data.driverPhone ||
        !/^(\+?88)?01[3-9]\d{8}$/.test(data.driverPhone)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Enter a valid Bangladesh driver phone (01XXXXXXXXX).",
        });
      }
      if (!data.driverLicenceNo || data.driverLicenceNo.length < 4) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Driver driving licence number is required.",
        });
      }
    }
  });

const patchCarSchema = z.object({
  id: z.string().uuid(),
  active: z.boolean().optional(),
  perKmTaka: z.coerce.number().int().min(10).max(500).optional(),
  minFareTaka: z.coerce.number().int().min(500).max(50000).optional(),
  bodyRentTaka: z.coerce.number().int().min(500).max(100000).optional(),
  driverId: z.string().uuid().optional(),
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

    if (data.driverMode === "existing" && data.driverId) {
      const [existingOwner] = await db
        .select({ id: cars.id })
        .from(cars)
        .where(eq(cars.driverId, data.driverId))
        .limit(1);

      if (existingOwner) {
        return NextResponse.json(
          { error: "This driver is already assigned to another car. Every driver owns one car." },
          { status: 409 }
        );
      }
    }

    const created = await db.transaction(async (tx) => {
      let resolvedDriverId = data.driverId || "";

      if (data.driverMode === "new") {
        const [newDriver] = await tx
          .insert(drivers)
          .values({
            name: data.driverName!,
            phone: normalizeBdPhone(data.driverPhone!),
            licenceNo: data.driverLicenceNo!.toUpperCase(),
            active: true,
          })
          .returning();
        resolvedDriverId = newDriver.id;
      }

      const [newCar] = await tx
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
          modes: ["with_driver"],
          perKmPaisa: data.perKmTaka * 100,
          minFarePaisa: data.minFareTaka * 100,
          bodyRentPaisa: data.bodyRentTaka * 100,
          driverId: resolvedDriverId,
          accentBadge: null,
          active: true,
        })
        .returning();

      return newCar;
    });

    await cacheDel(CACHE_KEYS.PUBLIC_CATALOG, CACHE_KEYS.ADMIN_ANALYTICS);
    return NextResponse.json({ car: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/cars failed:", err);
    return NextResponse.json(
      {
        error:
          "Could not save car and driver (plate, driver phone, or licence may already exist).",
      },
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

  if (parsed.data.driverId) {
    const [otherCar] = await db
      .select({ id: cars.id })
      .from(cars)
      .where(
        and(eq(cars.driverId, parsed.data.driverId), ne(cars.id, parsed.data.id))
      )
      .limit(1);

    if (otherCar) {
      return NextResponse.json(
        { error: "That driver is already assigned to another car." },
        { status: 409 }
      );
    }
  }

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (typeof parsed.data.active === "boolean") {
    updates.active = parsed.data.active;
  }
  if (typeof parsed.data.perKmTaka === "number") {
    updates.perKmPaisa = parsed.data.perKmTaka * 100;
  }
  if (typeof parsed.data.minFareTaka === "number") {
    updates.minFarePaisa = parsed.data.minFareTaka * 100;
  }
  if (typeof parsed.data.bodyRentTaka === "number") {
    updates.bodyRentPaisa = parsed.data.bodyRentTaka * 100;
  }
  if (parsed.data.driverId) {
    updates.driverId = parsed.data.driverId;
  }

  const [updated] = await db
    .update(cars)
    .set(updates)
    .where(eq(cars.id, parsed.data.id))
    .returning();

  await cacheDel(CACHE_KEYS.PUBLIC_CATALOG, CACHE_KEYS.ADMIN_ANALYTICS);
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
  await cacheDel(CACHE_KEYS.PUBLIC_CATALOG, CACHE_KEYS.ADMIN_ANALYTICS);
  return NextResponse.json({ ok: true });
}
