import { describe, expect, it } from "vitest";
import { formatDate, formatMoney } from "@/i18n/format";

describe("locale formatting", () => {
  it("formats money with the requested currency", () => {
    expect(formatMoney(1250, "en", "SAR")).toContain("1,250");
    expect(formatMoney(1250, "ar", "SAR")).toContain("١٬٢٥٠");
  });

  it("formats date values in both supported locales", () => {
    expect(formatDate("2026-12-15T00:00:00Z", "en")).toContain("2026");
    expect(formatDate("2026-12-15T00:00:00Z", "ar")).not.toBe("");
  });
});
