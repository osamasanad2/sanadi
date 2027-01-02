export const ONBOARDING_STORAGE_KEY = "sandi.onboarding-profile.v1";
export const ONBOARDING_EVENT = "sandi:onboarding-profile";

export type CountryId = "saudi" | "egypt" | "uae" | "yemen" | "other";
export type SectorId =
  | "commercial" | "restaurant" | "grocery" | "hospital" | "clinic"
  | "pharmacy" | "saudi-office" | "contracting" | "education" | "other";
export type ModuleId =
  | "pos" | "inventory" | "einvoicing" | "payroll"
  | "appointments" | "insurance" | "reports";
export type SizeId = "solo" | "small" | "medium" | "large";

export interface OnboardingProfile {
  country: CountryId;
  sector: SectorId;
  size: SizeId;
  branches: number;
  employees: number;
  modules: ModuleId[];
  savedAt: string;
}

export const countries: { id: CountryId; ar: string; en: string; currency: string }[] = [
  { id: "saudi", ar: "السعودية", en: "Saudi Arabia", currency: "SAR" },
  { id: "egypt", ar: "مصر", en: "Egypt", currency: "EGP" },
  { id: "uae", ar: "الإمارات", en: "UAE", currency: "AED" },
  { id: "yemen", ar: "اليمن", en: "Yemen", currency: "YER" },
  { id: "other", ar: "دولة أخرى", en: "Another country", currency: "—" }
];

export const sectors: { id: SectorId; ar: string; en: string; arHint: string; enHint: string }[] = [
  { id: "commercial", ar: "تجاري / متجر", en: "Commercial / retail", arHint: "مبيعات ومخزون وعملاء", enHint: "Sales, stock and customers" },
  { id: "restaurant", ar: "مطعم / مقهى", en: "Restaurant / café", arHint: "كاشير وطاولات ومخزون", enHint: "POS, tables and stock" },
  { id: "grocery", ar: "بقالة / سوبرماركت", en: "Grocery / supermarket", arHint: "باركود وأصناف وفروع", enHint: "Barcodes, items and branches" },
  { id: "hospital", ar: "مستشفى", en: "Hospital", arHint: "أقسام ومواعيد وتأمين", enHint: "Departments, appointments, insurance" },
  { id: "clinic", ar: "عيادة", en: "Clinic", arHint: "مواعيد وفوترة خدمات", enHint: "Appointments and service billing" },
  { id: "pharmacy", ar: "صيدلية", en: "Pharmacy", arHint: "أدوية وصلاحيات ومخزون", enHint: "Medicines, expiry and stock" },
  { id: "saudi-office", ar: "مكتب تعقيب / محاسبة سعودي", en: "Saudi service / accounting office", arHint: "عملاء وتسجيلات وفواتير", enHint: "Clients, registrations and invoices" },
  { id: "contracting", ar: "مقاولات", en: "Contracting", arHint: "مشاريع ومستخلصات ورواتب", enHint: "Projects, claims and payroll" },
  { id: "education", ar: "تعليم", en: "Education", arHint: "طلاب ورسوم ورواتب", enHint: "Students, fees and payroll" },
  { id: "other", ar: "نشاط آخر", en: "Another activity", arHint: "نبدأ بالأساسيات", enHint: "Start with the essentials" }
];

export const modules: { id: ModuleId; ar: string; en: string; arHint: string; enHint: string; href: string }[] = [
  { id: "pos", ar: "كاشير POS", en: "POS cashier", arHint: "بيع يومي سريع", enHint: "Fast daily sales", href: "/pos/" },
  { id: "inventory", ar: "مخزون", en: "Inventory", arHint: "أصناف وكميات وتنبيهات", enHint: "Items, quantities and alerts", href: "/grocery/" },
  { id: "einvoicing", ar: "فوترة إلكترونية", en: "E-invoicing", arHint: "حسب حزمة الدولة لاحقاً", enHint: "Via the country pack later", href: "/invoices/" },
  { id: "payroll", ar: "رواتب وموظفون", en: "Payroll & staff", arHint: "فريق وورديات ورواتب", enHint: "Team, shifts and payroll", href: "/team/" },
  { id: "appointments", ar: "مواعيد وحجوزات", en: "Appointments", arHint: "جدولة واستقبال", enHint: "Scheduling and reception", href: "/health/" },
  { id: "insurance", ar: "تأمين ومطالبات", en: "Insurance & claims", arHint: "مديونيات ومطالبات", enHint: "Receivables and claims", href: "/health/" },
  { id: "reports", ar: "تقارير", en: "Reports", arHint: "مبيعات وأرباح ومؤشرات", enHint: "Sales, profit and indicators", href: "/reports/" }
];

const sectorDefaults: Record<SectorId, ModuleId[]> = {
  commercial: ["pos", "inventory", "reports"],
  restaurant: ["pos", "inventory", "payroll", "reports"],
  grocery: ["pos", "inventory", "reports"],
  hospital: ["appointments", "insurance", "inventory", "payroll", "reports"],
  clinic: ["appointments", "insurance", "reports"],
  pharmacy: ["pos", "inventory", "reports"],
  "saudi-office": ["einvoicing", "reports"],
  contracting: ["inventory", "payroll", "reports"],
  education: ["payroll", "reports"],
  other: ["reports"]
};

export function recommendedModules(sector: SectorId, country: CountryId): ModuleId[] {
  const base = [...sectorDefaults[sector]];
  if (country === "saudi" && !base.includes("einvoicing") && sector !== "other") base.push("einvoicing");
  return base;
}

/** Nav hrefs visible for a saved profile; dashboard/onboarding/settings always visible. */
export function visibleHrefs(profile: OnboardingProfile | null): Set<string> | null {
  if (!profile) return null;
  const hrefs = new Set<string>(["/", "/onboarding/", "/settings/", "/assistant/", "/tasks/", "/ai-studio/", "/marketplace/", "/partners/", "/pricing/", "/sectors/"]);
  for (const moduleId of profile.modules) {
    const found = modules.find((m) => m.id === moduleId);
    if (found) hrefs.add(found.href);
  }
  if (profile.sector === "saudi-office") {
    hrefs.add("/clients/"); hrefs.add("/registrations/"); hrefs.add("/imports/"); hrefs.add("/integrations/");
  }
  if (profile.modules.includes("einvoicing")) {
    hrefs.add("/registrations/"); hrefs.add("/imports/"); hrefs.add("/integrations/");
  }
  if (profile.modules.includes("payroll")) hrefs.add("/team/");
  const sectorHrefs: Partial<Record<SectorId, string[]>> = {
    commercial: ["/pos/", "/grocery/"],
    restaurant: ["/restaurant/", "/pos/", "/grocery/"],
    grocery: ["/grocery/", "/pos/"],
    hospital: ["/health/", "/pharmacy/"],
    clinic: ["/health/", "/pharmacy/"],
    pharmacy: ["/pharmacy/", "/pos/", "/grocery/"],
    contracting: ["/contracting/"],
    education: ["/education/"]
  };
  for (const href of sectorHrefs[profile.sector] ?? []) hrefs.add(href);
  return hrefs;
}

export function parseProfile(raw: string | null): OnboardingProfile | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<OnboardingProfile>;
    if (!countries.some((c) => c.id === data.country)) return null;
    if (!sectors.some((s) => s.id === data.sector)) return null;
    const validModules = (Array.isArray(data.modules) ? data.modules : []).filter(
      (m): m is ModuleId => modules.some((x) => x.id === m)
    );
    return {
      country: data.country as CountryId,
      sector: data.sector as SectorId,
      size: (["solo", "small", "medium", "large"].includes(data.size ?? "") ? data.size : "small") as SizeId,
      branches: Math.min(999, Math.max(1, Math.floor(data.branches ?? 1))),
      employees: Math.min(99999, Math.max(1, Math.floor(data.employees ?? 1))),
      modules: validModules,
      savedAt: typeof data.savedAt === "string" ? data.savedAt : ""
    };
  } catch {
    return null;
  }
}
