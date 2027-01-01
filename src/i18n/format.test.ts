import { describe, expect, it } from "vitest";
import { formatDate, formatMoney, formatNumber } from "@/i18n/format";

const EASTERN_ARABIC_DIGITS = /[٠-٩]/;

describe("locale formatting", () => {
  it("formats money with Western digits and thousand separators in both locales", () => {
    expect(formatMoney(1250, "en", "SAR")).toContain("1,250");
    const arabic = formatMoney(18400, "ar", "SAR");
    expect(arabic).toContain("18,400");
    expect(arabic).not.toMatch(EASTERN_ARABIC_DIGITS);
  });

  it("formats plain numbers with thousand separators and Western digits", () => {
    expect(formatNumber(1284, "ar")).toBe("1,284");
    expect(formatNumber(1284, "en")).toBe("1,284");
  });

  it("formats date values with Western digits in both supported locales", () => {
    expect(formatDate("2026-12-15T00:00:00Z", "en")).toContain("2026");
    const arabic = formatDate("2026-12-15T00:00:00Z", "ar");
    expect(arabic).toContain("2026");
    expect(arabic).not.toMatch(EASTERN_ARABIC_DIGITS);
  });
});
