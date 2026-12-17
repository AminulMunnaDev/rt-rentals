"use client";

import * as React from "react";
import { CheckCircle2, FileCheck2, ShieldAlert, Upload } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

export interface DocumentItem {
  id: string;
  type: "nid" | "driving_licence";
  status: "not_required" | "pending" | "approved" | "rejected";
  reviewNote: string | null;
  createdAt: string;
}

export function DocumentUploadCard({
  initialDocuments,
}: {
  initialDocuments: DocumentItem[];
}) {
  const [docs, setDocs] = React.useState<DocumentItem[]>(initialDocuments);
  const [uploading, setUploading] = React.useState<"nid" | "driving_licence" | null>(
    null
  );
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const latestOf = (type: "nid" | "driving_licence") =>
    docs.find((d) => d.type === type);

  async function handleUpload(type: "nid" | "driving_licence", file: File | null) {
    if (!file) return;
    setUploading(type);
    setError(null);
    setMessage(null);
    try {
      const form = new FormData();
      form.append("type", type);
      form.append("file", file);

      const res = await fetch("/api/documents", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Upload failed");
        return;
      }

      setDocs((prev) => [data.document, ...prev]);
      setMessage(
        `${type === "nid" ? "NID" : "Driving Licence"} uploaded for staff review.`
      );
    } finally {
      setUploading(null);
    }
  }

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-ink">
            <FileCheck2 className="h-5 w-5 text-secondary" aria-hidden="true" />
            Self-Drive Verification Documents
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Upload your Bangladesh NID and valid Driving Licence (JPG, PNG, WEBP, or PDF up to 5 MB). Stored privately for staff review only.
          </p>
        </div>
      </div>

      {message && (
        <div className="mb-3 flex items-center gap-2 rounded-2xl bg-secondary-soft px-3.5 py-2.5 text-xs font-semibold text-secondary">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}
      {error && (
        <div className="mb-3 flex items-center gap-2 rounded-2xl bg-primary-soft px-3.5 py-2.5 text-xs font-semibold text-primary">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {(
          [
            { type: "nid", title: "National ID (NID)" },
            { type: "driving_licence", title: "Driving Licence" },
          ] as const
        ).map((item) => {
          const latest = latestOf(item.type);
          const tone =
            latest?.status === "approved"
              ? "secondary"
              : latest?.status === "rejected"
              ? "primary"
              : latest
              ? "accent"
              : "neutral";

          return (
            <div
              key={item.type}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-border-warm bg-surface-warm/60 p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-ink">{item.title}</span>
                  <Badge tone={tone}>
                    {latest ? latest.status.toUpperCase() : "REQUIRED"}
                  </Badge>
                </div>
                {latest?.reviewNote && (
                  <p className="mt-1.5 text-xs font-medium text-primary">
                    Note: {latest.reviewNote}
                  </p>
                )}
              </div>

              {latest?.status !== "approved" && (
                <label className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border-warm bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:border-primary/40 hover:bg-primary-soft/40">
                  <Upload className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>
                    {uploading === item.type
                      ? "Uploading..."
                      : latest
                      ? "Re-upload file"
                      : "Choose file"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    disabled={uploading !== null}
                    onChange={(e) =>
                      handleUpload(item.type, e.target.files?.[0] ?? null)
                    }
                    className="hidden"
                  />
                </label>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
