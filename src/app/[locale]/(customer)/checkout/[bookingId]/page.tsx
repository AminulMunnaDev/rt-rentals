import { and, eq } from "drizzle-orm";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getLocalized } from "@/lib/demo-catalog";
import { bookings, cars, drivers, routes } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { isStripeConfigured } from "@/server/lib/stripe";
import { getCurrentUser } from "@/server/auth/session";
import { getPublicCatalog } from "@/server/services/catalog";
import { expireOverdueBookings } from "@/server/services/availability";
import { formatBookingRouteLabel } from "@/server/services/booking";
import { calculateDistanceFarePaisa } from "@/lib/bangladesh-places";
import { formatDhakaDateTime } from "@/lib/dates";
import { toLocaleDigits } from "@/lib/format";
import { DummyPaymentGateway } from "@/components/booking/DummyPaymentGateway";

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
    km?: string;
    date?: string;
    time?: string;
    stripe?: string;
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
        driverName: drivers.name,
        driverPhone: drivers.phone,
      })
      .from(bookings)
      .innerJoin(cars, eq(bookings.carId, cars.id))
      .leftJoin(drivers, eq(bookings.driverId, drivers.id))
      .leftJoin(routes, eq(bookings.routeId, routes.id))
      .where(and(eq(bookings.id, bookingId), eq(bookings.userId, user.id)))
      .limit(1);

    if (!row) {
      redirect({ href: "/bookings", locale: appLocale });
      return null;
    }

    const routeLabel = formatBookingRouteLabel({
      fromName: row.booking.fromName,
      toName: row.booking.toName,
      distanceKm: row.booking.distanceKm,
      tripType: row.booking.tripType,
      tripDays: row.booking.tripDays,
      routeName: row.routeName,
    });

    return (
      <div className="mx-auto max-w-7xl space-y-8 px-6 py-10 lg:px-8 lg:py-12">
        <div className="space-y-1.5">
          <p className="font-mono text-xs font-semibold text-primary-text">
            {row.booking.code}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {t("title")}
          </h1>
          <p className="text-sm text-ink-muted">{t("subtitle")}</p>
        </div>

        <DummyPaymentGateway
          bookingId={row.booking.id}
          bookingCode={row.booking.code}
          isLiveBooking
          stripeEnabled={isStripeConfigured()}
          stripeCancelled={query.stripe === "cancelled"}
          holdExpiresAtIso={row.booking.holdExpiresAt.toISOString()}
          initialContactPhone={row.booking.contactPhone}
          initialPickupAddress={row.booking.pickupAddress}
          carName={getLocalized(row.carName, appLocale)}
          driverName={row.driverName ?? undefined}
          driverPhone={row.driverPhone ?? undefined}
          routeName={getLocalized(routeLabel, appLocale)}
          modeLabel={tSearch("withDriver")}
          pickupSummary={formatDhakaDateTime(row.booking.startAt, appLocale)}
          pricePaisa={row.booking.pricePaisa}
        />
      </div>
    );
  }

  const catalog = await getPublicCatalog();
  const car =
    catalog.cars.find(
      (item) => item.slug === query.carId || item.id === query.carId
    ) ?? catalog.cars[0];
  const distanceKm = Number(query.km) || 105;
  const pricePaisa = car
    ? calculateDistanceFarePaisa({
        distanceKm,
        perKmPaisa: car.perKmPaisa,
        minFarePaisa: car.minFarePaisa,
      })
    : 300000;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-6 py-10 lg:px-8 lg:py-12">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {t("title")}
        </h1>
        <p className="text-sm text-ink-muted">{t("subtitle")}</p>
      </div>

      <DummyPaymentGateway
        bookingId={bookingId}
        bookingCode={bookingId.toUpperCase()}
        isLiveBooking={false}
        carName={car ? getLocalized(car.name, appLocale) : "Sedan"}
        driverName={car?.driver?.name}
        driverPhone={car?.driver?.phone}
        routeName={`Dhaka to Pakundia (${distanceKm} km, excl. tolls)`}
        modeLabel={tSearch("withDriver")}
        pickupSummary={toLocaleDigits(
          `${query.date ?? "2026-12-21"}, ${query.time ?? "09:00"}`,
          appLocale
        )}
        pricePaisa={pricePaisa}
      />
    </div>
  );
}
