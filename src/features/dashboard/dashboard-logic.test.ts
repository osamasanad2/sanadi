import { describe, expect, it } from "vitest";
import { demoInvoiceStatusCounts, demoInvoiceTotal } from "@/data/demo";
import {
  acceptedOf,
  analyticsSeries,
  dashboardNotifications,
  invoiceStatusSummary,
  operationsQueues,
  parseHandled,
  percentChange,
  seriesTotals,
  type AnalyticsPeriod
} from "./dashboard-logic";

describe("invoice status accuracy", () => {
  it("separates all seven states and sums to the total", () => {
    const summary = invoiceStatusSummary();
    expect(summary.states).toHaveLength(7);
    expect(summary.sum).toBe(summary.total);
    expect(summary.total).toBe(demoInvoiceTotal);
    const byStatus = Object.fromEntries(summary.states.map((item) => [item.status, item.count]));
    expect(byStatus.cleared).not.toBe(byStatus.reported);
    expect(byStatus.rejected).not.toBe(byStatus.failed);
    expect(byStatus.cleared).toBe(demoInvoiceStatusCounts.cleared);
    expect(byStatus.reported).toBe(demoInvoiceStatusCounts.reported);
  });
});

describe("invoice analytics", () => {
  const periods: AnalyticsPeriod[] = ["day", "week", "month", "year"];
  it.each(periods)("%s series separates cleared/reported/rejected with a previous window", (period) => {
    const series = analyticsSeries(period);
    expect(series.buckets.length).toBeGreaterThan(3);
    expect(series.previous).toHaveLength(series.buckets.length);
    for (const bucket of series.buckets) {
      expect(acceptedOf(bucket)).toBe(bucket.cleared + bucket.reported);
      expect(bucket.date).toBeTruthy();
    }
    const totals = seriesTotals(series.buckets);
    expect(totals.accepted).toBe(totals.cleared + totals.reported);
    expect(totals.total).toBe(totals.accepted + totals.rejected);
    const previous = seriesTotals(series.previous);
    expect(percentChange(totals.accepted, previous.accepted)).not.toBeNull();
  });

  it("percentChange handles a zero previous window", () => {
    expect(percentChange(10, 0)).toBeNull();
    expect(percentChange(110, 100)).toBeCloseTo(10);
    expect(percentChange(90, 100)).toBeCloseTo(-10);
  });
});

describe("notifications", () => {
  it("are priority-sorted, categorized, linked, and consistent with demo counts", () => {
    const items = dashboardNotifications();
    const rank = { critical: 0, high: 1, medium: 2 } as const;
    const ranks = items.map((item) => rank[item.priority]);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    expect(items.some((item) => item.category === "invoices")).toBe(true);
    expect(items.some((item) => item.category === "registrations")).toBe(true);
    for (const item of items) expect(item.href.startsWith("/")).toBe(true);
    expect(items.find((item) => item.id === "invoices-rejected")?.count).toBe(demoInvoiceStatusCounts.rejected);
    expect(items.find((item) => item.id === "invoices-failed")?.count).toBe(demoInvoiceStatusCounts.failed);
  });

  it("parses handled ids defensively", () => {
    expect(parseHandled(null)).toEqual([]);
    expect(parseHandled("not json")).toEqual([]);
    expect(parseHandled('["a", 3, "b"]')).toEqual(["a", "b"]);
  });
});

describe("operations center queues", () => {
  it("covers invoices, documents, registrations, delegations and tasks with linked counts", () => {
    const queues = operationsQueues();
    expect(queues.map((queue) => queue.id)).toEqual(["invoices", "documents", "registrations", "delegations", "tasks"]);
    expect(queues[0].count).toBe(demoInvoiceStatusCounts.rejected + demoInvoiceStatusCounts.failed);
    expect(queues[1].count).toBe(demoInvoiceStatusCounts.draft + demoInvoiceStatusCounts.validating);
    for (const queue of queues) {
      expect(queue.count).toBeGreaterThan(0);
      expect(queue.href.startsWith("/")).toBe(true);
    }
  });
});
