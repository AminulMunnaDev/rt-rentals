import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildAnalyticsSnapshot } from "./analytics.ts";

describe("admin business analytics aggregation", () => {
  it("computes confirmed revenue, estimated pipeline income, and car-type splits", () => {
    const now = new Date("2026-12-20T06:00:00.000Z");
    const snap = buildAnalyticsSnapshot({
      now,
      activeCars: 4,
      totalCars: 4,
      activeDrivers: 3,
      refundedPaisa: 220000,
      bookings: [
        {
          status: "confirmed",
          mode: "with_driver",
          pricePaisa: 450000,
          startAt: new Date("2026-12-20T03:00:00.000Z"),
          carType: "sedan",
          routeNameEn: "Dhaka Full-Day Package",
        },
        {
          status: "pending_payment",
          mode: "self_drive",
          pricePaisa: 880000,
          startAt: new Date("2026-12-20T04:00:00.000Z"),
          carType: "suv",
          routeNameEn: "Dhaka Full-Day Package",
        },
        {
          status: "cancelled",
          mode: "with_driver",
          pricePaisa: 220000,
          startAt: new Date("2026-12-19T04:00:00.000Z"),
          carType: "sedan",
          routeNameEn: "Airport Express",
        },
      ],
    });

    assert.equal(snap.kpis.confirmedRevenuePaisa, 450000);
    assert.equal(snap.kpis.estimatedIncomePaisa, 1330000);
    assert.equal(snap.kpis.confirmedTrips, 1);
    assert.equal(snap.kpis.pendingHolds, 1);
    assert.equal(snap.dailySeries.length, 30);

    const today = snap.dailySeries[snap.dailySeries.length - 1];
    assert.equal(today.confirmedTaka, 4500);
    assert.equal(today.estimatedTaka, 13300);
    assert.equal(today.withDriverTrips, 1);
    assert.equal(today.selfDriveTrips, 1);

    const suvRow = snap.revenueByCarType.find((r) => r.type === "suv");
    assert.equal(suvRow?.revenueTaka, 8800);
    assert.equal(snap.topRoutes[0]?.routeName, "Dhaka Full-Day Package");
  });
});
