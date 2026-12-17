import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireRole } from "@/server/auth/session";

const PUBLIC_CAR_UPLOAD_DIR = path.resolve(
  process.cwd(),
  "public",
  "uploads",
  "cars"
);

const ALLOWED_IMAGE_MIMES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const admin = await requireRole(["admin"]);
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Select an image file." }, { status: 400 });
    }

    const ext = ALLOWED_IMAGE_MIMES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Only JPG, PNG, or WEBP car photos are supported." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Car photo must be under 5 MB." },
        { status: 400 }
      );
    }

    await fs.mkdir(PUBLIC_CAR_UPLOAD_DIR, { recursive: true });
    const fileName = `car_${Date.now()}_${crypto.randomBytes(6).toString("hex")}${ext}`;
    const fullPath = path.join(PUBLIC_CAR_UPLOAD_DIR, fileName);

    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(fullPath, buffer);

    return NextResponse.json({ url: `/uploads/cars/${fileName}` }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/upload failed:", err);
    return NextResponse.json({ error: "Photo upload failed." }, { status: 500 });
  }
}
