import { desc, eq, inArray } from "drizzle-orm";
import { setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { requireRole } from "@/server/auth/session";
import {
  bookings,
  cars,
  documents,
  drivers,
  payments,
  refunds,
  routePrices,
  routes,
  users,
} from "@/server/db/schema";
import { getDb } from "@/server/lib/db";
import { expireOverdueBookings } from "@/server/services/availability";
import { formatBookingRouteLabel } from "@/server/services/booking";
import { getLiveAdminAnalytics } from "@/server/services/analytics-db";
import { AdminConsole } from "@/components/admin/AdminConsole";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const appLocale = locale as AppLocale;
  setRequestLocale(appLocale);

  const user = await requireRole(["staff", "admin"]);
  if (!user) {
    redirect({ href: "/login?next=/admin", locale: appLocale });
    return null;
  }

  await expireOverdueBookings();
  const db = getDb();

  const [
    allCars,
    allRoutes,
    allPrices,
    allDrivers,
    allBookings,
    allRefunds,
    allDocuments,
    allStaff,
    initialAnalytics,
  ] = await Promise.all([
    db.select().from(cars).orderBy(desc(cars.createdAt)),
    db.select().from(routes).orderBy(desc(routes.createdAt)),
    db.select().from(routePrices),
    db.select().from(drivers).orderBy(desc(drivers.createdAt)),
    db
      .select({
        booking: bookings,
        customerPhone: users.phone,
        customerName: users.name,
        carName: cars.name,
        carPlate: cars.plate,
        routeName: routes.name,
      })
      .from(bookings)
      .innerJoin(users, eq(bookings.userId, users.id))
      .innerJoin(cars, eq(bookings.carId, cars.id))
      .leftJoin(routes, eq(bookings.routeId, routes.id))
      .orderBy(desc(bookings.createdAt)),
    db
      .select({
        refund: refunds,
        paymentTranId: payments.tranId,
        bookingId: payments.bookingId,
      })
      .from(refunds)
      .innerJoin(payments, eq(refunds.paymentId, payments.id))
      .orderBy(desc(refunds.createdAt)),
    db
      .select({
        doc: documents,
        userPhone: users.phone,
        userName: users.name,
      })
      .from(documents)
      .innerJoin(users, eq(documents.userId, users.id))
      .orderBy(desc(documents.createdAt)),
    user.role === "admin"
      ? db
          .select({
            id: users.id,
            phone: users.phone,
            name: users.name,
            role: users.role,
          })
          .from(users)
          .where(inArray(users.role, ["staff", "admin"]))
          .orderBy(desc(users.createdAt))
      : Promise.resolve([]),
    getLiveAdminAnalytics(),
  ]);

  return (
    <AdminConsole
      user={user}
      initialCars={allCars.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        type: c.type,
        plate: c.plate,
        seats: c.seats,
        modes: c.modes,
        perKmPaisa: c.perKmPaisa,
        minFarePaisa: c.minFarePaisa,
        bodyRentPaisa: c.bodyRentPaisa,
        driverId: c.driverId,
        images: c.images,
        active: c.active,
      }))}
      initialRoutes={allRoutes.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        durationMinutes: r.durationMinutes,
        distanceKm: r.distanceKm,
        popular: r.popular,
        active: r.active,
      }))}
      initialPrices={allPrices.map((p) => ({
        id: p.id,
        routeId: p.routeId,
        carType: p.carType,
        mode: p.mode,
        pricePaisa: p.pricePaisa,
      }))}
      initialDrivers={allDrivers.map((d) => ({
        id: d.id,
        name: d.name,
        phone: d.phone,
        licenceNo: d.licenceNo,
        active: d.active,
      }))}
      initialBookings={allBookings.map((r) => ({
        id: r.booking.id,
        code: r.booking.code,
        status: r.booking.status,
        docStatus: r.booking.docStatus,
        mode: r.booking.mode,
        driverId: r.booking.driverId,
        pricePaisa: r.booking.pricePaisa,
        startAt: r.booking.startAt.toISOString(),
        customerPhone: r.customerPhone,
        customerName: r.customerName,
        carName: r.carName,
        carPlate: r.carPlate,
        routeName: formatBookingRouteLabel({
          fromName: r.booking.fromName,
          toName: r.booking.toName,
          distanceKm: r.booking.distanceKm,
          tripType: r.booking.tripType,
          tripDays: r.booking.tripDays,
          routeName: r.routeName,
        }),
      }))}
      initialRefunds={allRefunds.map((r) => ({
        id: r.refund.id,
        amountPaisa: r.refund.amountPaisa,
        reason: r.refund.reason,
        status: r.refund.status,
        paymentTranId: r.paymentTranId,
        bookingId: r.bookingId,
      }))}
      initialDocuments={allDocuments.map((r) => ({
        id: r.doc.id,
        type: r.doc.type,
        status: r.doc.status,
        reviewNote: r.doc.reviewNote,
        createdAt: r.doc.createdAt.toISOString(),
        userPhone: r.userPhone,
        userName: r.userName,
      }))}
      initialStaff={allStaff}
      initialAnalytics={initialAnalytics}
    />
  );
}
