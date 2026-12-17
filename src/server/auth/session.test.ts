import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createSessionToken,
  hashOtp,
  normalizeBdPhone,
  parseSessionToken,
  verifyOtpHash,
} from "./crypto.ts";

describe("auth & session utilities", () => {
  it("normalizes Bangladesh phone formats to 11-digit local format", () => {
    assert.equal(normalizeBdPhone("+8801711-000000"), "01711000000");
    assert.equal(normalizeBdPhone("8801812345678"), "01812345678");
    assert.equal(normalizeBdPhone("01912345678"), "01912345678");
  });

  it("hashes and verifies OTP codes securely", () => {
    const hash = hashOtp("01700000000", "482910");
    assert.equal(verifyOtpHash("01700000000", "482910", hash), true);
    assert.equal(verifyOtpHash("01700000000", "000000", hash), false);
    assert.equal(verifyOtpHash("01700000001", "482910", hash), false);
  });

  it("creates, parses, and rejects tampered session tokens", () => {
    const token = createSessionToken("user-123");
    const parsed = parseSessionToken(token);
    assert.ok(parsed);
    assert.equal(parsed.uid, "user-123");

    const tampered = `${token.slice(0, -2)}xx`;
    assert.equal(parseSessionToken(tampered), null);
  });
});
