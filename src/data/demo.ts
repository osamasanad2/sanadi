export type ClientStatus = "active" | "onboarding" | "review";
export type InvoiceStatus =
  | "draft"
  | "validating"
  | "pending_submission"
  | "cleared"
  | "reported"
  | "rejected"
  | "failed";

export const invoiceStatusOrder: InvoiceStatus[] = [
  "draft",
  "validating",
  "pending_submission",
  "cleared",
  "reported",
  "rejected",
  "failed"
];

/**
 * Synthetic aggregate for the static preview. This is the single source for
 * dashboard, invoice and report totals, so the seven states always sum to
 * the displayed total. It does not represent a ZATCA connection.
 */
export const demoInvoiceStatusCounts: Record<InvoiceStatus, number> = {
  draft: 28,
  validating: 9,
  pending_submission: 33,
  cleared: 742,
  reported: 427,
  rejected: 18,
  failed: 27
};

export const demoInvoiceTotal = invoiceStatusOrder.reduce(
  (sum, status) => sum + demoInvoiceStatusCounts[status],
  0
);
export type InvoiceKind = "standard" | "simplified" | "credit" | "debit";

export type DemoClient = {
  id: string;
  legalName: string;
  tradeName: string;
  legalNameEn: string;
  tradeNameEn: string;
  industry: string;
  taxNumber: string;
  city: string;
  country: "SA";
  branches: number;
  registrations: number;
  status: ClientStatus;
  ownerKey: "employeeOne" | "employeeTwo" | "employeeThree" | "employeeFour";
  activity: string;
};

export type DemoInvoice = {
  id: string;
  number: string;
  clientId: string;
  kind: InvoiceKind;
  date: string;
  amount: number;
  tax: number;
  currency: "SAR";
  status: InvoiceStatus;
  response: string;
};

export const demoClients: DemoClient[] = [
  { id: "c-1001", legalName: "شركة مدار التقنية", tradeName: "مدار للحلول", legalNameEn: "Madar Technology Co.", tradeNameEn: "Madar Solutions", industry: "تقنية المعلومات", taxNumber: "310245678900003", city: "الرياض", country: "SA", branches: 3, registrations: 2, status: "active", ownerKey: "employeeOne", activity: "قبل 18 دقيقة" },
  { id: "c-1002", legalName: "مؤسسة نجد للتوريدات", tradeName: "نجد للتوريد", legalNameEn: "Najd Supplies Est.", tradeNameEn: "Najd Supply", industry: "تجارة الجملة", taxNumber: "310067894500003", city: "جدة", country: "SA", branches: 2, registrations: 1, status: "review", ownerKey: "employeeTwo", activity: "قبل ساعة" },
  { id: "c-1003", legalName: "شركة ركن الضيافة", tradeName: "ركن كافيه", legalNameEn: "Rukn Hospitality Co.", tradeNameEn: "Rukn Cafe", industry: "الضيافة والمطاعم", taxNumber: "310198765400003", city: "الدمام", country: "SA", branches: 6, registrations: 3, status: "active", ownerKey: "employeeThree", activity: "أمس" },
  { id: "c-1004", legalName: "شركة أفق للاستشارات", tradeName: "أفق أعمال", legalNameEn: "Ofuq Consulting Co.", tradeNameEn: "Ofuq Business", industry: "خدمات مهنية", taxNumber: "310334455600003", city: "الرياض", country: "SA", branches: 1, registrations: 1, status: "onboarding", ownerKey: "employeeFour", activity: "قبل يومين" },
  { id: "c-1005", legalName: "مؤسسة السهل للتجارة", tradeName: "السهل ماركت", legalNameEn: "Al-Sahl Trading Est.", tradeNameEn: "Al-Sahl Market", industry: "تجزئة", taxNumber: "310887766500003", city: "مكة", country: "SA", branches: 4, registrations: 2, status: "active", ownerKey: "employeeOne", activity: "قبل 3 أيام" },
  { id: "c-1006", legalName: "شركة أطياف للخدمات", tradeName: "أطياف", legalNameEn: "Atyaf Services Co.", tradeNameEn: "Atyaf", industry: "خدمات أعمال", taxNumber: "310776655400003", city: "المدينة", country: "SA", branches: 2, registrations: 1, status: "active", ownerKey: "employeeTwo", activity: "قبل 4 أيام" }
];

export const demoInvoices: DemoInvoice[] = [
  { id: "i-24031", number: "INV-2026-24031", clientId: "c-1001", kind: "standard", date: "2026-12-28T09:20:00Z", amount: 18400, tax: 2400, currency: "SAR", status: "cleared", response: "تم التخليص" },
  { id: "i-24030", number: "INV-2026-24030", clientId: "c-1003", kind: "simplified", date: "2026-12-28T08:42:00Z", amount: 1265, tax: 165, currency: "SAR", status: "reported", response: "تم الإبلاغ" },
  { id: "i-24029", number: "INV-2026-24029", clientId: "c-1002", kind: "standard", date: "2026-12-27T15:05:00Z", amount: 9200, tax: 1200, currency: "SAR", status: "pending_submission", response: "بانتظار الإرسال التجريبي" },
  { id: "i-24028", number: "INV-2026-24028", clientId: "c-1005", kind: "credit", date: "2026-12-27T13:11:00Z", amount: 575, tax: 75, currency: "SAR", status: "rejected", response: "يتطلب مراجعة البيانات" },
  { id: "i-24027", number: "INV-2026-24027", clientId: "c-1006", kind: "simplified", date: "2026-12-26T10:36:00Z", amount: 460, tax: 60, currency: "SAR", status: "reported", response: "تم الإبلاغ" },
  { id: "i-24026", number: "INV-2026-24026", clientId: "c-1001", kind: "debit", date: "2026-12-25T12:00:00Z", amount: 2300, tax: 300, currency: "SAR", status: "draft", response: "غير مرسلة" },
  { id: "i-24032", number: "INV-2026-24032", clientId: "c-1004", kind: "standard", date: "2026-12-28T10:05:00Z", amount: 6900, tax: 900, currency: "SAR", status: "validating", response: "جارٍ التحقق محليًا" },
  { id: "i-24033", number: "INV-2026-24033", clientId: "c-1002", kind: "simplified", date: "2026-12-28T10:18:00Z", amount: 805, tax: 105, currency: "SAR", status: "failed", response: "فشل تجريبي يحتاج إعادة محاولة" }
];

export type DemoTask = {
  id: string;
  title: string;
  clientId: string;
  due: string;
  priority: "high" | "normal";
  done: boolean;
};

export const demoTasks: DemoTask[] = [
  { id: "t-1", title: "مراجعة مستند تسجيل ضريبي منتهي", clientId: "c-1002", due: "اليوم", priority: "high", done: false },
  { id: "t-2", title: "استكمال بيانات الفروع", clientId: "c-1004", due: "اليوم", priority: "normal", done: false },
  { id: "t-3", title: "متابعة فاتورة مرفوضة", clientId: "c-1005", due: "أمس", priority: "high", done: false },
  { id: "t-4", title: "مراجعة مستندات التسجيل", clientId: "c-1006", due: "29 ديسمبر", priority: "normal", done: true }
];

export const employeeName = {
  employeeOne: { ar: "منى أحمد", en: "Mona Ahmed" },
  employeeTwo: { ar: "عمر خالد", en: "Omar Khaled" },
  employeeThree: { ar: "سارة محمود", en: "Sara Mahmoud" },
  employeeFour: { ar: "يوسف علي", en: "Youssef Ali" }
} as const;
