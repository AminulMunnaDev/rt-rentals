import { and, desc, eq } from "drizzle-orm";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized, type RentalMode } from "@/lib/demo-catalog";
import { bookings, cars, documents, routes } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { getPublicCatalog, resolvePricePaisa } from "@/server/services/catalog";
import { expireOverdueBookings } from "@/server/services/availability";
import { toLocaleDigits } from "@/lib/format";
import { DummyPaymentGateway } from "@/components/booking/DummyPaymentGateway";
import { DocumentUploadCard } from "@/components/booking/DocumentUploadCard";
import { Badge } from "@/components/ui/Badge";

export const dynamic = "force-dynamic";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; bookingId: string }>;
  searchParams: Promise<{
    carId?: string;
    routeId?: string;
    mode?: string;
    date?: string;
    time?: string;
  }>;
}) {
  const { locale, bookingId } = await params;
  const query = await searchParams;
  const appLocale = locale as AppLocale;
  setRequestLocale(appLocale);

  const [t, tSearch] = await Promise.all([
    getTranslations("checkout"),
    getTranslations("search"),
  ]);

  // Real PostgreSQL Booking Checkout when bookingId is a UUID
  if (UUID_REGEX.test(bookingId)) {
    const user = await getCurrentUser();
    if (!user) {
      redirect({ href: `/login?next=/checkout/${bookingId}`, locale: appLocale });
      return null;
    }

    await expireOverdueBookings();
    const db = getDb();

    const [row] = await db
      .select({
        booking: bookings,
        carName: cars.name,
        routeName: routes.name,
      })
      .from(bookings)
      .innerJoin(cars, eq(bookings.carId, cars.id))
      .innerJoin(routes, eq(bookings.routeId, routes.id))
      .where(and(eq(bookings.id, bookingId), eq(bookings.userId, user.id)))
      .limit(1);

    if (!row) {
      redirect({ href: "/bookings", locale: appLocale });
      return null;
    }

    const userDocs =
      row.booking.mode === "self_drive"
        ? await db
            .select()
            .from(documents)
            .where(eq(documents.userId, user.id))
            .orderBy(desc(documents.createdAt))
        : [];

    const pickupSummary = new Intl.DateTimeFormat(
      appLocale === "bn" ? "bn-BD" : "en-GB",
      {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Dhaka",
      }
    ).format(row.booking.startAt);

    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <div className="max-w-2xl">
          <Badge tone="secondary" className="mb-2.5">
            {row.booking.code} • {t("eyebrow")}
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {t("title")}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
            {t("subtitle")}
          </p>
        </div>

        {row.booking.mode === "self_drive" && row.booking.docStatus !== "approved" && (
          <DocumentUploadCard
            initialDocuments={userDocs.map((d) => ({
              id: d.id,
              type: d.type,
              status: d.status,
              reviewNote: d.reviewNote,
              createdAt: d.createdAt.toISOString(),
            }))}
          />
        )}

        <DummyPaymentGateway
          bookingId={row.booking.id}
          bookingCode={row.booking.code}
          isLiveBooking
          holdExpiresAtIso={row.booking.holdExpiresAt.toISOString()}
          initialContactPhone={row.booking.contactPhone}
          initialPickupAddress={row.booking.pickupAddress}
          carName={getLocalized(row.carName, appLocale)}
          routeName={getLocalized(row.routeName, appLocale)}
          modeLabel={
            row.booking.mode === "with_driver"
              ? tSearch("withDriver")
              : tSearch("selfDrive")
          }
          pickupSummary={pickupSummary}
          pricePaisa={row.booking.pricePaisa}
        />
      </div>
    );
  }

  // Zero-login Sandbox Preview (e.g. /checkout/demo-bk-1042 from nav)
  const catalog = await getPublicCatalog();
  const car =
    catalog.cars.find(
      (item) => item.slug === query.carId || item.id === query.carId
    ) ?? catalog.cars[0];
  const route =
    catalog.routes.find(
      (item) => item.slug === query.routeId || item.id === query.routeId
    ) ?? catalog.routes[0];
  const mode: RentalMode =
    query.mode === "self_drive" && car?.modes.includes("self_drive")
      ? "self_drive"
      : "with_driver";

  const pricePaisa =
    car && route
      ? resolvePricePaisa(catalog.prices, route.id, car.type, mode)
      : 450000;
  const pickupDate = query.date ?? "2026-12-18";
  const pickupTime = query.time ?? "09:00";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-7 max-w-2xl">
        <Badge tone="accent" className="mb-2.5">
          {t("eyebrow")}
        </Badge>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {t("title")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
          {t("subtitle")}
        </p>
      </div>

      <DummyPaymentGateway
        bookingId={bookingId}
        bookingCode={bookingId.toUpperCase()}
        isLiveBooking={false}
        carName={car ? getLocalized(car.name, appLocale) : "Sedan"}
        routeName={route ? getLocalized(route.name, appLocale) : "Dhaka"}
        modeLabel={
          mode === "with_driver" ? tSearch("withDriver") : tSearch("selfDrive")
        }
        pickupSummary={toLocaleDigits(`${pickupDate} • ${pickupTime}`, appLocale)}
        pricePaisa={pricePaisa}
      />
    </div>
  );
}
