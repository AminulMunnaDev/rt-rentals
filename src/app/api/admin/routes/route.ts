import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { routePrices, routes } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { requireRole } from "@/server/auth/session";

const createRouteSchema = z.object({
  nameEn: z.string().trim().min(3).max(120),
  nameBn: z.string().trim().min(3).max(120),
  subtitleEn: z.string().trim().max(180).default("Fixed-price trip package"),
  subtitleBn: z.string().trim().max(180).default("নির্দিষ্ট ভাড়ার ট্রিপ প্যাকেজ"),
  durationMinutes: z.coerce.number().int().min(30).max(2880),
  distanceKm: z.coerce.number().int().min(5).max(1500).default(50),
  popular: z.boolean().default(true),
  baseSedanTaka: z.coerce.number().int().min(500).max(500000).default(4500),
});

const upsertPriceSchema = z.object({
  routeId: z.string().uuid(),
  carType: z.enum(["sedan", "crossover", "mpv", "suv"]),
  mode: z.enum(["with_driver", "self_drive"]),
  priceTaka: z.coerce.number().int().min(100).max(500000),
});

const toggleRouteSchema = z.object({
  id: z.string().uuid(),
  active: z.boolean(),
});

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
  const [allRoutes, allPrices] = await Promise.all([
    db.select().from(routes).orderBy(desc(routes.createdAt)),
    db.select().from(routePrices),
  ]);
  return NextResponse.json({ routes: allRoutes, prices: allPrices });
}

export async function POST(request: Request) {
  const user = await requireRole(["admin"]);
  if (!user) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = createRouteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid route payload" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const db = getDb();
  const basePaisa = data.baseSedanTaka * 100;

  const created = await db.transaction(async (tx) => {
    const [route] = await tx
      .insert(routes)
      .values({
        slug: slugify(data.nameEn),
        name: { en: data.nameEn, bn: data.nameBn },
        subtitle: { en: data.subtitleEn, bn: data.subtitleBn },
        tag: { en: "Fixed Route", bn: "নির্দিষ্ট রুট" },
        durationMinutes: data.durationMinutes,
        distanceKm: data.distanceKm,
        popular: data.popular,
        active: true,
      })
      .returning();

    const multipliers = {
      sedan: 1,
      crossover: 1.25,
      mpv: 1.45,
      suv: 1.9,
    } as const;

    const rows = (["sedan", "crossover", "mpv", "suv"] as const).flatMap((carType) => {
      const driverPrice = Math.round((basePaisa * multipliers[carType]) / 10000) * 10000;
      const selfPrice = Math.round((driverPrice * 0.9) / 10000) * 10000;
      return [
        { routeId: route.id, carType, mode: "with_driver" as const, pricePaisa: driverPrice },
        { routeId: route.id, carType, mode: "self_drive" as const, pricePaisa: selfPrice },
      ];
    });

    await tx.insert(routePrices).values(rows);
    return route;
  });

  return NextResponse.json({ route: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await requireRole(["admin"]);
  if (!user) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await request.json();
  const db = getDb();

  if ("priceTaka" in body) {
    const parsed = upsertPriceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid price payload" }, { status: 400 });
    }
    const { routeId, carType, mode, priceTaka } = parsed.data;
    const pricePaisa = priceTaka * 100;

    const [saved] = await db
      .insert(routePrices)
      .values({ routeId, carType, mode, pricePaisa })
      .onConflictDoUpdate({
        target: [routePrices.routeId, routePrices.carType, routePrices.mode],
        set: { pricePaisa, updatedAt: new Date() },
      })
      .returning();

    return NextResponse.json({ price: saved });
  }

  const parsedToggle = toggleRouteSchema.safeParse(body);
  if (!parsedToggle.success) {
    return NextResponse.json({ error: "Invalid route update" }, { status: 400 });
  }

  const [updated] = await db
    .update(routes)
    .set({ active: parsedToggle.data.active, updatedAt: new Date() })
    .where(eq(routes.id, parsedToggle.data.id))
    .returning();

  return NextResponse.json({ route: updated });
}

export async function DELETE(request: Request) {
  const user = await requireRole(["admin"]);
  if (!user) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing route id" }, { status: 400 });
  }

  const db = getDb();
  await db.delete(routes).where(eq(routes.id, id));
  return NextResponse.json({ ok: true });
}
