import { describe, expect, it } from "vitest";
import { cartTotals, claimSummary, expiryState, feeBalance, isSectorRouteRelevant, nextStatus, projectClaim, relevantSectorRoutes, stockState } from "./sector-logic";

describe("sector modules", () => {
  it("tailors routes by onboarding sector", () => {
    expect(relevantSectorRoutes("restaurant")).toEqual(["restaurant", "pos", "grocery"]);
    expect(isSectorRouteRelevant("hospital", "health")).toBe(true);
    expect(isSectorRouteRelevant("education", "pharmacy")).toBe(false);
  });

  it("calculates exact minor-unit POS totals", () => {
    expect(cartTotals([{ id: "a", quantity: 2, unitPriceMinor: 1250 }, { id: "b", quantity: 1, unitPriceMinor: 999 }], 10))
      .toEqual({ items: 3, subtotalMinor: 3499, discountMinor: 350, totalMinor: 3149 });
  });

  it("classifies stock and pharmacy expiry", () => {
    expect(stockState(0, 5)).toBe("out");
    expect(stockState(5, 5)).toBe("low");
    expect(expiryState(-1)).toBe("expired");
    expect(expiryState(30)).toBe("urgent");
    expect(expiryState(91)).toBe("healthy");
  });

  it("summarizes insurance claims", () => {
    expect(claimSummary([
      { amountMinor: 10000, status: "approved" },
      { amountMinor: 5000, status: "pending" },
      { amountMinor: 2000, status: "rejected" }
    ])).toEqual({ totalMinor: 17000, approvedMinor: 10000, pending: 1, rejected: 1 });
  });

  it("calculates contracting progress claim with retention", () => {
    expect(projectClaim(1_000_000, 45, 30, 10)).toEqual({ grossMinor: 150000, retentionMinor: 15000, netMinor: 135000 });
  });

  it("summarizes education fee balances", () => {
    expect(feeBalance([
      { totalMinor: 10000, paidMinor: 10000, overdue: false },
      { totalMinor: 10000, paidMinor: 4000, overdue: true }
    ])).toEqual({ totalMinor: 20000, paidMinor: 14000, dueMinor: 6000, overdue: 1 });
  });

  it("advances operational statuses without wrapping", () => {
    expect(nextStatus("preparing", ["new", "preparing", "ready"] as const)).toBe("ready");
    expect(nextStatus("ready", ["new", "preparing", "ready"] as const)).toBe("ready");
  });
});
