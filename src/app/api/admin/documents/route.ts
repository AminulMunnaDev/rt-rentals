import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { bookings, documents, users } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { requireRole } from "@/server/auth/session";
import { getUserDocumentApprovalStatus } from "@/server/services/booking";
import { sendDocumentReviewSms } from "@/server/services/sms";

const reviewDocSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["approved", "rejected"]),
  reviewNote: z.string().trim().max(200).optional(),
});

export async function GET() {
  const staff = await requireRole(["staff", "admin"]);
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const rows = await db
    .select({
      doc: documents,
      userPhone: users.phone,
      userName: users.name,
    })
    .from(documents)
    .innerJoin(users, eq(documents.userId, users.id))
    .orderBy(desc(documents.createdAt));

  return NextResponse.json({
    documents: rows.map((r) => ({
      ...r.doc,
      userPhone: r.userPhone,
      userName: r.userName,
    })),
  });
}

export async function PATCH(request: Request) {
  const staff = await requireRole(["staff", "admin"]);
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = reviewDocSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid review payload" }, { status: 400 });
  }

  const db = getDb();
  const [updated] = await db
    .update(documents)
    .set({
      status: parsed.data.status,
      reviewNote: parsed.data.reviewNote ?? null,
      reviewedBy: staff.id,
      updatedAt: new Date(),
    })
    .where(eq(documents.id, parsed.data.id))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  // Recompute customer's overall self-drive document approval status and sync bookings
  const aggregateStatus = await getUserDocumentApprovalStatus(updated.userId);
  await db
    .update(bookings)
    .set({ docStatus: aggregateStatus, updatedAt: new Date() })
    .where(
      and(eq(bookings.userId, updated.userId), eq(bookings.mode, "self_drive"))
    );

  const [docOwner] = await db
    .select({ phone: users.phone })
    .from(users)
    .where(eq(users.id, updated.userId))
    .limit(1);

  if (docOwner) {
    await sendDocumentReviewSms({
      phone: docOwner.phone,
      docType: updated.type,
      status: parsed.data.status,
    });
  }

  return NextResponse.json({ document: updated, aggregateStatus });
}
