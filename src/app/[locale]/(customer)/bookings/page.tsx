import { desc, eq } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { bookings, cars, documents, routes } from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { expireOverdueBookings } from "@/server/services/availability";
import { CustomerBookingsClient } from "@/components/booking/CustomerBookingsClient";
import { DocumentUploadCard } from "@/components/booking/DocumentUploadCard";
import { Badge } from "@/components/ui/Badge";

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

  const [rows, userDocs] = await Promise.all([
    db
      .select({
        booking: bookings,
        carName: cars.name,
        carImages: cars.images,
        routeName: routes.name,
      })
      .from(bookings)
      .innerJoin(cars, eq(bookings.carId, cars.id))
      .innerJoin(routes, eq(bookings.routeId, routes.id))
      .where(eq(bookings.userId, user.id))
      .orderBy(desc(bookings.createdAt)),
    db
      .select()
      .from(documents)
      .where(eq(documents.userId, user.id))
      .orderBy(desc(documents.createdAt)),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <div>
        <Badge tone="secondary" className="mb-2">
          {user.phone}
        </Badge>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          My Bookings & Documents
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Track active holds, confirmed trips, cancellation requests, and self-drive NID/licence verification.
        </p>
      </div>

      <DocumentUploadCard
        initialDocuments={userDocs.map((d) => ({
          id: d.id,
          type: d.type,
          status: d.status,
          reviewNote: d.reviewNote,
          createdAt: d.createdAt.toISOString(),
        }))}
      />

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
          routeName: r.routeName,
        }))}
      />
    </div>
  );
}
