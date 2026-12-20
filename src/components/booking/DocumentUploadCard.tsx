"use client";

import * as React from "react";
import { FileCheck2, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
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
  const t = useTranslations("docs");
  const [docs, setDocs] = React.useState<DocumentItem[]>(initialDocuments);
  const [uploading, setUploading] = React.useState<"nid" | "driving_licence" | null>(
    null
  );

  const latestOf = (type: "nid" | "driving_licence") =>
    docs.find((d) => d.type === type);

  async function handleUpload(type: "nid" | "driving_licence", file: File | null) {
    if (!file) return;
    setUploading(type);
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
        toast.error(data.error ?? t("uploadFailed"));
        return;
      }

      setDocs((prev) => [data.document, ...prev]);
      toast.success(t("uploadedNotice"));
    } finally {
      setUploading(null);
    }
  }

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4">
        <h2 className="flex items-center gap-2 text-base font-bold text-ink">
          <FileCheck2 className="h-5 w-5 text-secondary" aria-hidden="true" />
          {t("title")}
        </h2>
        <p className="mt-0.5 text-xs text-ink-muted">{t("subtitle")}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {(
          [
            { type: "nid", title: t("nid") },
            { type: "driving_licence", title: t("licence") },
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
                    {latest ? latest.status.toUpperCase() : t("required")}
                  </Badge>
                </div>
                {latest?.reviewNote && (
                  <p className="mt-1.5 text-xs font-medium text-primary">
                    {latest.reviewNote}
                  </p>
                )}
              </div>

              {latest?.status !== "approved" && (
                <label className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border-warm bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:border-primary/40 hover:bg-primary-soft/40">
                  <Upload className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>
                    {uploading === item.type
                      ? t("uploading")
                      : latest
                      ? t("reupload")
                      : t("chooseFile")}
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
