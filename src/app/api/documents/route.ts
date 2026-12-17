import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { bookings, documents } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { savePrivateDocument } from "@/server/lib/storage";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(documents)
    .where(eq(documents.userId, user.id))
    .orderBy(desc(documents.createdAt));

  return NextResponse.json({ documents: rows });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to upload documents." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const docType = formData.get("type");
    const file = formData.get("file");

    if (docType !== "nid" && docType !== "driving_licence") {
      return NextResponse.json(
        { error: "Document type must be 'nid' or 'driving_licence'." },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select a document image or PDF file." },
        { status: 400 }
      );
    }

    const { fileKey } = await savePrivateDocument(file, user.id);
    const db = getDb();

    const [created] = await db
      .insert(documents)
      .values({
        userId: user.id,
        type: docType,
        fileKey,
        status: "pending",
      })
      .returning();

    // If user had rejected self-drive bookings, move them back to pending review
    await db
      .update(bookings)
      .set({ docStatus: "pending", updatedAt: new Date() })
      .where(
        and(
          eq(bookings.userId, user.id),
          eq(bookings.mode, "self_drive"),
          eq(bookings.docStatus, "rejected")
        )
      );

    return NextResponse.json({ document: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 400 }
    );
  }
}
