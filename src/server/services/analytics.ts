export interface AnalyticsBookingInput {
  status: string;
  mode: "with_driver" | "self_drive";
  pricePaisa: number;
  startAt: Date;
  carType: "sedan" | "crossover" | "mpv" | "suv";
  routeNameEn: string;
}

export interface AnalyticsSnapshot {
  kpis: {
    confirmedRevenuePaisa: number;
    estimatedIncomePaisa: number;
    avgTripValuePaisa: number;
    totalBookings: number;
    confirmedTrips: number;
    completedTrips: number;
    pendingHolds: number;
    activeCars: number;
    totalCars: number;
    activeDrivers: number;
    refundedPaisa: number;
  };
  dailySeries: {
    dateKey: string;
    label: string;
    confirmedTaka: number;
    estimatedTaka: number;
    withDriverTrips: number;
    selfDriveTrips: number;
  }[];
  statusBreakdown: {
    status: string;
    label: string;
    count: number;
    color: string;
  }[];
  revenueByCarType: {
    type: string;
    label: string;
    revenueTaka: number;
    trips: number;
  }[];
  topRoutes: {
    routeName: string;
    trips: number;
    revenueTaka: number;
  }[];
}

const CONFIRMED_STATUSES = new Set(["confirmed", "ongoing", "completed"]);
const PIPELINE_STATUSES = new Set([
  "pending_payment",
  "confirmed",
  "ongoing",
  "completed",
]);

function toDhakaDateKey(date: Date): string {
  // Shift by +6h to get YYYY-MM-DD in Asia/Dhaka without DST
  const shifted = new Date(date.getTime() + 6 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

function formatShortLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(dt);
}

export function buildAnalyticsSnapshot(params: {
  bookings: AnalyticsBookingInput[];
  activeCars: number;
  totalCars: number;
  activeDrivers: number;
  refundedPaisa: number;
  now?: Date;
}): AnalyticsSnapshot {
  const now = params.now ?? new Date();

  let confirmedRevenuePaisa = 0;
  let estimatedIncomePaisa = 0;
  let confirmedTrips = 0;
  let completedTrips = 0;
  let pendingHolds = 0;

  // Prepare last 30 days in Asia/Dhaka
  const dailyMap = new Map<
    string,
    {
      dateKey: string;
      label: string;
      confirmedPaisa: number;
      estimatedPaisa: number;
      withDriverTrips: number;
      selfDriveTrips: number;
    }
  >();

  for (let i = 29; i >= 0; i--) {
    const day = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const key = toDhakaDateKey(day);
    dailyMap.set(key, {
      dateKey: key,
      label: formatShortLabel(key),
      confirmedPaisa: 0,
      estimatedPaisa: 0,
      withDriverTrips: 0,
      selfDriveTrips: 0,
    });
  }

  const statusCounts: Record<string, number> = {
    confirmed: 0,
    ongoing: 0,
    completed: 0,
    pending_payment: 0,
    expired: 0,
    cancelled: 0,
  };

  const carTypeAgg: Record<
    "sedan" | "crossover" | "mpv" | "suv",
    { label: string; paisa: number; trips: number }
  > = {
    sedan: { label: "Sedan", paisa: 0, trips: 0 },
    crossover: { label: "Crossover", paisa: 0, trips: 0 },
    mpv: { label: "7-Seat MPV", paisa: 0, trips: 0 },
    suv: { label: "VIP SUV", paisa: 0, trips: 0 },
  };

  const routeAgg = new Map<string, { trips: number; paisa: number }>();

  for (const b of params.bookings) {
    statusCounts[b.status] = (statusCounts[b.status] ?? 0) + 1;

    if (b.status === "pending_payment") {
      pendingHolds += 1;
    }
    if (b.status === "completed") {
      completedTrips += 1;
    }
    if (CONFIRMED_STATUSES.has(b.status)) {
      confirmedRevenuePaisa += b.pricePaisa;
      confirmedTrips += 1;
    }
    if (PIPELINE_STATUSES.has(b.status)) {
      estimatedIncomePaisa += b.pricePaisa;

      const typeBucket = carTypeAgg[b.carType];
      if (typeBucket) {
        typeBucket.paisa += b.pricePaisa;
        typeBucket.trips += 1;
      }

      const routeBucket = routeAgg.get(b.routeNameEn) ?? { trips: 0, paisa: 0 };
      routeBucket.trips += 1;
      routeBucket.paisa += b.pricePaisa;
      routeAgg.set(b.routeNameEn, routeBucket);
    }

    const dayKey = toDhakaDateKey(b.startAt);
    const dayBucket = dailyMap.get(dayKey);
    if (dayBucket && PIPELINE_STATUSES.has(b.status)) {
      dayBucket.estimatedPaisa += b.pricePaisa;
      if (CONFIRMED_STATUSES.has(b.status)) {
        dayBucket.confirmedPaisa += b.pricePaisa;
      }
      if (b.mode === "with_driver") {
        dayBucket.withDriverTrips += 1;
      } else {
        dayBucket.selfDriveTrips += 1;
      }
    }
  }

  const avgTripValuePaisa =
    confirmedTrips > 0 ? Math.round(confirmedRevenuePaisa / confirmedTrips) : 0;

  const dailySeries = Array.from(dailyMap.values()).map((d) => ({
    dateKey: d.dateKey,
    label: d.label,
    confirmedTaka: Math.round(d.confirmedPaisa / 100),
    estimatedTaka: Math.round(d.estimatedPaisa / 100),
    withDriverTrips: d.withDriverTrips,
    selfDriveTrips: d.selfDriveTrips,
  }));

  const statusMeta: { key: string; label: string; color: string }[] = [
    { key: "confirmed", label: "Confirmed", color: "#0F9D8A" },
    { key: "ongoing", label: "On Trip", color: "#2563EB" },
    { key: "completed", label: "Completed", color: "#1B1F2A" },
    { key: "pending_payment", label: "Held (Unpaid)", color: "#FFC532" },
    { key: "cancelled", label: "Cancelled", color: "#FF5A36" },
    { key: "expired", label: "Expired", color: "#94A3B8" },
  ];

  const statusBreakdown = statusMeta
    .map((m) => ({
      status: m.key,
      label: m.label,
      count: statusCounts[m.key] ?? 0,
      color: m.color,
    }))
    .filter((item) => item.count > 0);

  const revenueByCarType = Object.entries(carTypeAgg).map(([type, data]) => ({
    type,
    label: data.label,
    revenueTaka: Math.round(data.paisa / 100),
    trips: data.trips,
  }));

  const topRoutes = Array.from(routeAgg.entries())
    .map(([routeName, data]) => ({
      routeName,
      trips: data.trips,
      revenueTaka: Math.round(data.paisa / 100),
    }))
    .sort((a, b) => b.revenueTaka - a.revenueTaka)
    .slice(0, 5);

  return {
    kpis: {
      confirmedRevenuePaisa,
      estimatedIncomePaisa,
      avgTripValuePaisa,
      totalBookings: params.bookings.length,
      confirmedTrips,
      completedTrips,
      pendingHolds,
      activeCars: params.activeCars,
      totalCars: params.totalCars,
      activeDrivers: params.activeDrivers,
      refundedPaisa: params.refundedPaisa,
    },
    dailySeries,
    statusBreakdown,
    revenueByCarType,
    topRoutes,
  };
}
