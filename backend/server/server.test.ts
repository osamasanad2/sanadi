import { describe, expect, it } from "vitest";
import { RateLimiter, deterministicUuid, hashPassword, taxIdentifierDigest, verifyPassword } from "./auth";
import { computeInvoiceTotals, requireMinor, requireQuantityScaled } from "./validate";

describe("password auth", () => {
  it("hashes and verifies, rejecting wrong passwords", async () => {
    const hash = await hashPassword("correct horse battery staple");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(hash).not.toContain("correct horse");
    await expect(verifyPassword("correct horse battery staple", hash)).resolves.toBe(true);
    await expect(verifyPassword("wrong", hash)).resolves.toBe(false);
    await expect(verifyPassword("anything", null)).resolves.toBe(false);
  });
});

describe("tax identifier digest", () => {
  it("never exposes the identifier, only HMAC + last4", () => {
    const digest = taxIdentifierDigest("3000 0000-0000 003", "test-pepper-0123456789");
    expect(digest.last4).toBe("0003");
    expect(digest.hash).toHaveLength(64);
    expect(digest.hash).not.toContain("300000000000003");
    const other = taxIdentifierDigest("300000000000003", "different-pepper-012345");
    expect(other.hash).not.toBe(digest.hash);
  });
});

describe("invoice totals (integer minor units)", () => {
  it("computes exact totals with decimal quantities", () => {
    const totals = computeInvoiceTotals([
      { description: "a", quantityScaled: requireQuantityScaled("2.5", "q"), unitPriceMinor: 10000n, taxMinor: 3750n },
      { description: "b", quantityScaled: requireQuantityScaled(1, "q"), unitPriceMinor: 3333n, taxMinor: 500n },
    ]);
    expect(totals.subtotalMinor).toBe(28333n);
    expect(totals.taxMinor).toBe(4250n);
    expect(totals.totalMinor).toBe(32583n);
    expect(totals.lineTotalsMinor).toEqual([28750n, 3833n]);
  });
  it("rejects float money and bad quantities", () => {
    expect(() => requireMinor(10.5, "amount")).toThrow();
    expect(() => requireMinor(-1, "amount")).toThrow();
    expect(() => requireQuantityScaled("0", "q")).toThrow();
    expect(() => requireQuantityScaled("1.1234567", "q")).toThrow();
  });
});

describe("seed determinism + rate limiting", () => {
  it("derives stable UUIDs", () => {
    expect(deterministicUuid("tenant:pilot")).toBe(deterministicUuid("tenant:pilot"));
    expect(deterministicUuid("tenant:pilot")).toMatch(/^[0-9a-f-]{36}$/);
    expect(deterministicUuid("tenant:a")).not.toBe(deterministicUuid("tenant:b"));
  });
  it("blocks after the limit inside the window", () => {
    const limiter = new RateLimiter(3, 60_000);
    expect(limiter.allow("k", 0)).toBe(true);
    expect(limiter.allow("k", 1)).toBe(true);
    expect(limiter.allow("k", 2)).toBe(true);
    expect(limiter.allow("k", 3)).toBe(false);
    expect(limiter.allow("k", 61_000)).toBe(true);
  });
});
