import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatCountdown, formatPaisa, toLocaleDigits } from "./format.ts";

describe("format utilities", () => {
  it("formats paisa into English BDT with South Asian grouping", () => {
    assert.equal(formatPaisa(450000, "en"), "৳4,500");
    assert.equal(formatPaisa(12500000, "en"), "৳1,25,000");
  });

  it("formats paisa into Bangla BDT with Bangla digits", () => {
    assert.equal(formatPaisa(450000, "bn"), "৳৪,৫০০");
  });

  it("formats countdown timers in both locales", () => {
    assert.equal(formatCountdown(900, "en"), "15:00");
    assert.equal(formatCountdown(900, "bn"), "১৫:০০");
    assert.equal(formatCountdown(-5, "en"), "00:00");
  });

  it("converts digits cleanly only for Bangla locale", () => {
    assert.equal(toLocaleDigits("2026-12-17", "en"), "2026-12-17");
    assert.equal(toLocaleDigits("2026-12-17", "bn"), "২০২৬-১২-১৭");
  });
});
