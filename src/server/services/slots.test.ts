import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildSlotTimestamps, parseDhakaDateTime } from "./slots.ts";

describe("slot generation utilities", () => {
  it("parses Asia/Dhaka date & time into exact UTC timestamp", () => {
    const dt = parseDhakaDateTime("2026-12-20", "09:00");
    assert.equal(dt.toISOString(), "2026-12-20T03:00:00.000Z");
  });

  it("generates 30-min slots including 60-min turnaround buffer", () => {
    const startAt = parseDhakaDateTime("2026-12-20", "09:00");
    // 180 min trip (6 slots) + 60 min buffer (2 slots) = 8 slots
    const { endAt, slots } = buildSlotTimestamps(startAt, 180, 60);
    assert.equal(endAt.toISOString(), "2026-12-20T06:00:00.000Z");
    assert.equal(slots.length, 8);
    assert.equal(slots[0].toISOString(), "2026-12-20T03:00:00.000Z");
    assert.equal(slots[7].toISOString(), "2026-12-20T06:30:00.000Z");
  });
});
