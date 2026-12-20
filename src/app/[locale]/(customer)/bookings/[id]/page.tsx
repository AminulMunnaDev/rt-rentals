import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import {
  ArrowLeft,
  Calendar,
  CarFront,
  CheckCircle2,
  MapPin,
  PhoneCall,
  Receipt,
  UserCheck,
} from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import {
  bookings,
  cars,
  drivers,
  payments,
  refunds,
  routes,
} from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { expireOverdueBookings } from "@/server/services/availability";
import { formatBookingRouteLabel } from "@/server/services/booking";
import { getLocalized } from "@/lib/demo-catalog";
import { formatPaisa } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const appLocale = locale as AppLocale;
  setRequestLocale(appLocale);

  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  const user = await getCurrentUser();
  if (!user) {
    redirect({ href: `/login?next=/bookings/${id}`, locale: appLocale });
    return null;
  }

  await expireOverdueBookings();
  const db = getDb();

  const isStaff = user.role === "admin" || user.role === "staff";
  const whereClause = isStaff
    ? eq(bookings.id, id)
    : and(eq(bookings.id, id), eq(bookings.userId, user.id));

  const [row] = await db
    .select({
      booking: bookings,
      carName: cars.name,
      carPlate: cars.plate,
      carImages: cars.images,
      routeName: routes.name,
    })
    .from(bookings)
    .innerJoin(cars, eq(bookings.carId, cars.id))
    .leftJoin(routes, eq(bookings.routeId, routes.id))
    .where(whereClause)
    .limit(1);

  if (!row) {
    notFound();
  }

  const routeLabel = formatBookingRouteLabel({
    fromName: row.booking.fromName,
    toName: row.booking.toName,
    distanceKm: row.booking.distanceKm,
    routeName: row.routeName,
  });

  const [driverRow, latestPayments, t, tSearch] = await Promise.all([
    row.booking.driverId
      ? db
          .select()
          .from(drivers)
          .where(eq(drivers.id, row.booking.driverId))
          .limit(1)
      : Promise.resolve([]),
    db
      .select()
      .from(payments)
      .where(eq(payments.bookingId, row.booking.id))
      .orderBy(desc(payments.createdAt))
      .limit(1),
    getTranslations("bookingsPage"),
    getTranslations("search"),
  ]);

  const driver = driverRow[0] ?? null;
  const latestPayment = latestPayments[0] ?? null;
  const refundRows = latestPayment
    ? await db
        .select()
        .from(refunds)
        .where(eq(refunds.paymentId, latestPayment.id))
        .limit(1)
    : [];
  const refund = refundRows[0] ?? null;

  const statusOrder = ["pending_payment", "confirmed", "ongoing", "completed"];
  const activeStepIdx = statusOrder.indexOf(row.booking.status);

  const fmtDhaka = (date: Date) =>
    new Intl.DateTimeFormat(appLocale === "bn" ? "bn-BD" : "en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Dhaka",
    }).format(date);

  const timelineSteps = [
    { key: "pending_payment", label: t("stepHeld") },
    { key: "confirmed", label: t("stepConfirmed") },
    { key: "ongoing", label: t("stepOngoing") },
    { key: "completed", label: t("stepCompleted") },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <Link
        href="/bookings"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{t("backToBookings")}</span>
      </Link>

      {/* Header & Live Timeline */}
      <Card className="p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-ink-muted">
                {row.booking.code}
              </span>
              <Badge
                tone={
                  row.booking.status === "confirmed" ||
                  row.booking.status === "completed"
                    ? "secondary"
                    : row.booking.status === "pending_payment"
                    ? "accent"
                    : "primary"
                }
              >
                {row.booking.status.replace("_", " ").toUpperCase()}
              </Badge>
              {row.booking.mode === "self_drive" && (
                <Badge
                  tone={
                    row.booking.docStatus === "approved"
                      ? "secondary"
                      : row.booking.docStatus === "rejected"
                      ? "primary"
                      : "accent"
                  }
                >
                  DOCS: {row.booking.docStatus.toUpperCase()}
                </Badge>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {getLocalized(row.carName, appLocale)}
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              {getLocalized(routeLabel, appLocale)}
            </p>
          </div>

          <div className="text-left sm:text-right">
            <span className="block text-xs font-semibold text-ink-muted">
              {t("totalFare")}
            </span>
            <span className="text-3xl font-bold tracking-tight text-ink">
              {formatPaisa(row.booking.pricePaisa, appLocale)}
            </span>
          </div>
        </div>

        {/* Live 4-step timeline */}
        {activeStepIdx >= 0 && (
          <div className="mt-6 grid grid-cols-2 gap-2.5 border-t border-border-warm pt-6 sm:grid-cols-4">
            {timelineSteps.map((step, index) => {
              const reached = index <= activeStepIdx;
              return (
                <div
                  key={step.key}
                  className={cn(
                    "rounded-2xl border px-3 py-3 text-xs font-semibold",
                    reached
                      ? "border-secondary/30 bg-secondary-soft text-secondary"
                      : "border-border-warm bg-surface-warm/60 text-ink-muted"
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2
                      className={cn(
                        "h-4 w-4 shrink-0",
                        reached ? "text-secondary" : "text-ink-muted/40"
                      )}
                      aria-hidden="true"
                    />
                    <span>{step.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {row.booking.status === "pending_payment" && (
          <div className="mt-5">
            <Link
              href={`/checkout/${row.booking.id}`}
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              {t("payNow")}
            </Link>
          </div>
        )}
      </Card>

      {/* Assigned Driver Card */}
      {driver && (
        <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary-soft text-secondary">
              <UserCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-secondary">
                {t("assignedDriver")}
              </p>
              <p className="text-base font-bold text-ink">{driver.name}</p>
              <p className="text-xs text-ink-muted">
                {driver.phone} • {driver.licenceNo}
              </p>
            </div>
          </div>

          <a
            href={`tel:${driver.phone}`}
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            <span>{t("callDriver")}</span>
          </a>
        </Card>
      )}

      {/* Trip & Payment Receipt */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-ink">
            <CarFront className="h-5 w-5 text-primary" aria-hidden="true" />
            {t("tripSummary")}
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">{t("vehiclePlate")}</dt>
              <dd className="font-mono font-semibold text-ink">{row.carPlate}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">{t("rentalMode")}</dt>
              <dd className="font-semibold text-ink">
                {row.booking.mode === "with_driver"
                  ? tSearch("withDriver")
                  : tSearch("selfDrive")}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="flex items-center gap-1 text-ink-muted">
                <Calendar className="h-3.5 w-3.5" />
                {t("pickupTime")}
              </dt>
              <dd className="text-right font-semibold text-ink">
                {fmtDhaka(row.booking.startAt)} (BST)
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="flex items-center gap-1 text-ink-muted">
                <MapPin className="h-3.5 w-3.5" />
                {t("pickupAddress")}
              </dt>
              <dd className="text-right font-semibold text-ink">
                {row.booking.pickupAddress || "—"}
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-ink">
            <Receipt className="h-5 w-5 text-secondary" aria-hidden="true" />
            {t("paymentReceipt")}
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">{t("paymentStatus")}</dt>
              <dd className="font-semibold text-ink">
                {latestPayment ? latestPayment.status.toUpperCase() : "PENDING"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">{t("gateway")}</dt>
              <dd className="font-semibold text-ink">
                {latestPayment ? latestPayment.gateway.toUpperCase() : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">{t("tranId")}</dt>
              <dd className="font-mono text-xs font-semibold text-ink">
                {latestPayment?.tranId ?? "—"}
              </dd>
            </div>
            {refund && (
              <div className="rounded-2xl border border-accent/60 bg-accent-soft p-3 text-xs">
                <span className="font-bold text-ink">
                  {t("refundStatus")}: {refund.status.toUpperCase()}
                </span>
                <p className="mt-1 text-ink-muted">{refund.reason}</p>
              </div>
            )}
          </dl>
        </Card>
      </div>
    </div>
  );
}
