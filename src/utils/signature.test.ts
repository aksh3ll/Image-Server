import { createHmac } from "crypto";
import { expect, it } from "vitest";
import { verifySignature } from "./signature";

const SECRET = "test-secret";
const URL = "https://example.com/image.jpg";
const VALIDITY = 300;

function makeSign(url: string, ts: string): string {
  return createHmac("sha256", SECRET).update(`${url}:${ts}`).digest("hex");
}

function nowTs(): string {
  return String(Math.floor(Date.now() / 1000));
}

it("verifySignature should return valid for a correct signature", () => {
  const ts = nowTs();
  const sign = makeSign(URL, ts);
  const result = verifySignature(URL, ts, sign, SECRET, VALIDITY);
  expect(result).toEqual({ valid: true });
});

it("verifySignature should return invalid_signature for a wrong signature", () => {
  const ts = nowTs();
  const sign = makeSign(URL, ts).replace(/[0-9a-f]/, "0");
  const result = verifySignature(URL, ts, sign, SECRET, VALIDITY);
  expect(result.valid).toBe(false);
  expect(result.reason).toBe("invalid_signature");
});

it("verifySignature should return invalid_signature for a wrong secret", () => {
  const ts = nowTs();
  const sign = createHmac("sha256", "wrong-secret").update(`${URL}:${ts}`).digest("hex");
  const result = verifySignature(URL, ts, sign, SECRET, VALIDITY);
  expect(result.valid).toBe(false);
  expect(result.reason).toBe("invalid_signature");
});

it("verifySignature should return expired for an old timestamp", () => {
  const ts = String(Math.floor(Date.now() / 1000) - 400);
  const sign = makeSign(URL, ts);
  const result = verifySignature(URL, ts, sign, SECRET, VALIDITY);
  expect(result.valid).toBe(false);
  expect(result.reason).toBe("expired");
});

it("verifySignature should return expired for a future timestamp beyond validity", () => {
  const ts = String(Math.floor(Date.now() / 1000) + 400);
  const sign = makeSign(URL, ts);
  const result = verifySignature(URL, ts, sign, SECRET, VALIDITY);
  expect(result.valid).toBe(false);
  expect(result.reason).toBe("expired");
});

it("verifySignature should return invalid_timestamp for a non-numeric timestamp", () => {
  const result = verifySignature(URL, "not-a-number", "somesign", SECRET, VALIDITY);
  expect(result.valid).toBe(false);
  expect(result.reason).toBe("invalid_timestamp");
});

it("verifySignature should return invalid_signature for a signature of wrong length", () => {
  const ts = nowTs();
  const result = verifySignature(URL, ts, "deadbeef", SECRET, VALIDITY);
  expect(result.valid).toBe(false);
  expect(result.reason).toBe("invalid_signature");
});
