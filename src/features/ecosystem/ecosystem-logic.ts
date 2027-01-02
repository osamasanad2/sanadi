export type SetupDraft = {
  country: "saudi" | "egypt" | "uae" | "yemen" | "other";
  sector: "office" | "retail" | "restaurant" | "health" | "pharmacy" | "contracting" | "education" | "general";
  branches: number;
  employees: number;
  modules: string[];
  confidence: number;
  missing: string[];
};

const has = (text: string, words: string[]) => words.some((word) => text.includes(word));

export function parseSetupPrompt(input: string): SetupDraft {
  const text = input.toLocaleLowerCase("ar").trim();
  const country = has(text, ["السعود", "saudi", "الرياض", "جدة"]) ? "saudi"
    : has(text, ["مصر", "egypt", "القاهرة"]) ? "egypt"
    : has(text, ["الإمارات", "الامارات", "uae", "دبي"]) ? "uae"
    : has(text, ["اليمن", "yemen", "صنعاء", "عدن"]) ? "yemen" : "other";
  const sector = has(text, ["تعقيب", "محاسبة", "مكتب خدمات", "accounting office"]) ? "office"
    : has(text, ["مطعم", "كافيه", "restaurant", "cafe"]) ? "restaurant"
    : has(text, ["مستشفى", "عيادة", "hospital", "clinic"]) ? "health"
    : has(text, ["صيدلية", "pharmacy"]) ? "pharmacy"
    : has(text, ["مقاولات", "contracting", "construction"]) ? "contracting"
    : has(text, ["مدرسة", "تعليم", "education", "school"]) ? "education"
    : has(text, ["متجر", "بقالة", "تجارة", "retail", "store", "grocery"]) ? "retail" : "general";
  const numbers = [...text.matchAll(/\d+/g)].map((match) => Number(match[0]));
  const branches = Math.min(100, Math.max(1, numbers[0] ?? 1));
  const employees = Math.min(10000, Math.max(1, numbers[1] ?? (sector === "office" ? 8 : 5)));
  const modules = new Set<string>(["accounting", "reports"]);
  if (sector === "office") ["clients", "registrations", "e-invoicing", "compliance-radar"].forEach((m) => modules.add(m));
  if (["retail", "restaurant", "pharmacy"].includes(sector)) ["pos", "inventory", "purchases"].forEach((m) => modules.add(m));
  if (sector === "health") ["appointments", "insurance", "inventory"].forEach((m) => modules.add(m));
  if (has(text, ["فاتورة إلكترونية", "فوترة", "e-invoic", "zatca", "زاتكا"])) modules.add("e-invoicing");
  if (has(text, ["رواتب", "payroll", "موظفين"])) modules.add("payroll");
  if (has(text, ["واتساب", "whatsapp"])) modules.add("whatsapp-drafts");
  const missing: string[] = [];
  if (country === "other") missing.push("country");
  if (sector === "general") missing.push("sector");
  if (numbers.length < 2) missing.push("size");
  return { country, sector, branches, employees, modules: [...modules], confidence: Math.max(45, 96 - missing.length * 17), missing };
}

export type DocumentDraft = { kind: string; supplier: string; total: number; tax: number; confidence: number; warnings: string[] };

export function documentDraftFromName(name: string): DocumentDraft {
  const lower = name.toLocaleLowerCase("en");
  const kind = lower.includes("receipt") || name.includes("إيصال") ? "receipt" : lower.includes("contract") || name.includes("عقد") ? "contract" : "invoice";
  const seed = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const total = 850 + (seed % 9200);
  const tax = Math.round(total * 15) / 115;
  return {
    kind,
    supplier: name.includes("نجد") ? "نجد للتوريدات" : name.includes("سهل") ? "مؤسسة السهل للتجارة" : "مورد تجريبي",
    total,
    tax: Math.round(tax * 100) / 100,
    confidence: kind === "contract" ? 68 : 87,
    warnings: ["supplier-tax-id", "due-date"]
  };
}

export type CatalogApp = { id: string; category: string; price: number; permissions: string[] };
export const catalogApps: CatalogApp[] = [
  { id: "whatsapp-intake", category: "ai", price: 19, permissions: ["read-documents", "draft-messages"] },
  { id: "bank-reconcile", category: "finance", price: 29, permissions: ["read-transactions"] },
  { id: "pos-offline", category: "retail", price: 0, permissions: ["sales", "inventory"] },
  { id: "clinic-schedule", category: "health", price: 39, permissions: ["appointments", "billing"] },
  { id: "delivery-hub", category: "operations", price: 24, permissions: ["orders", "inventory"] },
  { id: "developer-api", category: "developer", price: 0, permissions: ["api-keys", "webhooks"] }
];

export function filterCatalog(query: string, category: string, apps = catalogApps) {
  const q = query.trim().toLocaleLowerCase("en");
  return apps.filter((app) => (category === "all" || app.category === category) && (!q || `${app.id} ${app.category}`.includes(q)));
}

export function partnerCommission(clients: number, monthlyPerClient: number, rate = 0.2) {
  const safeClients = Math.max(0, Math.floor(clients));
  const gross = safeClients * Math.max(0, monthlyPerClient);
  return { gross, commission: Math.round(gross * rate * 100) / 100, annual: Math.round(gross * rate * 12 * 100) / 100 };
}

export type PlanId = "starter" | "growth" | "office" | "enterprise";
export const plans: Record<PlanId, { monthly: number; includedSeats: number; includedEstablishments: number; extraSeat: number; extraEstablishment: number }> = {
  starter: { monthly: 29, includedSeats: 2, includedEstablishments: 1, extraSeat: 6, extraEstablishment: 9 },
  growth: { monthly: 79, includedSeats: 8, includedEstablishments: 5, extraSeat: 5, extraEstablishment: 7 },
  office: { monthly: 179, includedSeats: 20, includedEstablishments: 50, extraSeat: 4, extraEstablishment: 2 },
  enterprise: { monthly: 499, includedSeats: 100, includedEstablishments: 500, extraSeat: 3, extraEstablishment: 1 }
};

export function planQuote(plan: PlanId, seats: number, establishments: number, yearly: boolean) {
  const p = plans[plan];
  const monthly = p.monthly + Math.max(0, seats - p.includedSeats) * p.extraSeat + Math.max(0, establishments - p.includedEstablishments) * p.extraEstablishment;
  return { monthly, billed: yearly ? Math.round(monthly * 12 * 0.85) : monthly, yearlySaving: yearly ? Math.round(monthly * 12 * 0.15) : 0 };
}
