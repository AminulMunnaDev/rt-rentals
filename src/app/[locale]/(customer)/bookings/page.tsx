import { desc, eq } from "drizzle-orm";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { bookings, cars, routes } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { expireOverdueBookings } from "@/server/services/availability";
import { formatBookingRouteLabel } from "@/server/services/booking";
import { CustomerBookingsClient } from "@/components/booking/CustomerBookingsClient";

export const dynamic = "force-dynamic";

export default async function CustomerBookingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const appLocale = locale as AppLocale;
  setRequestLocale(appLocale);

  const user = await getCurrentUser();
  if (!user) {
    redirect({ href: "/login?next=/bookings", locale: appLocale });
    return null;
  }

  await expireOverdueBookings();
  const db = getDb();

  const [rows, t] = await Promise.all([
    db
      .select({
        booking: bookings,
        carName: cars.name,
        carImages: cars.images,
        routeName: routes.name,
      })
      .from(bookings)
      .innerJoin(cars, eq(bookings.carId, cars.id))
      .leftJoin(routes, eq(bookings.routeId, routes.id))
      .where(eq(bookings.userId, user.id))
      .orderBy(desc(bookings.createdAt)),
    getTranslations("bookingsPage"),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-6 py-10 lg:px-8 lg:py-12">
      <div className="space-y-1.5">
        <p className="font-mono text-xs font-semibold text-secondary">
          {user.phone}
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          {t("title")}
        </h1>
        <p className="text-sm text-ink-muted">{t("subtitle")}</p>
      </div>

      <CustomerBookingsClient
        initialBookings={rows.map((r) => ({
          id: r.booking.id,
          code: r.booking.code,
          status: r.booking.status,
          docStatus: r.booking.docStatus,
          mode: r.booking.mode,
          pricePaisa: r.booking.pricePaisa,
          startAt: r.booking.startAt.toISOString(),
          holdExpiresAt: r.booking.holdExpiresAt.toISOString(),
          carName: r.carName,
          carImage: r.carImages[0] ?? "/images/car-sedan.jpg",
          routeName: formatBookingRouteLabel({
            fromName: r.booking.fromName,
            toName: r.booking.toName,
            distanceKm: r.booking.distanceKm,
            tripType: r.booking.tripType,
            tripDays: r.booking.tripDays,
            routeName: r.routeName,
          }),
        }))}
      />
    </div>
  );
}
