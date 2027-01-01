import { describe, expect, it } from "vitest";
import { formatDate, formatMoney, formatNumber, formatToday } from "@/i18n/format";
import { demoInvoiceStatusCounts, demoInvoiceTotal, invoiceStatusOrder } from "@/data/demo";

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

  it("keeps weekday and date aligned in the requested time zone", () => {
    // 2027-01-01 22:30 UTC is already Saturday 2 January in Riyadh.
    const instant = new Date("2027-01-01T22:30:00Z");
    expect(formatToday(instant, "en", "Asia/Riyadh")).toContain("Saturday");
    expect(formatToday(instant, "en", "Asia/Riyadh")).toContain("2 January 2027");
    expect(formatToday(instant, "ar", "Asia/Riyadh")).not.toMatch(EASTERN_ARABIC_DIGITS);
  });

  it("keeps the seven synthetic invoice states summed to the total", () => {
    expect(invoiceStatusOrder).toHaveLength(7);
    expect(invoiceStatusOrder.reduce((sum, status) => sum + demoInvoiceStatusCounts[status], 0)).toBe(demoInvoiceTotal);
    expect(demoInvoiceTotal).toBe(1284);
  });

  it("formats date values with Western digits in both supported locales", () => {
    expect(formatDate("2026-12-15T00:00:00Z", "en")).toContain("2026");
    const arabic = formatDate("2026-12-15T00:00:00Z", "ar");
    expect(arabic).toContain("2026");
    expect(arabic).not.toMatch(EASTERN_ARABIC_DIGITS);
  });
});
