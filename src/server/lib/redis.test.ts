import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CACHE_KEYS } from "./redis.ts";

describe("redis cache key normalization", () => {
  it("normalizes geo search queries for high cache hit rate", () => {
    assert.equal(
      CACHE_KEYS.geoSearch("  Pakundia  "),
      CACHE_KEYS.geoSearch("pakundia")
    );
    assert.equal(
      CACHE_KEYS.geoSearch("Dhaka   City"),
      "rt:geo:search:v1:dhaka city"
    );
  });

  it("rounds geo coordinates to ~110m grid for reverse & route caching", () => {
    assert.equal(
      CACHE_KEYS.geoReverse(24.33164, 90.68032),
      "rt:geo:rev:v1:24.332:90.680"
    );
    assert.equal(
      CACHE_KEYS.geoRoute(23.79371, 90.40664, 24.33164, 90.68032),
      "rt:geo:route:v1:23.794,90.407:24.332,90.680"
    );
  });
});
