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
import {
  Banknote,
  CarFront,
  Database,
  Info,
  Route,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useLocale } from "next-intl";
import type { AppLocale } from "@/i18n/routing";
import type { AnalyticsSnapshot } from "@/server/services/analytics";
import { formatPaisa } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

type RangeDays = 7 | 14 | 30;

function formatTakaCompact(value: number): string {
  if (value >= 100000) return `৳${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `৳${Math.round(value / 1000)}k`;
  return `৳${value}`;
}

function buildSampleForecast(base: AnalyticsSnapshot): AnalyticsSnapshot {
  const pattern = [
    { c: 12500, e: 17000, wd: 2, sd: 1 },
    { c: 18400, e: 22900, wd: 3, sd: 1 },
    { c: 9500, e: 14000, wd: 2, sd: 0 },
    { c: 24200, e: 29800, wd: 3, sd: 2 },
    { c: 31500, e: 36500, wd: 4, sd: 2 },
    { c: 28900, e: 34200, wd: 4, sd: 1 },
    { c: 19600, e: 24800, wd: 3, sd: 1 },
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

  const confirmedTakaTotal = dailySeries.reduce((s, d) => s + d.confirmedTaka, 0);
  const estimatedTakaTotal = dailySeries.reduce((s, d) => s + d.estimatedTaka, 0);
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
      activeDrivers: Math.max(3, base.kpis.activeDrivers),
      refundedPaisa: 450000,
    },
    dailySeries,
    statusBreakdown: [
      { status: "completed", label: "Completed", count: 74, color: "#1B1F2A" },
      { status: "confirmed", label: "Confirmed", count: 24, color: "#0F9D8A" },
      { status: "ongoing", label: "On Trip", count: 6, color: "#2563EB" },
      { status: "pending_payment", label: "Held (Unpaid)", count: 4, color: "#FFC532" },
      { status: "cancelled", label: "Cancelled", count: 3, color: "#FF5A36" },
      { status: "expired", label: "Expired", count: 2, color: "#94A3B8" },
    ],
    revenueByCarType: [
      { type: "suv", label: "VIP SUV", revenueTaka: 248000, trips: 19 },
      { type: "mpv", label: "7-Seat MPV", revenueTaka: 196000, trips: 24 },
      { type: "sedan", label: "Sedan", revenueTaka: 168000, trips: 34 },
      { type: "crossover", label: "Crossover", revenueTaka: 142000, trips: 21 },
    ],
    topRoutes: [
      { routeName: "Dhaka → Chattogram (One-Way)", trips: 18, revenueTaka: 224000 },
      { routeName: "Dhaka Full-Day Package (10 hrs)", trips: 32, revenueTaka: 192000 },
      { routeName: "Dhaka → Sylhet (One-Way)", trips: 15, revenueTaka: 178000 },
      { routeName: "Hazrat Shahjalal Airport ↔ Dhaka City", trips: 38, revenueTaka: 114000 },
      { routeName: "Dhaka ↔ Padma Bridge & Mawa Day Trip", trips: 11, revenueTaka: 76000 },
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

  const slicedSeries = activeData.dailySeries.slice(-range);
  const periodConfirmedTaka = slicedSeries.reduce((s, d) => s + d.confirmedTaka, 0);
  const periodEstimatedTaka = slicedSeries.reduce((s, d) => s + d.estimatedTaka, 0);
  const periodDriverTrips = slicedSeries.reduce((s, d) => s + d.withDriverTrips, 0);
  const periodSelfTrips = slicedSeries.reduce((s, d) => s + d.selfDriveTrips, 0);
  const periodTotalTrips = periodDriverTrips + periodSelfTrips;

  const driverSharePct =
    periodTotalTrips > 0
      ? Math.round((periodDriverTrips / periodTotalTrips) * 100)
      : 0;
  const selfSharePct = periodTotalTrips > 0 ? 100 - driverSharePct : 0;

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
  const totalStatusCount = activeData.statusBreakdown.reduce(
    (sum, s) => sum + s.count,
    0
  );

  return (
    <div className="space-y-7">
      {/* Controls & Data Source Banner */}
      <div className="flex flex-col gap-4 rounded-3xl border border-border-warm bg-surface p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge tone={useSample ? "accent" : "secondary"}>
              {useSample ? (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {useSample ? "Sample Forecast Preview" : "Live PostgreSQL Metrics"}
            </Badge>
            <span className="text-xs font-semibold text-ink-muted">
              Showing last {range} days (Asia/Dhaka)
            </span>
          </div>
          {liveAnalytics.kpis.totalBookings === 0 && useSample && (
            <p className="text-xs leading-relaxed text-ink-muted">
              No real bookings in the database yet—switch to{" "}
              <strong className="text-ink">Live DB</strong> anytime once customers start booking.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Live vs Sample Switch */}
          <div className="inline-flex rounded-2xl border border-border-warm bg-surface-warm p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setUseSample(false)}
              className={cn(
                "rounded-xl px-3.5 py-2 transition-all cursor-pointer",
                !useSample
                  ? "bg-surface text-ink shadow-2xs"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              Live DB
            </button>
            <button
              type="button"
              onClick={() => setUseSample(true)}
              className={cn(
                "rounded-xl px-3.5 py-2 transition-all cursor-pointer",
                useSample
                  ? "bg-surface text-ink shadow-2xs"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              Sample Preview
            </button>
          </div>

          {/* Date Range Switch */}
          <div className="inline-flex rounded-2xl border border-border-warm bg-surface-warm p-1 text-xs font-bold">
            {([7, 14, 30] as RangeDays[]).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setRange(days)}
                className={cn(
                  "rounded-xl px-3 py-2 transition-all cursor-pointer",
                  range === days
                    ? "bg-ink text-white shadow-2xs"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                {days}D
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Executive Financial KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-subtle">
              Confirmed Income
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-secondary-soft text-secondary">
              <Banknote className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-ink sm:text-[1.7rem]">
            {formatPaisa(activeData.kpis.confirmedRevenuePaisa, locale)}
          </p>
          <p className="mt-1.5 text-xs font-semibold text-secondary">
            Already paid • {activeData.kpis.confirmedTrips} confirmed trips
          </p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-subtle">
              Estimated Income
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <TrendingUp className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-ink sm:text-[1.7rem]">
            {formatPaisa(activeData.kpis.estimatedIncomePaisa, locale)}
          </p>
          <p className="mt-1.5 text-xs font-medium text-ink-muted">
            Confirmed + {activeData.kpis.pendingHolds} active checkout holds
          </p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-subtle">
              Avg Fare / Trip
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent-soft text-ink">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-ink sm:text-[1.7rem]">
            {formatPaisa(activeData.kpis.avgTripValuePaisa, locale)}
          </p>
          <p className="mt-1.5 text-xs font-medium text-ink-muted">
            {activeData.kpis.completedTrips} completed trips so far
          </p>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-subtle">
              Fleet Ready
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-surface-warm text-ink">
              <CarFront className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-ink sm:text-[1.7rem]">
            {activeData.kpis.activeCars} / {activeData.kpis.totalCars}
          </p>
          <p className="mt-1.5 text-xs font-medium text-ink-muted">
            {activeData.kpis.activeDrivers} drivers • Refunded{" "}
            {formatPaisa(activeData.kpis.refundedPaisa, locale)}
          </p>
        </Card>
      </div>

      {/* Chart 1: Estimated Income vs Confirmed Revenue */}
      <Card className="p-6 sm:p-7">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-ink">
              Estimated Income vs Confirmed Revenue (BDT)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted sm:text-sm">
              Compare money already collected (teal) against total expected income including pending holds (orange).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="secondary">
              {range}D Collected: ৳{periodConfirmedTaka.toLocaleString("en-IN")}
            </Badge>
            <Badge tone="primary">
              {collectionRatePct}% Collection Rate
            </Badge>
          </div>
        </div>

        {/* Plain-English Chart Guide */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-warm/80 bg-surface-warm/70 px-4 py-3 text-xs text-ink-muted">
          <span className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              <strong className="text-ink">How to read:</strong> Hover any date to inspect exact Taka totals. A wide gap between orange and teal means unpaid holds are still waiting in checkout.
            </span>
          </span>
          <div className="flex items-center gap-4 font-bold text-ink">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" />
              Estimated
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-secondary" />
              Confirmed
            </span>
          </div>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={slicedSeries}
              margin={{ top: 14, right: 18, left: 6, bottom: 8 }}
            >
              <defs>
                <linearGradient id="estimatedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF5A36" stopOpacity={0.26} />
                  <stop offset="95%" stopColor="#FF5A36" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="confirmedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0F9D8A" stopOpacity={0.34} />
                  <stop offset="95%" stopColor="#0F9D8A" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="4 4"
                stroke="#E9E0D2"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#555E71" }}
                axisLine={false}
                tickLine={false}
                dy={8}
              />
              <YAxis
                tickFormatter={formatTakaCompact}
                tick={{ fontSize: 11, fill: "#555E71" }}
                axisLine={false}
                tickLine={false}
                width={58}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #E9E0D2",
                  borderRadius: "16px",
                  padding: "10px 14px",
                  boxShadow: "0 14px 32px -12px rgba(27,31,42,0.2)",
                  fontSize: "12px",
                  fontWeight: 600,
                }}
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
                stroke="#FF5A36"
                strokeWidth={2.5}
                fill="url(#estimatedFill)"
              />
              <Area
                type="monotone"
                dataKey="confirmedTaka"
                stroke="#0F9D8A"
                strokeWidth={2.5}
                fill="url(#confirmedFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Row 2: Daily Trips Stacked Bar + Booking Status Donut */}
      <div className="grid gap-7 xl:grid-cols-12">
        <Card className="p-6 sm:p-7 xl:col-span-7">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-ink sm:text-lg">
                Daily Trips by Rental Mode
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Shows whether customers prefer chauffeur-driven trips or self-drive rentals each day.
              </p>
            </div>
            <Badge tone="neutral">
              {driverSharePct}% Driver • {selfSharePct}% Self-Drive
            </Badge>
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-4 text-xs font-bold text-ink">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-secondary" />
              With Driver ({periodDriverTrips})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" />
              Self-Drive ({periodSelfTrips})
            </span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={slicedSeries}
                margin={{ top: 10, right: 12, left: -10, bottom: 8 }}
              >
                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke="#E9E0D2"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#555E71" }}
                  axisLine={false}
                  tickLine={false}
                  dy={8}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#555E71" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E9E0D2",
                    borderRadius: "14px",
                    padding: "10px 14px",
                    fontSize: "12px",
                    fontWeight: 600,
                  }}
                />
                <Bar
                  dataKey="withDriverTrips"
                  name="With Driver Trips"
                  stackId="trips"
                  fill="#0F9D8A"
                  radius={[0, 0, 4, 4]}
                />
                <Bar
                  dataKey="selfDriveTrips"
                  name="Self-Drive Trips"
                  stackId="trips"
                  fill="#FF5A36"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-6 sm:p-7 xl:col-span-5">
          <div className="mb-4">
            <h2 className="text-base font-bold text-ink sm:text-lg">
              Booking Status Breakdown
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Track trip health at a glance—spot high cancellations or unpaid expired holds early.
            </p>
          </div>

          {activeData.statusBreakdown.length === 0 ? (
            <div className="flex h-60 items-center justify-center rounded-2xl bg-surface-warm/60 p-6 text-center text-xs font-semibold text-ink-muted">
              No live bookings recorded yet. Toggle Sample Preview above to preview this chart.
            </div>
          ) : (
            <div className="grid items-center gap-5 sm:grid-cols-2">
              <div className="relative h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={activeData.statusBreakdown}
                      dataKey="count"
                      nameKey="label"
                      innerRadius={56}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {activeData.statusBreakdown.map((entry) => (
                        <Cell key={entry.status} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        border: "1px solid #E9E0D2",
                        borderRadius: "12px",
                        padding: "8px 12px",
                        fontSize: "12px",
                        fontWeight: 600,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold tabular-nums text-ink">
                    {totalStatusCount}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-ink-subtle">
                    Bookings
                  </span>
                </div>
              </div>

              <ul className="space-y-2 text-xs">
                {activeData.statusBreakdown.map((item) => {
                  const pct =
                    totalStatusCount > 0
                      ? Math.round((item.count / totalStatusCount) * 100)
                      : 0;
                  return (
                    <li
                      key={item.status}
                      className="flex items-center justify-between gap-2 rounded-xl bg-surface-warm/75 px-3 py-2"
                    >
                      <span className="flex items-center gap-2 font-semibold text-ink">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.label}
                      </span>
                      <span className="font-bold tabular-nums text-ink">
                        {item.count}{" "}
                        <span className="font-medium text-ink-muted">
                          ({pct}%)
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </Card>
      </div>

      {/* Row 3: Vehicle Class Revenue + Top Fixed-Price Routes */}
      <div className="grid gap-7 xl:grid-cols-12">
        <Card className="p-6 sm:p-7 xl:col-span-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-ink sm:text-lg">
                Income by Vehicle Class (BDT)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Identify which car type brings the highest revenue so you know what to expand next.
              </p>
            </div>
            {topCarClass && topCarClass.revenueTaka > 0 && (
              <Badge tone="accent">Top Earner: {topCarClass.label}</Badge>
            )}
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={activeData.revenueByCarType}
                margin={{ top: 10, right: 16, left: 6, bottom: 8 }}
              >
                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke="#E9E0D2"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#555E71" }}
                  axisLine={false}
                  tickLine={false}
                  dy={8}
                />
                <YAxis
                  tickFormatter={formatTakaCompact}
                  tick={{ fontSize: 11, fill: "#555E71" }}
                  axisLine={false}
                  tickLine={false}
                  width={58}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E9E0D2",
                    borderRadius: "14px",
                    padding: "10px 14px",
                    fontSize: "12px",
                    fontWeight: 600,
                  }}
                  formatter={(value) => [
                    `৳${Number(value).toLocaleString("en-IN")}`,
                    "Total Income",
                  ]}
                />
                <Bar dataKey="revenueTaka" radius={[10, 10, 0, 0]}>
                  {activeData.revenueByCarType.map((entry, idx) => (
                    <Cell
                      key={entry.type}
                      fill={
                        idx === 0
                          ? "#FF5A36"
                          : idx === 1
                          ? "#0F9D8A"
                          : idx === 2
                          ? "#FFC532"
                          : "#1B1F2A"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 sm:p-7 xl:col-span-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-ink sm:text-lg">
                <Route className="h-4 w-4 text-primary" aria-hidden="true" />
                Top Fixed-Price Routes
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Your highest-earning corridors ranked by total fare and trip count.
              </p>
            </div>
            {activeData.topRoutes[0] && (
              <Badge tone="secondary">#1 Most Profitable</Badge>
            )}
          </div>

          {activeData.topRoutes.length === 0 ? (
            <div className="flex h-56 items-center justify-center rounded-2xl bg-surface-warm/60 p-6 text-center text-xs font-semibold text-ink-muted">
              No route earnings recorded yet.
            </div>
          ) : (
            <div className="space-y-4">
              {activeData.topRoutes.map((route, index) => {
                const widthPct = Math.max(
                  10,
                  Math.round((route.revenueTaka / maxRouteRev) * 100)
                );
                return (
                  <div
                    key={route.routeName}
                    className="space-y-2 rounded-2xl bg-surface-warm/50 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                      <span className="truncate font-bold text-ink">
                        <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[10px] text-white">
                          {index + 1}
                        </span>
                        {route.routeName}
                      </span>
                      <span className="shrink-0 font-bold tabular-nums text-ink">
                        ৳{route.revenueTaka.toLocaleString("en-IN")}{" "}
                        <span className="text-xs font-medium text-ink-muted">
                          ({route.trips} trips)
                        </span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-500"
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
