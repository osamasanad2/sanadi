import type { SectorId } from "@/features/onboarding/onboarding-logic";

export type SectorRouteId = "pos" | "restaurant" | "grocery" | "health" | "pharmacy" | "contracting" | "education";

export const sectorRoutes: Record<SectorRouteId, string> = {
  pos: "/pos/",
  restaurant: "/restaurant/",
  grocery: "/grocery/",
  health: "/health/",
  pharmacy: "/pharmacy/",
  contracting: "/contracting/",
  education: "/education/"
};

const relevance: Record<SectorId, SectorRouteId[]> = {
  commercial: ["pos", "grocery"],
  restaurant: ["restaurant", "pos", "grocery"],
  grocery: ["grocery", "pos"],
  hospital: ["health", "pharmacy"],
  clinic: ["health", "pharmacy"],
  pharmacy: ["pharmacy", "pos", "grocery"],
  "saudi-office": [],
  contracting: ["contracting"],
  education: ["education"],
  other: ["pos"]
};

export function relevantSectorRoutes(sector: SectorId | null | undefined): SectorRouteId[] {
  return sector ? [...relevance[sector]] : [];
}

export function isSectorRouteRelevant(sector: SectorId | null | undefined, route: SectorRouteId): boolean {
  return relevantSectorRoutes(sector).includes(route);
}

export interface CartLine { id: string; quantity: number; unitPriceMinor: number; }
export interface CartTotals { items: number; subtotalMinor: number; discountMinor: number; totalMinor: number; }

export function cartTotals(lines: CartLine[], discountPercent = 0): CartTotals {
  const safeDiscount = Math.min(100, Math.max(0, discountPercent));
  const subtotalMinor = lines.reduce((sum, line) => sum + Math.max(0, line.quantity) * Math.max(0, line.unitPriceMinor), 0);
  const discountMinor = Math.round(subtotalMinor * safeDiscount / 100);
  return {
    items: lines.reduce((sum, line) => sum + Math.max(0, line.quantity), 0),
    subtotalMinor,
    discountMinor,
    totalMinor: subtotalMinor - discountMinor
  };
}

export type StockState = "out" | "low" | "healthy";
export function stockState(quantity: number, reorderPoint: number): StockState {
  if (quantity <= 0) return "out";
  return quantity <= reorderPoint ? "low" : "healthy";
}

export type ExpiryState = "expired" | "urgent" | "watch" | "healthy";
export function expiryState(daysToExpiry: number): ExpiryState {
  if (daysToExpiry < 0) return "expired";
  if (daysToExpiry <= 30) return "urgent";
  if (daysToExpiry <= 90) return "watch";
  return "healthy";
}

export interface ClaimSummary { totalMinor: number; approvedMinor: number; pending: number; rejected: number; }
export function claimSummary(claims: { amountMinor: number; status: "pending" | "approved" | "rejected" }[]): ClaimSummary {
  return {
    totalMinor: claims.reduce((sum, claim) => sum + claim.amountMinor, 0),
    approvedMinor: claims.filter((claim) => claim.status === "approved").reduce((sum, claim) => sum + claim.amountMinor, 0),
    pending: claims.filter((claim) => claim.status === "pending").length,
    rejected: claims.filter((claim) => claim.status === "rejected").length
  };
}

export interface ProjectClaim { grossMinor: number; retentionMinor: number; netMinor: number; }
export function projectClaim(contractMinor: number, progressPercent: number, previouslyClaimedPercent: number, retentionPercent: number): ProjectClaim {
  const progress = Math.min(100, Math.max(0, progressPercent));
  const previous = Math.min(progress, Math.max(0, previouslyClaimedPercent));
  const grossMinor = Math.round(contractMinor * (progress - previous) / 100);
  const retentionMinor = Math.round(grossMinor * Math.min(100, Math.max(0, retentionPercent)) / 100);
  return { grossMinor, retentionMinor, netMinor: grossMinor - retentionMinor };
}

export interface FeeBalance { totalMinor: number; paidMinor: number; dueMinor: number; overdue: number; }
export function feeBalance(rows: { totalMinor: number; paidMinor: number; overdue: boolean }[]): FeeBalance {
  const totalMinor = rows.reduce((sum, row) => sum + row.totalMinor, 0);
  const paidMinor = rows.reduce((sum, row) => sum + Math.min(row.totalMinor, row.paidMinor), 0);
  return { totalMinor, paidMinor, dueMinor: totalMinor - paidMinor, overdue: rows.filter((row) => row.overdue && row.paidMinor < row.totalMinor).length };
}

export function nextStatus<T extends string>(current: T, flow: readonly T[]): T {
  const index = flow.indexOf(current);
  return index < 0 || index === flow.length - 1 ? current : flow[index + 1];
}
