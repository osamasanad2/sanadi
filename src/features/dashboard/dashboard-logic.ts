import { demoInvoiceStatusCounts, demoInvoiceTotal, demoTasks, invoiceStatusOrder, type InvoiceStatus } from "@/data/demo";

export type AnalyticsPeriod = "day" | "week" | "month" | "year";

export type AnalyticsBucket = {
  /** ISO date (or datetime for the day view) labelling this bucket. */
  date: string;
  cleared: number;
  reported: number;
  rejected: number;
};

export type AnalyticsSeries = {
  period: AnalyticsPeriod;
  buckets: AnalyticsBucket[];
  /** Same-length synthetic window immediately before `buckets`. */
  previous: AnalyticsBucket[];
};

export const acceptedOf = (bucket: AnalyticsBucket) => bucket.cleared + bucket.reported;
export const bucketTotal = (bucket: AnalyticsBucket) => acceptedOf(bucket) + bucket.rejected;

export function seriesTotals(buckets: AnalyticsBucket[]) {
  return buckets.reduce(
    (acc, bucket) => ({
      cleared: acc.cleared + bucket.cleared,
      reported: acc.reported + bucket.reported,
      rejected: acc.rejected + bucket.rejected,
      accepted: acc.accepted + acceptedOf(bucket),
      total: acc.total + bucketTotal(bucket)
    }),
    { cleared: 0, reported: 0, rejected: 0, accepted: 0, total: 0 }
  );
}

/** Percentage change vs the previous window; null when previous is zero. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

/**
 * Deterministic synthetic activity series for the static preview. Cleared,
 * reported and rejected are separate series; accepted is always their
 * cleared+reported sum, never an independent number. No ZATCA connection.
 */
const RAW: Record<AnalyticsPeriod, { dates: string[]; cleared: number[]; reported: number[]; rejected: number[]; prevCleared: number[]; prevReported: number[]; prevRejected: number[] }> = {
  day: {
    dates: ["2026-12-28T00:00:00Z", "2026-12-28T03:00:00Z", "2026-12-28T06:00:00Z", "2026-12-28T09:00:00Z", "2026-12-28T12:00:00Z", "2026-12-28T15:00:00Z", "2026-12-28T18:00:00Z", "2026-12-28T21:00:00Z"],
    cleared: [4, 6, 18, 26, 22, 19, 12, 7],
    reported: [9, 11, 21, 24, 20, 17, 14, 10],
    rejected: [0, 1, 1, 2, 1, 1, 0, 1],
    prevCleared: [3, 5, 15, 22, 19, 16, 10, 6],
    prevReported: [8, 10, 18, 21, 18, 15, 12, 9],
    prevRejected: [1, 1, 2, 2, 1, 2, 1, 1]
  },
  week: {
    dates: ["2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28"],
    cleared: [52, 74, 61, 88, 69, 96, 58],
    reported: [34, 50, 37, 64, 43, 82, 34],
    rejected: [2, 3, 2, 4, 3, 5, 2],
    prevCleared: [47, 66, 58, 79, 62, 85, 51],
    prevReported: [31, 44, 35, 57, 39, 73, 30],
    prevRejected: [3, 4, 3, 5, 4, 6, 3]
  },
  month: {
    dates: ["2026-12-01", "2026-12-08", "2026-12-15", "2026-12-22"],
    cleared: [168, 191, 176, 207],
    reported: [104, 118, 109, 131],
    rejected: [6, 8, 7, 9],
    prevCleared: [154, 172, 166, 189],
    prevReported: [97, 108, 101, 119],
    prevRejected: [8, 9, 8, 10]
  },
  year: {
    dates: ["2026-01-01", "2026-02-01", "2026-03-01", "2026-04-01", "2026-05-01", "2026-06-01", "2026-07-01", "2026-08-01", "2026-09-01", "2026-10-01", "2026-11-01", "2026-12-01"],
    cleared: [402, 431, 468, 449, 487, 512, 498, 529, 556, 574, 601, 742],
    reported: [238, 251, 276, 264, 289, 301, 294, 312, 328, 341, 366, 427],
    rejected: [21, 19, 24, 22, 20, 23, 21, 19, 18, 17, 16, 18],
    prevCleared: [361, 388, 419, 405, 438, 461, 449, 476, 501, 518, 544, 601],
    prevReported: [214, 226, 248, 238, 260, 272, 265, 281, 296, 308, 331, 366],
    prevRejected: [26, 24, 28, 25, 24, 26, 24, 23, 22, 21, 19, 16]
  }
};

export function analyticsSeries(period: AnalyticsPeriod): AnalyticsSeries {
  const raw = RAW[period];
  const zip = (cleared: number[], reported: number[], rejected: number[]): AnalyticsBucket[] =>
    raw.dates.map((date, index) => ({ date, cleared: cleared[index], reported: reported[index], rejected: rejected[index] }));
  return { period, buckets: zip(raw.cleared, raw.reported, raw.rejected), previous: zip(raw.prevCleared, raw.prevReported, raw.prevRejected) };
}

/** The seven states always sum to the displayed total (single source). */
export function invoiceStatusSummary() {
  const states = invoiceStatusOrder.map((status) => ({ status, count: demoInvoiceStatusCounts[status] }));
  return { states, total: demoInvoiceTotal, sum: states.reduce((acc, item) => acc + item.count, 0) };
}

export type NotificationCategory = "invoices" | "registrations";
export type NotificationPriority = "critical" | "high" | "medium";

export type DashboardNotification = {
  id: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  /** Count taken from the same demo source the dashboard displays. */
  count: number;
  href: string;
  icon: "receipt" | "shield" | "calendar" | "file" | "clock" | "alert";
  tone: "red" | "amber" | "blue";
  titleAr: string;
  titleEn: string;
  detailAr: string;
  detailEn: string;
};

const PRIORITY_RANK: Record<NotificationPriority, number> = { critical: 0, high: 1, medium: 2 };

/**
 * Notifications derived from the displayed demo counts, so no alert can show
 * a number that disagrees with the dashboard. Registration figures mirror
 * the registrations summary strip (4 expiring soon, 2 needing review).
 */
export const REGISTRATIONS_EXPIRING = 4;
export const REGISTRATIONS_REVIEW = 2;
export const DELEGATIONS_RENEWAL = 1;

export function dashboardNotifications(): DashboardNotification[] {
  const counts = demoInvoiceStatusCounts;
  const items: DashboardNotification[] = [
    {
      id: "invoices-rejected", category: "invoices", priority: "critical", count: counts.rejected,
      href: "/invoices/?status=rejected", icon: "receipt", tone: "red",
      titleAr: `${counts.rejected} فاتورة مرفوضة`, titleEn: `${counts.rejected} rejected invoices`,
      detailAr: "راجع سبب الرفض قبل إعادة المحاولة · بيانات تجريبية", detailEn: "Review the rejection reason before retrying · demo data"
    },
    {
      id: "invoices-failed", category: "invoices", priority: "critical", count: counts.failed,
      href: "/invoices/?status=failed", icon: "alert", tone: "red",
      titleAr: `${counts.failed} فاتورة فاشلة`, titleEn: `${counts.failed} failed invoices`,
      detailAr: "فشل معالجة محلي تجريبي — ليست ردًا من ZATCA", detailEn: "Local demo processing failures — not a ZATCA response"
    },
    {
      id: "delegation-renewal", category: "registrations", priority: "high", count: DELEGATIONS_RENEWAL,
      href: "/registrations/", icon: "shield", tone: "red",
      titleAr: "تفويض يحتاج تجديدًا", titleEn: "Authorization needs renewal",
      detailAr: "نجد للتوريدات · تابع التفويض قبل انتهائه", detailEn: "Najd Supplies · follow up before it expires"
    },
    {
      id: "registrations-expiring", category: "registrations", priority: "high", count: REGISTRATIONS_EXPIRING,
      href: "/registrations/", icon: "calendar", tone: "amber",
      titleAr: `${REGISTRATIONS_EXPIRING} تسجيلات ضريبية تنتهي قريبًا`, titleEn: `${REGISTRATIONS_EXPIRING} tax registrations expiring soon`,
      detailAr: "أقربها خلال 12 يومًا · بيانات تجريبية", detailEn: "Nearest expires in 12 days · demo data"
    },
    {
      id: "registrations-review", category: "registrations", priority: "medium", count: REGISTRATIONS_REVIEW,
      href: "/registrations/", icon: "file", tone: "amber",
      titleAr: `${REGISTRATIONS_REVIEW} تسجيلات تحتاج مراجعة مستندات`, titleEn: `${REGISTRATIONS_REVIEW} registrations need document review`,
      detailAr: "مستندات ناقصة مطلوبة للمراجعة", detailEn: "Missing documents required for review"
    },
    {
      id: "invoices-pending", category: "invoices", priority: "medium", count: counts.validating + counts.pending_submission,
      href: "/invoices/?status=pending_submission", icon: "clock", tone: "blue",
      titleAr: `${counts.validating + counts.pending_submission} فاتورة قيد التحقق أو بانتظار الإرسال`,
      titleEn: `${counts.validating + counts.pending_submission} validating or pending submission`,
      detailAr: "حالات محلية تجريبية — ليست ردًا من ZATCA", detailEn: "Local demo states — not a ZATCA response"
    }
  ];
  return items.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
}

export type OperationsQueue = {
  id: "invoices" | "documents" | "registrations" | "delegations" | "tasks";
  count: number;
  href: string;
  icon: "receipt" | "file" | "shield" | "users" | "check";
  labelAr: string;
  labelEn: string;
  detailAr: string;
  detailEn: string;
};

/**
 * Scalable Operations Center queues: every count comes from the same demo
 * sources shown elsewhere, and each queue links to its working screen.
 */
export function operationsQueues(): OperationsQueue[] {
  const counts = demoInvoiceStatusCounts;
  const openTasks = demoTasks.filter((task) => !task.done).length;
  return [
    {
      id: "invoices", count: counts.rejected + counts.failed, href: "/invoices/?status=rejected", icon: "receipt",
      labelAr: "فواتير تحتاج تدخلًا", labelEn: "Invoices needing intervention",
      detailAr: `${counts.rejected} مرفوضة · ${counts.failed} فاشلة`, detailEn: `${counts.rejected} rejected · ${counts.failed} failed`
    },
    {
      id: "documents", count: counts.draft + counts.validating, href: "/invoices/?status=draft", icon: "file",
      labelAr: "مستندات قيد الإعداد", labelEn: "Documents in preparation",
      detailAr: `${counts.draft} مسودة · ${counts.validating} قيد التحقق`, detailEn: `${counts.draft} drafts · ${counts.validating} validating`
    },
    {
      id: "registrations", count: REGISTRATIONS_EXPIRING + REGISTRATIONS_REVIEW, href: "/registrations/", icon: "shield",
      labelAr: "تسجيلات تحتاج متابعة", labelEn: "Registrations to follow up",
      detailAr: `${REGISTRATIONS_EXPIRING} تنتهي قريبًا · ${REGISTRATIONS_REVIEW} للمراجعة`, detailEn: `${REGISTRATIONS_EXPIRING} expiring · ${REGISTRATIONS_REVIEW} in review`
    },
    {
      id: "delegations", count: DELEGATIONS_RENEWAL, href: "/registrations/", icon: "users",
      labelAr: "تفويضات للتجديد", labelEn: "Authorizations to renew",
      detailAr: "تفويض واحد يقترب من الانتهاء", detailEn: "One authorization nearing expiry"
    },
    {
      id: "tasks", count: openTasks, href: "/tasks/", icon: "check",
      labelAr: "مهام مفتوحة", labelEn: "Open tasks",
      detailAr: "مهام الفريق غير المكتملة", detailEn: "Incomplete team tasks"
    }
  ];
}

export const HANDLED_NOTIFICATIONS_KEY = "sandi-handled-notifications";

export function parseHandled(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export type { InvoiceStatus };
