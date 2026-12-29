"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Database, Info, Route, Sparkles } from "lucide-react";
import { useLocale } from "next-intl";
import type { AppLocale } from "@/i18n/routing";
import type { AnalyticsSnapshot } from "@/server/services/analytics";
import { formatPaisa } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

type RangeDays = 7 | 14 | 30;

const LIGHT_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: "#FDFCFA",
  border: "1px solid #DDD7CB",
  borderRadius: "10px",
  padding: "10px 14px",
  boxShadow: "0 8px 24px -10px rgba(23, 22, 20, 0.16)",
  color: "#171614",
  fontSize: "12px",
  fontWeight: 600,
};

function formatTakaCompact(value: number): string {
  if (value >= 100000) return `৳${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `৳${Math.round(value / 1000)}k`;
  return `৳${value}`;
}

function normalizeStatusColorForLight(status: string, fallback: string): string {
  switch (status) {
    case "completed":
      return "#171614";
    case "confirmed":
      return "#146C5E";
    case "ongoing":
      return "#2563EB";
    case "pending_payment":
      return "#B4690E";
    case "cancelled":
      return "#D94E1F";
    case "expired":
      return "#9C968B";
    default:
      return fallback;
  }
}

function buildSampleForecast(base: AnalyticsSnapshot): AnalyticsSnapshot {
  const pattern = [
    { c: 12500, e: 17000, wd: 3, sd: 0 },
    { c: 18400, e: 22900, wd: 4, sd: 0 },
    { c: 9500, e: 14000, wd: 2, sd: 0 },
    { c: 24200, e: 29800, wd: 5, sd: 0 },
    { c: 31500, e: 36500, wd: 6, sd: 0 },
    { c: 28900, e: 34200, wd: 5, sd: 0 },
    { c: 19600, e: 24800, wd: 4, sd: 0 },
  ];

  const dailySeries = base.dailySeries.map((day, idx) => {
    const p = pattern[idx % pattern.length];
    const bump = 1 + (idx % 4) * 0.08;
    return {
      ...day,
      confirmedTaka: Math.round(p.c * bump),
      estimatedTaka: Math.round(p.e * bump),
      withDriverTrips: p.wd,
      selfDriveTrips: p.sd,
    };
  });

  const confirmedTakaTotal = dailySeries.reduce(
    (s, d) => s + d.confirmedTaka,
    0
  );
  const estimatedTakaTotal = dailySeries.reduce(
    (s, d) => s + d.estimatedTaka,
    0
  );
  const tripsTotal = dailySeries.reduce(
    (s, d) => s + d.withDriverTrips + d.selfDriveTrips,
    0
  );

  return {
    kpis: {
      confirmedRevenuePaisa: confirmedTakaTotal * 100,
      estimatedIncomePaisa: estimatedTakaTotal * 100,
      avgTripValuePaisa: Math.round(
        (confirmedTakaTotal / Math.max(1, tripsTotal)) * 100
      ),
      totalBookings: tripsTotal + 9,
      confirmedTrips: tripsTotal,
      completedTrips: Math.round(tripsTotal * 0.72),
      pendingHolds: 4,
      activeCars: Math.max(4, base.kpis.activeCars),
      totalCars: Math.max(4, base.kpis.totalCars),
      activeDrivers: Math.max(4, base.kpis.activeDrivers),
      refundedPaisa: 450000,
    },
    dailySeries,
    statusBreakdown: [
      { status: "completed", label: "Completed", count: 74, color: "#171614" },
      { status: "confirmed", label: "Confirmed", count: 24, color: "#146C5E" },
      { status: "ongoing", label: "On Trip", count: 6, color: "#2563EB" },
      { status: "pending_payment", label: "Held (Unpaid)", count: 4, color: "#B4690E" },
      { status: "cancelled", label: "Cancelled", count: 3, color: "#D94E1F" },
      { status: "expired", label: "Expired", count: 2, color: "#9C968B" },
    ],
    revenueByCarType: [
      { type: "suv", label: "VIP SUV", revenueTaka: 248000, trips: 19 },
      { type: "mpv", label: "7-Seat MPV", revenueTaka: 196000, trips: 24 },
      { type: "sedan", label: "Sedan", revenueTaka: 168000, trips: 34 },
      { type: "crossover", label: "Crossover", revenueTaka: 142000, trips: 21 },
    ],
    topRoutes: [
      { routeName: "Dhaka to Pakundia, Kishoreganj", trips: 24, revenueTaka: 168000 },
      { routeName: "Dhaka to Chattogram", trips: 18, revenueTaka: 224000 },
      { routeName: "Dhaka to Sylhet", trips: 15, revenueTaka: 178000 },
      { routeName: "Hazrat Shahjalal Airport to Dhaka City", trips: 38, revenueTaka: 114000 },
      { routeName: "Dhaka to Mawa / Padma Bridge", trips: 11, revenueTaka: 76000 },
    ],
  };
}

export function AdminAnalyticsView({
  liveAnalytics,
}: {
  liveAnalytics: AnalyticsSnapshot;
}) {
  const locale = useLocale() as AppLocale;
  const [range, setRange] = React.useState<RangeDays>(14);
  const [useSample, setUseSample] = React.useState(
    liveAnalytics.kpis.totalBookings === 0
  );

  const activeData = React.useMemo(
    () => (useSample ? buildSampleForecast(liveAnalytics) : liveAnalytics),
    [liveAnalytics, useSample]
  );

  const statusBreakdown = activeData.statusBreakdown.map((item) => ({
    ...item,
    color: normalizeStatusColorForLight(item.status, item.color),
  }));

  const slicedSeries = activeData.dailySeries.slice(-range);
  const periodConfirmedTaka = slicedSeries.reduce(
    (s, d) => s + d.confirmedTaka,
    0
  );
  const periodEstimatedTaka = slicedSeries.reduce(
    (s, d) => s + d.estimatedTaka,
    0
  );
  const periodTotalTrips = slicedSeries.reduce(
    (s, d) => s + d.withDriverTrips + d.selfDriveTrips,
    0
  );
  const avgDailyTrips = (
    periodTotalTrips / Math.max(1, slicedSeries.length)
  ).toFixed(1);

  const collectionRatePct =
    periodEstimatedTaka > 0
      ? Math.round((periodConfirmedTaka / periodEstimatedTaka) * 100)
      : 0;

  const topCarClass = [...activeData.revenueByCarType].sort(
    (a, b) => b.revenueTaka - a.revenueTaka
  )[0];
  const maxRouteRev = Math.max(
    1,
    ...activeData.topRoutes.map((r) => r.revenueTaka)
  );
  const totalStatusCount = statusBreakdown.reduce((sum, s) => sum + s.count, 0);
  const healthyStatusesCount = statusBreakdown
    .filter(
      (s) =>
        s.status === "confirmed" ||
        s.status === "ongoing" ||
        s.status === "completed"
    )
    .reduce((sum, s) => sum + s.count, 0);
  const successRatePct =
    totalStatusCount > 0
      ? Math.round((healthyStatusesCount / totalStatusCount) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Toolbar: Data Source & Window Controls */}
      <div className="exec-panel flex flex-col gap-3 rounded-2xl px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={useSample ? "accent" : "secondary"}>
            {useSample ? (
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Database className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>{useSample ? "Sample forecast" : "Live PostgreSQL"}</span>
          </Badge>
          <span className="text-xs text-ink-muted">
            Last {range} days, Asia/Dhaka (BST)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-surface-warm p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setUseSample(false)}
              className={cn(
                "cursor-pointer rounded-md px-3 py-1 transition-colors duration-150",
                !useSample
                  ? "bg-surface font-semibold text-ink"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              Live DB
            </button>
            <button
              type="button"
              onClick={() => setUseSample(true)}
              className={cn(
                "cursor-pointer rounded-md px-3 py-1 transition-colors duration-150",
                useSample
                  ? "bg-surface font-semibold text-ink"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              Sample
            </button>
          </div>

          <div className="inline-flex rounded-lg bg-surface-warm p-1 text-xs font-medium">
            {([7, 14, 30] as RangeDays[]).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setRange(days)}
                className={cn(
                  "cursor-pointer rounded-md px-2.5 py-1 transition-colors duration-150",
                  range === days
                    ? "bg-charcoal font-semibold text-charcoal-ink"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                {days}D
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Executive KPI Strip (numbers first, no decorative stat icons) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-medium text-ink-subtle">Confirmed income</p>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-ink">
            {formatPaisa(activeData.kpis.confirmedRevenuePaisa, locale)}
          </p>
          <p className="mt-1 text-xs font-medium text-secondary">
            {activeData.kpis.confirmedTrips} paid trips
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium text-ink-subtle">Estimated pipeline</p>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-ink">
            {formatPaisa(activeData.kpis.estimatedIncomePaisa, locale)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Includes {activeData.kpis.pendingHolds} active holds
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium text-ink-subtle">Avg fare per trip</p>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-ink">
            {formatPaisa(activeData.kpis.avgTripValuePaisa, locale)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {activeData.kpis.completedTrips} completed trips
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium text-ink-subtle">Active fleet</p>
          <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight text-ink">
            {activeData.kpis.activeCars} / {activeData.kpis.totalCars}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {activeData.kpis.activeDrivers} drivers, refunded{" "}
            {formatPaisa(activeData.kpis.refundedPaisa, locale)}
          </p>
        </Card>
      </div>

      {/* Chart 1: Revenue Trend */}
      <Card className="p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-ink sm:text-lg">
              Estimated income vs confirmed revenue (BDT)
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Money collected (emerald) compared with expected pipeline including holds (orange).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="secondary">
              {range}D collected: ৳{periodConfirmedTaka.toLocaleString("en-IN")}
            </Badge>
            <Badge tone="primary">{collectionRatePct}% collection rate</Badge>
          </div>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-warm px-4 py-2.5 text-xs text-ink-muted">
          <span className="flex items-center gap-2">
            <Info className="h-3.5 w-3.5 shrink-0 text-primary-text" strokeWidth={1.5} aria-hidden="true" />
            <span>
              Hover any date for exact Taka totals. A gap between orange and emerald indicates unpaid checkout holds.
            </span>
          </span>
          <div className="flex shrink-0 items-center gap-4 font-semibold text-ink">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" />
              Estimated
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-full bg-secondary" />
              Confirmed
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={slicedSeries}
              margin={{ top: 10, right: 14, left: 4, bottom: 6 }}
            >
              <defs>
                <linearGradient id="estimatedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#D94E1F" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#D94E1F" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="confirmedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#146C5E" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#146C5E" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#DDD7CB"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#756F65" }}
                axisLine={false}
                tickLine={false}
                dy={8}
              />
              <YAxis
                tickFormatter={formatTakaCompact}
                tick={{ fontSize: 11, fill: "#756F65" }}
                axisLine={false}
                tickLine={false}
                width={54}
              />
              <Tooltip
                contentStyle={LIGHT_TOOLTIP_STYLE}
                formatter={(value, name) => [
                  `৳${Number(value).toLocaleString("en-IN")}`,
                  name === "estimatedTaka"
                    ? "Estimated Pipeline"
                    : "Confirmed Revenue",
                ]}
              />
              <Area
                type="monotone"
                dataKey="estimatedTaka"
                stroke="#D94E1F"
                strokeWidth={2}
                fill="url(#estimatedFill)"
              />
              <Area
                type="monotone"
                dataKey="confirmedTaka"
                stroke="#146C5E"
                strokeWidth={2}
                fill="url(#confirmedFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Row 2: Daily Chauffeur Trips + Booking Status Breakdown */}
      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="flex flex-col p-6 xl:col-span-7">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-ink">
                Daily chauffeur trips
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Daily volume of confirmed and active chauffeur-driven rentals.
              </p>
            </div>
            <Badge tone="secondary">
              {periodTotalTrips} trips ({avgDailyTrips}/day)
            </Badge>
          </div>

          <div className="min-h-[280px] w-full flex-1">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={slicedSeries}
                margin={{ top: 10, right: 8, left: -16, bottom: 6 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#DDD7CB"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#756F65" }}
                  axisLine={false}
                  tickLine={false}
                  dy={8}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#756F65" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "#EFECE4" }}
                  contentStyle={LIGHT_TOOLTIP_STYLE}
                />
                <Bar
                  dataKey="withDriverTrips"
                  name="Chauffeur Trips"
                  fill="#146C5E"
                  maxBarSize={28}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Booking Status Breakdown */}
        <Card className="flex flex-col p-6 xl:col-span-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-ink">
                Booking status breakdown
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Distribution across all recorded bookings.
              </p>
            </div>
            {totalStatusCount > 0 && (
              <Badge tone="neutral">{successRatePct}% active/done</Badge>
            )}
          </div>

          {statusBreakdown.length === 0 ? (
            <div className="flex min-h-[240px] flex-1 items-center justify-center rounded-xl bg-surface-warm p-6 text-center text-xs text-ink-muted">
              No live bookings recorded yet. Switch to Sample above to preview.
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-between gap-5">
              <div className="relative mx-auto h-44 w-44 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusBreakdown}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={54}
                      outerRadius={78}
                      paddingAngle={3}
                      strokeWidth={0}
                    >
                      {statusBreakdown.map((entry) => (
                        <Cell key={entry.status} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={LIGHT_TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold tabular-nums leading-none text-ink">
                    {totalStatusCount}
                  </span>
                  <span className="mt-1 text-xs text-ink-subtle">Total</span>
                </div>
              </div>

              <div className="divide-y divide-border-warm rounded-xl bg-surface-warm">
                {statusBreakdown.map((item) => {
                  const pct =
                    totalStatusCount > 0
                      ? Math.round((item.count / totalStatusCount) * 100)
                      : 0;
                  return (
                    <div
                      key={item.status}
                      className="flex items-center gap-3 px-3.5 py-2.5 text-xs"
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="min-w-0 flex-1 truncate font-medium text-ink">
                        {item.label}
                      </span>
                      <div className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-surface sm:block">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(4, pct)}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                      <span className="shrink-0 whitespace-nowrap font-semibold tabular-nums text-ink">
                        {item.count}
                        <span className="ml-1.5 font-normal text-ink-muted">
                          ({pct}%)
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Row 3: Vehicle Class Revenue + Top Trip Corridors */}
      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="p-6 xl:col-span-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-ink">
                Income by vehicle class (BDT)
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Revenue earned per vehicle category across confirmed trips.
              </p>
            </div>
            {topCarClass && topCarClass.revenueTaka > 0 && (
              <Badge tone="primary">Top: {topCarClass.label}</Badge>
            )}
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={activeData.revenueByCarType}
                margin={{ top: 10, right: 12, left: 4, bottom: 6 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#DDD7CB"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#756F65" }}
                  axisLine={false}
                  tickLine={false}
                  dy={8}
                />
                <YAxis
                  tickFormatter={formatTakaCompact}
                  tick={{ fontSize: 11, fill: "#756F65" }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                />
                <Tooltip
                  cursor={{ fill: "#EFECE4" }}
                  contentStyle={LIGHT_TOOLTIP_STYLE}
                  formatter={(value) => [
                    `৳${Number(value).toLocaleString("en-IN")}`,
                    "Total Income",
                  ]}
                />
                <Bar
                  dataKey="revenueTaka"
                  maxBarSize={40}
                  radius={[6, 6, 0, 0]}
                >
                  {activeData.revenueByCarType.map((entry, idx) => (
                    <Cell
                      key={entry.type}
                      fill={
                        idx === 0
                          ? "#D94E1F"
                          : idx === 1
                          ? "#146C5E"
                          : idx === 2
                          ? "#B4690E"
                          : "#171614"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 xl:col-span-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <Route className="h-4 w-4 text-primary-text" strokeWidth={1.5} aria-hidden="true" />
                <span>Top trip corridors</span>
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Highest-earning routes ranked by fare revenue and trip count.
              </p>
            </div>
            {activeData.topRoutes[0] && (
              <Badge tone="secondary">
                Top {activeData.topRoutes.length} routes
              </Badge>
            )}
          </div>

          {activeData.topRoutes.length === 0 ? (
            <div className="flex h-52 items-center justify-center rounded-xl bg-surface-warm p-6 text-center text-xs text-ink-muted">
              No route earnings recorded yet.
            </div>
          ) : (
            <div className="space-y-3">
              {activeData.topRoutes.map((route, index) => {
                const widthPct = Math.max(
                  8,
                  Math.round((route.revenueTaka / maxRouteRev) * 100)
                );
                return (
                  <div
                    key={route.routeName}
                    className="space-y-2 rounded-xl bg-surface-warm px-4 py-3"
                  >
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="flex min-w-0 items-center gap-2 font-semibold text-ink">
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-charcoal text-[11px] font-semibold tabular-nums text-charcoal-ink">
                          {index + 1}
                        </span>
                        <span className="truncate">{route.routeName}</span>
                      </span>
                      <span className="shrink-0 whitespace-nowrap font-semibold tabular-nums text-ink">
                        ৳{route.revenueTaka.toLocaleString("en-IN")}
                        <span className="ml-1.5 font-normal text-ink-muted">
                          ({route.trips} trips)
                        </span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full rounded-full bg-primary transition-[width] duration-500"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
