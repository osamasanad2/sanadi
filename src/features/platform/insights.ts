import type { DemoInvoice, InvoiceStatus } from "@/data/demo";

/**
 * Synthetic, browser-local product intelligence for the static SANDI preview.
 * Nothing here connects to ZATCA, a backend, or real customer data. The
 * backend is intentionally last; these pure helpers define the product
 * behaviour the future API must preserve.
 */

export type Priority = "critical" | "high" | "medium" | "low";
export type ComplianceKind = "registration" | "authorization" | "deadline" | "document";

export type ComplianceItem = {
  id: string;
  clientId: string;
  kind: ComplianceKind;
  priority: Priority;
  dueInDays: number;
  titleAr: string;
  titleEn: string;
  detailAr: string;
  detailEn: string;
  href: string;
};

export const complianceItems: ComplianceItem[] = [
  { id: "cmp-1", clientId: "c-1002", kind: "authorization", priority: "critical", dueInDays: 2, titleAr: "تفويض مكتب ينتهي قريبًا", titleEn: "Office authorization expiring soon", detailAr: "نجد للتوريدات · يحتاج تجديد التفويض ومراجعة النطاق", detailEn: "Najd Supplies · renew authorization and review scope", href: "/registrations/" },
  { id: "cmp-2", clientId: "c-1005", kind: "registration", priority: "high", dueInDays: 12, titleAr: "تسجيل ضريبي يحتاج متابعة", titleEn: "Tax registration needs follow-up", detailAr: "السهل ماركت · مراجعة تاريخ الانتهاء والمستندات", detailEn: "Al-Sahl Market · review expiry date and documents", href: "/registrations/" },
  { id: "cmp-3", clientId: "c-1004", kind: "document", priority: "high", dueInDays: 4, titleAr: "مستند تسجيل ناقص", titleEn: "Registration document missing", detailAr: "أفق أعمال · مطلوب لاستكمال ملف المنشأة", detailEn: "Ofuq Business · needed to complete the client file", href: "/clients/c-1004/" },
  { id: "cmp-4", clientId: "c-1001", kind: "deadline", priority: "medium", dueInDays: 9, titleAr: "موعد إقفال شهري يقترب", titleEn: "Month-end close approaching", detailAr: "مدار للحلول · أكمل قائمة الإقفال قبل نهاية الفترة", detailEn: "Madar Solutions · complete the close checklist before period end", href: "/tasks/" },
  { id: "cmp-5", clientId: "c-1003", kind: "registration", priority: "medium", dueInDays: 21, titleAr: "مراجعة ملفات الفروع", titleEn: "Branch profile review", detailAr: "ركن كافيه · 6 فروع و3 تسجيلات في البيانات التجريبية", detailEn: "Rukn Cafe · 6 branches and 3 registrations in demo data", href: "/clients/c-1003/" },
  { id: "cmp-6", clientId: "c-1006", kind: "authorization", priority: "low", dueInDays: 34, titleAr: "مراجعة دورية للتفويض", titleEn: "Periodic authorization review", detailAr: "أطياف · لا إجراء عاجلًا في البيانات التجريبية", detailEn: "Atyaf · no urgent action in demo data", href: "/registrations/" }
];

const priorityRank: Record<Priority, number> = { critical: 0, high: 1, medium: 2, low: 3 };

export function sortCompliance(items: ComplianceItem[]): ComplianceItem[] {
  return [...items].sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority] || a.dueInDays - b.dueInDays);
}

export type HealthFactor = { labelAr: string; labelEn: string; score: number };
export type ClientHealth = { clientId: string; score: number; factors: HealthFactor[] };

export const clientHealth: ClientHealth[] = [
  { clientId: "c-1001", score: 92, factors: [{ labelAr: "الامتثال", labelEn: "Compliance", score: 95 }, { labelAr: "الفواتير", labelEn: "Invoices", score: 91 }, { labelAr: "المستندات", labelEn: "Documents", score: 90 }] },
  { clientId: "c-1002", score: 58, factors: [{ labelAr: "الامتثال", labelEn: "Compliance", score: 44 }, { labelAr: "الفواتير", labelEn: "Invoices", score: 63 }, { labelAr: "المستندات", labelEn: "Documents", score: 67 }] },
  { clientId: "c-1003", score: 86, factors: [{ labelAr: "الامتثال", labelEn: "Compliance", score: 88 }, { labelAr: "الفواتير", labelEn: "Invoices", score: 84 }, { labelAr: "المستندات", labelEn: "Documents", score: 86 }] },
  { clientId: "c-1004", score: 71, factors: [{ labelAr: "الامتثال", labelEn: "Compliance", score: 66 }, { labelAr: "الفواتير", labelEn: "Invoices", score: 74 }, { labelAr: "المستندات", labelEn: "Documents", score: 73 }] },
  { clientId: "c-1005", score: 79, factors: [{ labelAr: "الامتثال", labelEn: "Compliance", score: 72 }, { labelAr: "الفواتير", labelEn: "Invoices", score: 81 }, { labelAr: "المستندات", labelEn: "Documents", score: 84 }] },
  { clientId: "c-1006", score: 88, factors: [{ labelAr: "الامتثال", labelEn: "Compliance", score: 90 }, { labelAr: "الفواتير", labelEn: "Invoices", score: 87 }, { labelAr: "المستندات", labelEn: "Documents", score: 87 }] }
];

export function healthBand(score: number): "healthy" | "watch" | "risk" {
  if (score >= 85) return "healthy";
  if (score >= 70) return "watch";
  return "risk";
}

export type CashflowWeek = { labelAr: string; labelEn: string; inflow: number; outflow: number };
export const cashflowWeeks: CashflowWeek[] = [
  { labelAr: "الأسبوع 1", labelEn: "Week 1", inflow: 84200, outflow: 61300 },
  { labelAr: "الأسبوع 2", labelEn: "Week 2", inflow: 76800, outflow: 69400 },
  { labelAr: "الأسبوع 3", labelEn: "Week 3", inflow: 91300, outflow: 58800 },
  { labelAr: "الأسبوع 4", labelEn: "Week 4", inflow: 66400, outflow: 72100 }
];

export function cashflowNet(weeks: CashflowWeek[]): number {
  return weeks.reduce((sum, week) => sum + week.inflow - week.outflow, 0);
}

export type LatePaymentRisk = { clientId: string; amount: number; daysLate: number; risk: "high" | "medium" | "low" };
export const latePaymentRisks: LatePaymentRisk[] = [
  { clientId: "c-1002", amount: 18400, daysLate: 16, risk: "high" },
  { clientId: "c-1005", amount: 9200, daysLate: 9, risk: "medium" },
  { clientId: "c-1004", amount: 4600, daysLate: 4, risk: "low" }
];

export type AnomalyFlag = {
  id: string;
  kind: "duplicate" | "amount" | "tax" | "status";
  severity: Priority;
  titleAr: string;
  titleEn: string;
  detailAr: string;
  detailEn: string;
  href: string;
};

export const anomalyFlags: AnomalyFlag[] = [
  { id: "ano-1", kind: "duplicate", severity: "high", titleAr: "احتمال فاتورة مكررة", titleEn: "Possible duplicate invoice", detailAr: "نفس المنشأة والمبلغ خلال فترة قصيرة · راجع قبل أي إجراء", detailEn: "Same client and amount in a short window · review before acting", href: "/invoices/" },
  { id: "ano-2", kind: "tax", severity: "medium", titleAr: "ضريبة لا تطابق النسبة المتوقعة", titleEn: "Tax differs from expected ratio", detailAr: "تنبيه حسابي تجريبي فقط، وليس حكمًا ضريبيًا", detailEn: "Synthetic arithmetic flag only, not a tax determination", href: "/invoices/i-24028/" },
  { id: "ano-3", kind: "status", severity: "critical", titleAr: "فشل متكرر في حالة محلية", titleEn: "Repeated local failure state", detailAr: "راجع سبب الفشل التجريبي قبل إعادة المحاولة محليًا", detailEn: "Review the synthetic failure reason before a local retry", href: "/invoices/i-24033/" }
];

export function findDuplicateInvoices(invoices: DemoInvoice[]): string[][] {
  const groups = new Map<string, string[]>();
  for (const invoice of invoices) {
    const day = invoice.date.slice(0, 10);
    const key = `${invoice.clientId}|${invoice.amount}|${day}`;
    groups.set(key, [...(groups.get(key) ?? []), invoice.id]);
  }
  return [...groups.values()].filter((ids) => ids.length > 1);
}

export const closeChecklist = [
  { id: "invoices", labelAr: "مراجعة الفواتير المرفوضة والفاشلة", labelEn: "Review rejected and failed invoices" },
  { id: "registrations", labelAr: "تأكيد التسجيلات والتفويضات", labelEn: "Confirm registrations and authorizations" },
  { id: "imports", labelAr: "مطابقة الاستيرادات مع المصدر", labelEn: "Reconcile imports with source files" },
  { id: "documents", labelAr: "استكمال المستندات الناقصة", labelEn: "Complete missing documents" },
  { id: "reports", labelAr: "مراجعة تقرير الإقفال التجريبي", labelEn: "Review the synthetic close report" },
  { id: "approval", labelAr: "اعتماد مسؤول المكتب", labelEn: "Office manager approval" }
] as const;

export function closeProgress(done: string[]): number {
  const valid = new Set(closeChecklist.map((item) => item.id));
  const completed = done.filter((id) => valid.has(id as (typeof closeChecklist)[number]["id"])).length;
  return Math.round((completed / closeChecklist.length) * 100);
}

/** Local invoice workflow. Terminal synthetic states cannot move backwards. */
export const invoiceTransitions: Record<InvoiceStatus, InvoiceStatus[]> = {
  draft: ["validating"],
  validating: ["pending_submission", "draft"],
  pending_submission: ["cleared", "reported", "rejected", "failed"],
  cleared: [],
  reported: [],
  rejected: ["draft", "validating"],
  failed: ["validating", "draft"]
};

export function canTransitionInvoice(from: InvoiceStatus, to: InvoiceStatus): boolean {
  return invoiceTransitions[from].includes(to);
}

const mappingAliases: Record<string, string[]> = {
  invoiceNumber: ["invoice number", "invoice no", "رقم الفاتورة", "رقم المستند"],
  client: ["client", "customer", "المنشأة", "العميل", "اسم العميل"],
  invoiceDate: ["invoice date", "date", "التاريخ", "تاريخ الفاتورة"],
  amount: ["amount", "total", "المبلغ", "الإجمالي", "القيمة"],
  tax: ["tax", "vat", "الضريبة", "ضريبة القيمة المضافة"]
};

export function normalizeHeader(header: string): string {
  return header.trim().toLocaleLowerCase().replace(/[\s_-]+/g, " ");
}

export function suggestColumnMapping(headers: string[], fieldIds: string[]): Record<string, string> {
  const normalized = headers.map((header) => ({ header, key: normalizeHeader(header) }));
  return Object.fromEntries(fieldIds.map((fieldId) => {
    const aliases = (mappingAliases[fieldId] ?? []).map(normalizeHeader);
    const match = normalized.find((item) => aliases.includes(item.key));
    return [fieldId, match?.header ?? ""];
  }));
}

export function mappingMemoryKey(clientId: string, headers: string[]): string {
  const signature = headers.map(normalizeHeader).filter(Boolean).join("|");
  return `sandi-import-mapping:${clientId}:${signature}`;
}
