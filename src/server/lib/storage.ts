import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const PRIVATE_UPLOAD_DIR = path.resolve(process.cwd(), ".private-uploads");
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export function getExtensionFromMime(mimeType: string): string {
  switch (mimeType) {
    case "image/jpeg":
      return ".jpg";
    case "image/png":
      return ".png";
    case "image/webp":
      return ".webp";
    case "application/pdf":
      return ".pdf";
    default:
      return ".bin";
  }
}

export async function savePrivateDocument(file: File, userId: string): Promise<{
  fileKey: string;
}> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error("Only JPG, PNG, WEBP, or PDF files are accepted.");
  }
  if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
    throw new Error("Document must be under 5 MB.");
  }

  await fs.mkdir(PRIVATE_UPLOAD_DIR, { recursive: true });
  const ext = getExtensionFromMime(file.type);
  const fileKey = `${userId}_${Date.now()}_${crypto.randomBytes(6).toString("hex")}${ext}`;
  const fullPath = path.join(PRIVATE_UPLOAD_DIR, path.basename(fileKey));

  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(fullPath, buffer);

  return { fileKey };
}

export async function readPrivateDocument(fileKey: string): Promise<{
  buffer: Buffer;
  contentType: string;
}> {
  const safeName = path.basename(fileKey);
  const fullPath = path.join(PRIVATE_UPLOAD_DIR, safeName);
  const buffer = await fs.readFile(fullPath);

  const ext = path.extname(safeName).toLowerCase();
  const contentType =
    ext === ".png"
      ? "image/png"
      : ext === ".webp"
      ? "image/webp"
      : ext === ".pdf"
      ? "application/pdf"
      : "image/jpeg";

  return { buffer, contentType };
}
