import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateDistanceFarePaisa,
  calculateTripFareBreakdown,
  DEFAULT_DEPARTURE,
  DEFAULT_DESTINATION,
  estimateRoadDistanceKm,
} from "./bangladesh-places.ts";

describe("per-km & body-rent trip pricing engine", () => {
  it("estimates realistic road distance from Dhaka to Pakundia", () => {
    const km = estimateRoadDistanceKm(
      DEFAULT_DEPARTURE.lat,
      DEFAULT_DEPARTURE.lng,
      DEFAULT_DESTINATION.lat,
      DEFAULT_DESTINATION.lng
    );
    assert.ok(km >= 75 && km <= 130, `Expected 75-130km, got ${km}`);
  });

  it("calculates distance fare rounded to ৳10 and enforces minimum fare", () => {
    const fare = calculateDistanceFarePaisa({
      distanceKm: 108,
      perKmPaisa: 2800,
      minFarePaisa: 120000,
    });
    assert.equal(fare, 302000);

    const shortFare = calculateDistanceFarePaisa({
      distanceKm: 12,
      perKmPaisa: 2800,
      minFarePaisa: 120000,
    });
    assert.equal(shortFare, 120000);
  });

  it("adds 1 day car body rent on top of 1× distance for drop_off", () => {
    const res = calculateTripFareBreakdown({
      tripType: "drop_off",
      days: 1,
      distanceKm: 100,
      perKmPaisa: 2800, // ৳28/km -> ৳2,800
      bodyRentPaisa: 250000, // ৳2,500/day
      minFarePaisa: 120000,
    });
    assert.equal(res.days, 1);
    assert.equal(res.billableDistanceKm, 100);
    assert.equal(res.bodyRentTotalPaisa, 250000);
    assert.equal(res.distanceChargePaisa, 280000);
    assert.equal(res.totalPaisa, 530000); // ৳5,300
  });

  it("charges 2× distance + multi-day car body rent for round_trip_stay", () => {
    const res = calculateTripFareBreakdown({
      tripType: "round_trip_stay",
      days: 3,
      distanceKm: 100,
      perKmPaisa: 3800, // MPV ৳38/km -> 200 km = ৳7,600
      bodyRentPaisa: 350000, // MPV ৳3,500/day × 3 = ৳10,500
      minFarePaisa: 180000,
    });
    assert.equal(res.days, 3);
    assert.equal(res.billableDistanceKm, 200);
    assert.equal(res.bodyRentTotalPaisa, 1050000);
    assert.equal(res.distanceChargePaisa, 760000);
    assert.equal(res.totalPaisa, 1810000); // ৳18,100
  });

  it("charges strictly body fare only when guest covers fuel, driver cost & tolls (body_only)", () => {
    const suv = calculateTripFareBreakdown({
      tripType: "body_only",
      days: 2,
      distanceKm: 250, // ignored for body_only
      perKmPaisa: 5200,
      bodyRentPaisa: 550000, // SUV ৳5,500/day × 2 = ৳11,000
      minFarePaisa: 250000,
    });
    assert.equal(suv.days, 2);
    assert.equal(suv.billableDistanceKm, 0);
    assert.equal(suv.distanceChargePaisa, 0);
    assert.equal(suv.bodyRentTotalPaisa, 1100000);
    assert.equal(suv.totalPaisa, 1100000); // RT Rentals gets strictly ৳11,000 body fare
  });
});
