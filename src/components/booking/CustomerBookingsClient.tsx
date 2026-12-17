"use client";

import * as React from "react";
import { ArrowRight, Calendar, CheckCircle2, XCircle } from "lucide-react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized, type LocalizedText } from "@/lib/demo-catalog";
import { formatPaisa } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export interface CustomerBookingItem {
  id: string;
  code: string;
  status: string;
  docStatus: string;
  mode: "with_driver" | "self_drive";
  pricePaisa: number;
  startAt: string;
  holdExpiresAt: string;
  carName: LocalizedText;
  carImage: string;
  routeName: LocalizedText;
}

export function CustomerBookingsClient({
  initialBookings,
}: {
  initialBookings: CustomerBookingItem[];
}) {
  const locale = useLocale() as AppLocale;
  const [bookings, setBookings] = React.useState(initialBookings);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function handleCancel(id: string) {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/bookings/${id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Customer requested cancellation" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error ?? "Could not request cancellation.");
        return;
      }

      if (data.status === "cancelled") {
        setBookings((prev) =>
          prev.map((b) => (b.id === id ? { ...b, status: "cancelled" } : b))
        );
        setFeedback("Pending hold cancelled and car slots released.");
      } else {
        setFeedback(
          data.message ?? "Cancellation & refund request sent for admin review."
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  if (bookings.length === 0) {
    return (
      <Card className="p-8 text-center">
        <p className="text-base font-bold text-ink">No bookings yet</p>
        <p className="mt-1 text-sm text-ink-muted">
          Choose a route and car to lock a fixed-price trip in under 3 minutes.
        </p>
        <Link
          href="/cars"
          className={buttonClasses({
            variant: "primary",
            size: "md",
            className: "mt-5",
          })}
        >
          <span>Browse Available Cars</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div className="flex items-center gap-2 rounded-2xl border border-secondary/30 bg-secondary-soft px-4 py-3 text-sm font-semibold text-secondary">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {bookings.map((b) => {
        const tone =
          b.status === "confirmed" || b.status === "completed"
            ? "secondary"
            : b.status === "pending_payment"
            ? "accent"
            : b.status === "cancelled" || b.status === "expired"
            ? "primary"
            : "neutral";

        const startFormatted = new Intl.DateTimeFormat(
          locale === "bn" ? "bn-BD" : "en-GB",
          {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Asia/Dhaka",
          }
        ).format(new Date(b.startAt));

        return (
          <Card
            key={b.id}
            className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
          >
            <div className="flex items-start gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={b.carImage}
                alt={getLocalized(b.carName, locale)}
                className="h-20 w-28 shrink-0 rounded-2xl bg-surface-warm object-cover"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-ink-muted">
                    {b.code}
                  </span>
                  <Badge tone={tone}>{b.status.replace("_", " ").toUpperCase()}</Badge>
                  {b.mode === "self_drive" && (
                    <Badge
                      tone={
                        b.docStatus === "approved"
                          ? "secondary"
                          : b.docStatus === "rejected"
                          ? "primary"
                          : "accent"
                      }
                    >
                      DOCS: {b.docStatus.toUpperCase()}
                    </Badge>
                  )}
                </div>
                <h3 className="mt-1 text-base font-bold text-ink">
                  {getLocalized(b.carName, locale)}
                </h3>
                <p className="text-xs font-medium text-ink-muted">
                  {getLocalized(b.routeName, locale)}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <Calendar className="h-3.5 w-3.5 text-primary" />
                  <span>{startFormatted} (BST)</span>
                </p>
              </div>
            </div>

            <div className="flex flex-col items-start gap-2 sm:items-end">
              <span className="text-xl font-bold text-ink">
                {formatPaisa(b.pricePaisa, locale)}
              </span>
              <div className="flex flex-wrap gap-2">
                {b.status === "pending_payment" && (
                  <Link
                    href={`/checkout/${b.id}`}
                    className={buttonClasses({ variant: "primary", size: "sm" })}
                  >
                    Pay Now
                  </Link>
                )}
                {(b.status === "pending_payment" || b.status === "confirmed") && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busyId === b.id}
                    onClick={() => handleCancel(b.id)}
                  >
                    <XCircle className="h-4 w-4 text-primary" />
                    <span>
                      {b.status === "confirmed" ? "Request Cancel" : "Release Hold"}
                    </span>
                  </Button>
                )}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
