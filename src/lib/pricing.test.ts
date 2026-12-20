import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateDistanceFarePaisa,
  DEFAULT_DEPARTURE,
  DEFAULT_DESTINATION,
  estimateRoadDistanceKm,
} from "./bangladesh-places.ts";

describe("per-km distance pricing engine", () => {
  it("estimates realistic road distance from Dhaka to Pakundia", () => {
    const km = estimateRoadDistanceKm(
      DEFAULT_DEPARTURE.lat,
      DEFAULT_DEPARTURE.lng,
      DEFAULT_DESTINATION.lat,
      DEFAULT_DESTINATION.lng
    );
    assert.ok(km >= 75 && km <= 130, `Expected 75-130km, got ${km}`);
  });

  it("calculates fare strictly by distance × per-km rate rounded to ৳10", () => {
    const fare = calculateDistanceFarePaisa({
      distanceKm: 108,
      perKmPaisa: 2800, // ৳28/km
      minFarePaisa: 120000,
    });
    // 108 * 28 = 3024 -> rounded to nearest 10 -> 3020 BDT (302000 paisa)
    assert.equal(fare, 302000);
  });

  it("enforces minimum fare for short distances", () => {
    const fare = calculateDistanceFarePaisa({
      distanceKm: 12,
      perKmPaisa: 2800,
      minFarePaisa: 120000,
    });
    assert.equal(fare, 120000);
  });
});
