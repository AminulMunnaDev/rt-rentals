"use client";

import * as React from "react";
import { Calendar, Eye, XCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized, type LocalizedText } from "@/lib/demo-catalog";
import { formatDhakaDateTime } from "@/lib/dates";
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
  const t = useTranslations("bookingsPage");
  const [bookings, setBookings] = React.useState(initialBookings);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function handleCancel(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/bookings/${id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Customer requested cancellation" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? t("cancelError"));
        return;
      }

      if (data.status === "cancelled") {
        setBookings((prev) =>
          prev.map((b) => (b.id === id ? { ...b, status: "cancelled" } : b))
        );
        toast.success(t("holdReleased"));
      } else {
        toast.success(t("cancelRequested"));
      }
    } finally {
      setBusyId(null);
    }
  }

  if (bookings.length === 0) {
    return (
      <Card className="p-10 text-center">
        <p className="text-base font-semibold text-ink">{t("emptyTitle")}</p>
        <p className="mt-1 text-sm text-ink-muted">{t("emptyDesc")}</p>
        <Link
          href="/cars"
          className={buttonClasses({
            variant: "primary",
            size: "md",
            className: "mt-5",
          })}
        >
          {t("browseCars")}
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((b) => {
        const tone =
          b.status === "confirmed" || b.status === "completed"
            ? "secondary"
            : b.status === "pending_payment"
            ? "accent"
            : b.status === "cancelled" || b.status === "expired"
            ? "primary"
            : "neutral";

        return (
          <Card
            key={b.id}
            interactive
            className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={b.carImage}
                alt={getLocalized(b.carName, locale)}
                width={112}
                height={80}
                className="h-20 w-28 shrink-0 rounded-xl bg-surface-warm object-cover"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-ink-muted">
                    {b.code}
                  </span>
                  <Badge tone={tone}>
                    {b.status.replace("_", " ").toUpperCase()}
                  </Badge>
                </div>
                <h3 className="mt-1.5 text-base font-semibold text-ink">
                  {getLocalized(b.carName, locale)}
                </h3>
                <p className="text-xs text-ink-muted">
                  {getLocalized(b.routeName, locale)}
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-ink">
                  <Calendar className="h-3.5 w-3.5 text-ink-subtle" strokeWidth={1.5} />
                  <span>{formatDhakaDateTime(b.startAt, locale)} (BST)</span>
                </p>
              </div>
            </div>

            <div className="flex flex-col items-start gap-2.5 sm:items-end">
              <span className="text-xl font-bold tabular-nums text-ink">
                {formatPaisa(b.pricePaisa, locale)}
              </span>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/bookings/${b.id}`}
                  className={buttonClasses({ variant: "outline", size: "sm" })}
                >
                  <Eye className="h-4 w-4" strokeWidth={1.5} />
                  <span>{t("viewDetails")}</span>
                </Link>
                {b.status === "pending_payment" && (
                  <Link
                    href={`/checkout/${b.id}`}
                    className={buttonClasses({ variant: "primary", size: "sm" })}
                  >
                    {t("payNow")}
                  </Link>
                )}
                {(b.status === "pending_payment" || b.status === "confirmed") && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busyId === b.id}
                    onClick={() => handleCancel(b.id)}
                    className="text-primary-text hover:bg-primary-soft"
                  >
                    <XCircle className="h-4 w-4" strokeWidth={1.5} />
                    <span>
                      {b.status === "confirmed"
                        ? t("requestCancel")
                        : t("releaseHold")}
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
