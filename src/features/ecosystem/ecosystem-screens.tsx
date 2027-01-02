"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button, DemoNotice, EmptyState, PageHeading, StatusPill } from "@/components/ui";
import { Icon, type IconName } from "@/components/icon";
import { AssistantDrafts, AnomalyPanel, CashflowPanel, MonthEndClose } from "@/features/platform/platform-wave";
import { useLocale } from "@/i18n/locale-context";
import { formatMoney, formatNumber } from "@/i18n/format";
import { documentDraftFromName, filterCatalog, parseSetupPrompt, partnerCommission, planQuote, plans, type PlanId } from "./ecosystem-logic";

const ar = (locale: string) => locale === "ar";
function stored<T>(key: string, fallback: T): T {
  try { const raw = window.localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; }
}
function save(key: string, value: unknown) { try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* preview only */ } }

const moduleLabels: Record<string, [string, string]> = {
  accounting: ["المحاسبة", "Accounting"], reports: ["التقارير", "Reports"], clients: ["العملاء والمنشآت", "Clients"],
  registrations: ["التسجيلات الضريبية", "Tax registrations"], "e-invoicing": ["الفوترة الإلكترونية", "E-invoicing"],
  "compliance-radar": ["رادار الامتثال", "Compliance radar"], pos: ["الكاشير", "POS"], inventory: ["المخزون", "Inventory"],
  purchases: ["المشتريات", "Purchases"], appointments: ["المواعيد", "Appointments"], insurance: ["التأمين", "Insurance"],
  payroll: ["الرواتب", "Payroll"], "whatsapp-drafts": ["مسودات واتساب", "WhatsApp drafts"]
};
const countryLabels: Record<string, [string, string]> = { saudi: ["السعودية", "Saudi Arabia"], egypt: ["مصر", "Egypt"], uae: ["الإمارات", "UAE"], yemen: ["اليمن", "Yemen"], other: ["غير محددة", "Not specified"] };
const sectorLabels: Record<string, [string, string]> = { office: ["مكتب خدمات/محاسبة", "Service/accounting office"], retail: ["تجارة/متجر", "Retail/store"], restaurant: ["مطعم/كافيه", "Restaurant/cafe"], health: ["مستشفى/عيادة", "Hospital/clinic"], pharmacy: ["صيدلية", "Pharmacy"], contracting: ["مقاولات", "Contracting"], education: ["تعليم", "Education"], general: ["عام", "General"] };

export function AiStudioScreen() {
  const { locale } = useLocale();
  const [prompt, setPrompt] = useState(ar(locale) ? "مكتب تعقيب في السعودية عنده 3 فروع و12 موظفين ويحتاج فوترة إلكترونية وواتساب" : "Saudi accounting office with 3 branches and 12 employees, needs e-invoicing and WhatsApp");
  const [draft, setDraft] = useState(() => parseSetupPrompt(prompt));
  const [decision, setDecision] = useState<"pending" | "approved" | "rejected">("pending");
  const [fileName, setFileName] = useState("فاتورة-نجد-تجريبية.pdf");
  const [docDecision, setDocDecision] = useState<"pending" | "approved" | "rejected">("pending");
  const doc = useMemo(() => documentDraftFromName(fileName), [fileName]);
  useEffect(() => { queueMicrotask(() => setDecision(stored("sandi-ai-setup-decision", "pending"))); }, []);
  const decide = (value: "approved" | "rejected") => { setDecision(value); save("sandi-ai-setup-decision", value); save("sandi-ai-setup-draft", draft); };

  return <div className="page-stack">
    <PageHeading eyebrow={ar(locale) ? "ذكاء سندي الأصيل" : "SANDI AI STUDIO"} title={ar(locale) ? "استوديو الذكاء الاصطناعي" : "AI studio"} description={ar(locale) ? "إعداد بالمحادثة، استقبال مستندات، ومسودات قرار — كلها للمراجعة البشرية قبل أي إجراء." : "Conversational setup, document intake, and decision drafts — all human-reviewed before action."} />
    <DemoNotice>{ar(locale) ? "معاينة اصطناعية محلية: لا نموذج ذكاء متصل، لا OCR فعلي، لا إرسال أو ترحيل أو اتصال ZATCA. التحليل هنا قواعد حتمية داخل المتصفح." : "Synthetic local preview: no connected AI model, no real OCR, no submission/posting/ZATCA connection. Analysis here is deterministic in-browser rules."}</DemoNotice>
    <div className="eco-grid eco-grid-2">
      <section className="panel eco-panel" aria-labelledby="setup-title">
        <div className="section-overline">{ar(locale) ? "إعداد بالمحادثة" : "CONVERSATIONAL SETUP"}</div>
        <h2 id="setup-title">{ar(locale) ? "صف نشاطك، وسندي يجهز مسودة" : "Describe your business, SANDI drafts the setup"}</h2>
        <label className="eco-field"><span>{ar(locale) ? "وصف النشاط" : "Business description"}</span><textarea rows={4} value={prompt} onChange={(e) => setPrompt(e.target.value)} /></label>
        <div className="eco-actions"><Button icon="spark" onClick={() => { setDraft(parseSetupPrompt(prompt)); setDecision("pending"); }}>{ar(locale) ? "تجهيز مسودة الإعداد" : "Draft my setup"}</Button><span className="eco-muted">{ar(locale) ? "الصوت يأتي لاحقًا؛ النص يعمل الآن." : "Voice comes later; text works now."}</span></div>
        <div className="eco-draft" role="status">
          <div><small>{ar(locale) ? "الدولة" : "Country"}</small><strong>{countryLabels[draft.country][ar(locale) ? 0 : 1]}</strong></div>
          <div><small>{ar(locale) ? "القطاع" : "Sector"}</small><strong>{sectorLabels[draft.sector][ar(locale) ? 0 : 1]}</strong></div>
          <div><small>{ar(locale) ? "الفروع / الموظفون" : "Branches / employees"}</small><strong>{formatNumber(draft.branches, locale)} / {formatNumber(draft.employees, locale)}</strong></div>
          <div><small>{ar(locale) ? "ثقة المسودة" : "Draft confidence"}</small><strong>{formatNumber(draft.confidence, locale)}%</strong></div>
        </div>
        <div className="eco-chips">{draft.modules.map((m) => <span key={m}>{moduleLabels[m]?.[ar(locale) ? 0 : 1] ?? m}</span>)}</div>
        {draft.missing.length > 0 && <p className="eco-warning">{ar(locale) ? "نحتاج توضيح: " : "Needs clarification: "}{draft.missing.join(", ")}</p>}
        <div className="eco-actions">
          <Button kind="secondary" icon="check" onClick={() => decide("approved")}>{ar(locale) ? "اعتماد المسودة محليًا" : "Approve draft locally"}</Button>
          <Button kind="ghost" icon="close" onClick={() => decide("rejected")}>{ar(locale) ? "رفض" : "Reject"}</Button>
          <StatusPill label={decision === "approved" ? (ar(locale) ? "معتمدة كمسودة" : "Draft approved") : decision === "rejected" ? (ar(locale) ? "مرفوضة" : "Rejected") : (ar(locale) ? "بانتظار المراجعة" : "Awaiting review")} tone={decision === "approved" ? "success" : decision === "rejected" ? "danger" : "warning"} />
        </div>
      </section>

      <section className="panel eco-panel" aria-labelledby="intake-title">
        <div className="section-overline">{ar(locale) ? "استقبال المستندات" : "DOCUMENT INTAKE"}</div>
        <h2 id="intake-title">{ar(locale) ? "من مستند إلى مسودة قابلة للمراجعة" : "Document to reviewable draft"}</h2>
        <label className="eco-field"><span>{ar(locale) ? "اسم ملف تجريبي (لا يُرفع شيء)" : "Sample file name (nothing uploads)"}</span><input value={fileName} onChange={(e) => { setFileName(e.target.value); setDocDecision("pending"); }} /></label>
        <div className="eco-draft">
          <div><small>{ar(locale) ? "النوع" : "Kind"}</small><strong>{doc.kind}</strong></div>
          <div><small>{ar(locale) ? "المورد" : "Supplier"}</small><strong>{doc.supplier}</strong></div>
          <div><small>{ar(locale) ? "الإجمالي التجريبي" : "Sample total"}</small><strong>{formatMoney(doc.total, locale, "SAR")}</strong></div>
          <div><small>{ar(locale) ? "ثقة الاستخراج المحاكى" : "Simulated extraction confidence"}</small><strong>{formatNumber(doc.confidence, locale)}%</strong></div>
        </div>
        <p className="eco-warning">{ar(locale) ? "حقول تحتاج تحققًا بشريًا: الرقم الضريبي للمورد وتاريخ الاستحقاق. لا حساب ضريبي نهائي هنا." : "Human verification needed: supplier tax ID and due date. No final tax calculation here."}</p>
        <div className="eco-actions">
          <Button kind="secondary" icon="check" onClick={() => setDocDecision("approved")}>{ar(locale) ? "اعتماد كمسودة" : "Approve as draft"}</Button>
          <Button kind="ghost" icon="close" onClick={() => setDocDecision("rejected")}>{ar(locale) ? "رفض" : "Reject"}</Button>
          <StatusPill label={docDecision === "pending" ? (ar(locale) ? "بانتظار المراجعة" : "Awaiting review") : docDecision} tone={docDecision === "approved" ? "success" : docDecision === "rejected" ? "danger" : "warning"} />
        </div>
      </section>
    </div>
    <AssistantDrafts />
    <div className="eco-grid eco-grid-2"><CashflowPanel /><AnomalyPanel /></div>
    <MonthEndClose />
  </div>;
}

const appCopy: Record<string, { icon: IconName; title: [string, string]; body: [string, string] }> = {
  "whatsapp-intake": { icon: "mail", title: ["استقبال واتساب الذكي", "WhatsApp intake"], body: ["مستندات العملاء تتحول لمسودات اعتماد عبر القناة الرسمية لاحقًا.", "Client documents become approval drafts via the official channel later."] },
  "bank-reconcile": { icon: "trend", title: ["مطابقة بنكية", "Bank reconciliation"], body: ["اقتراحات مطابقة قابلة للمراجعة، بلا ترحيل تلقائي.", "Reviewable matching suggestions, no automatic posting."] },
  "pos-offline": { icon: "receipt", title: ["كاشير دون اتصال", "Offline POS"], body: ["بيع ومخزون ومزامنة عند عودة الاتصال.", "Sales, inventory, and sync when connectivity returns."] },
  "clinic-schedule": { icon: "calendar", title: ["مواعيد العيادات", "Clinic scheduling"], body: ["مواعيد وأقسام وفوترة خدمات للمنشآت الصحية.", "Appointments, departments, and service billing for healthcare."] },
  "delivery-hub": { icon: "building", title: ["مركز التوصيل", "Delivery hub"], body: ["طلبات ومخزون وقنوات بيع في مكان واحد.", "Orders, inventory, and sales channels in one place."] },
  "developer-api": { icon: "plug", title: ["واجهة المطورين", "Developer API"], body: ["API وWebhooks وبيئة اختبار للشركاء.", "API, webhooks, and a partner sandbox."] }
};

export function MarketplaceScreen() {
  const { locale } = useLocale();
  const [query, setQuery] = useState(""); const [category, setCategory] = useState("all");
  const [installed, setInstalled] = useState<string[]>([]);
  useEffect(() => { queueMicrotask(() => setInstalled(stored("sandi-marketplace-preview", []))); }, []);
  const apps = filterCatalog(query, category);
  const toggle = (id: string) => { const next = installed.includes(id) ? installed.filter((x) => x !== id) : [...installed, id]; setInstalled(next); save("sandi-marketplace-preview", next); };
  return <div className="page-stack">
    <PageHeading eyebrow={ar(locale) ? "منظومة سندي" : "SANDI ECOSYSTEM"} title={ar(locale) ? "سوق التطبيقات والتكاملات" : "App marketplace & integrations"} description={ar(locale) ? "تطبيقات قطاعية وموصلات بصلاحيات واضحة قبل التثبيت." : "Sector apps and connectors with clear permissions before install."} />
    <DemoNotice>{ar(locale) ? "كتالوج معاينة اصطناعي: التثبيت هنا محلي فقط، ولا اتصال فعلي بأي مزود أو جهة." : "Synthetic catalog preview: installs are local only, with no real provider/authority connection."}</DemoNotice>
    <div className="eco-filters">
      <label className="wave-search"><Icon name="search" size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={ar(locale) ? "ابحث عن تطبيق..." : "Search apps..."} aria-label={ar(locale) ? "بحث السوق" : "Search marketplace"} /></label>
      <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label={ar(locale) ? "التصنيف" : "Category"}>
        <option value="all">{ar(locale) ? "كل التصنيفات" : "All categories"}</option><option value="ai">AI</option><option value="finance">{ar(locale) ? "مالية" : "Finance"}</option><option value="retail">{ar(locale) ? "تجارة" : "Retail"}</option><option value="health">{ar(locale) ? "صحة" : "Health"}</option><option value="operations">{ar(locale) ? "عمليات" : "Operations"}</option><option value="developer">{ar(locale) ? "مطورون" : "Developer"}</option>
      </select>
    </div>
    {apps.length === 0 ? <EmptyState title={ar(locale) ? "لا تطبيقات مطابقة" : "No matching apps"} description={ar(locale) ? "غيّر البحث أو التصنيف." : "Change the search or category."} /> :
    <div className="eco-grid eco-grid-3">{apps.map((app) => { const copy = appCopy[app.id]; const on = installed.includes(app.id); return <article className="panel eco-card" key={app.id}>
      <span className="eco-card-icon"><Icon name={copy.icon} size={20} /></span>
      <h2>{copy.title[ar(locale) ? 0 : 1]}</h2><p>{copy.body[ar(locale) ? 0 : 1]}</p>
      <div className="eco-chips">{app.permissions.map((p) => <span key={p}>{p}</span>)}</div>
      <div className="eco-card-foot"><strong>{app.price === 0 ? (ar(locale) ? "مجاني" : "Free") : `${formatMoney(app.price, locale, "USD")}/${ar(locale) ? "شهر" : "mo"}`}</strong>
      <Button kind={on ? "ghost" : "secondary"} onClick={() => toggle(app.id)}>{on ? (ar(locale) ? "إزالة المعاينة" : "Remove preview") : (ar(locale) ? "تثبيت معاينة" : "Install preview")}</Button></div>
    </article>; })}</div>}
    <section className="panel eco-panel"><h2>{ar(locale) ? "قاعدة المنظومة" : "Ecosystem rule"}</h2><p>{ar(locale) ? "كل تطبيق يعلن صلاحياته وبياناته وسعره قبل التثبيت، وكل إجراء حساس يحتاج اعتمادًا بشريًا. أفكار عامة من السوق، وتنفيذ سندي أصيل بلا نسخ كود أو تصميم أو علامة منافس." : "Every app declares permissions, data, and price before install; sensitive actions need human approval. General market ideas, original SANDI implementation — no copied competitor code, design, or trademark."}</p></section>
  </div>;
}

export function PartnersScreen() {
  const { locale } = useLocale();
  const [clients, setClients] = useState(25); const [monthly, setMonthly] = useState(100);
  const [applied, setApplied] = useState(false);
  const commission = partnerCommission(clients, monthly);
  const leads = [
    [ar(locale) ? "مكتب خدمات — الرياض" : "Service office — Riyadh", ar(locale) ? "تجربة" : "Trial", "70%"],
    [ar(locale) ? "سلسلة بقالات — جدة" : "Grocery chain — Jeddah", ar(locale) ? "عرض" : "Demo", "45%"],
    [ar(locale) ? "عيادات — الخبر" : "Clinics — Khobar", ar(locale) ? "تأهيل" : "Qualifying", "30%"]
  ];
  return <div className="page-stack">
    <PageHeading eyebrow={ar(locale) ? "النمو بالشركاء" : "PARTNER GROWTH"} title={ar(locale) ? "بوابة الشركاء والوكلاء" : "Partner & agent portal"} description={ar(locale) ? "وكلاء دول وقطاعات يبيعون ويدربون ويدعمون، وسندي يحفظ المنتج والبيانات والملكية." : "Country/sector agents sell, train, and support while SANDI protects product, data, and ownership."} />
    <DemoNotice>{ar(locale) ? "معاينة اصطناعية: لا شركاء أو عملاء أو عمولات حقيقية بعد، ولا اتفاق قبل مراجعة قانونية." : "Synthetic preview: no real partners, clients, or commissions yet; no agreement before legal review."}</DemoNotice>
    <div className="eco-grid eco-grid-2">
      <section className="panel eco-panel"><h2>{ar(locale) ? "حاسبة عمولة توضيحية" : "Illustrative commission calculator"}</h2>
        <label className="eco-field"><span>{ar(locale) ? "عدد العملاء" : "Clients"}: {formatNumber(clients, locale)}</span><input type="range" min="1" max="200" value={clients} onChange={(e) => setClients(Number(e.target.value))} /></label>
        <label className="eco-field"><span>{ar(locale) ? "اشتراك العميل شهريًا (دولار)" : "Monthly per client (USD)"}</span><input type="number" min="0" value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} /></label>
        <div className="eco-draft"><div><small>{ar(locale) ? "إيراد شهري" : "Monthly revenue"}</small><strong>{formatMoney(commission.gross, locale, "USD")}</strong></div><div><small>{ar(locale) ? "عمولة 20%" : "20% commission"}</small><strong>{formatMoney(commission.commission, locale, "USD")}</strong></div><div><small>{ar(locale) ? "سنويًا" : "Annual"}</small><strong>{formatMoney(commission.annual, locale, "USD")}</strong></div></div>
      </section>
      <section className="panel eco-panel"><h2>{ar(locale) ? "خط فرص الوكيل" : "Agent pipeline"}</h2>
        {leads.map(([name, stage, chance]) => <div className="eco-row" key={name}><span><strong>{name}</strong><small>{stage}</small></span><StatusPill label={chance} tone="info" /></div>)}
        <div className="eco-actions"><Button icon="users" onClick={() => { setApplied(true); save("sandi-partner-application-draft", { clients, monthly }); }}>{ar(locale) ? "حفظ طلب شراكة كمسودة" : "Save partner application draft"}</Button>{applied && <StatusPill label={ar(locale) ? "مسودة محلية" : "Local draft"} tone="success" />}</div>
      </section>
    </div>
    <section className="panel eco-panel"><h2>{ar(locale) ? "ما الذي يحصل عليه الشريك؟" : "What partners get"}</h2><div className="eco-chips"><span>{ar(locale) ? "تدريب وشهادة" : "Training & certification"}</span><span>{ar(locale) ? "مواد بيع عربية" : "Arabic sales kit"}</span><span>{ar(locale) ? "بيئة تجربة" : "Sandbox"}</span><span>{ar(locale) ? "دعم تصعيد" : "Escalation support"}</span><span>{ar(locale) ? "منطقة/قطاع واضح" : "Clear territory/sector"}</span></div></section>
  </div>;
}

export function PricingScreen() {
  const { locale } = useLocale();
  const [yearly, setYearly] = useState(false); const [seats, setSeats] = useState(12); const [establishments, setEstablishments] = useState(40);
  const [selected, setSelected] = useState<PlanId>("office");
  const names: Record<PlanId, [string, string]> = { starter: ["البداية", "Starter"], growth: ["النمو", "Growth"], office: ["المكاتب", "Office"], enterprise: ["المؤسسات", "Enterprise"] };
  return <div className="page-stack">
    <PageHeading eyebrow={ar(locale) ? "باقات سندي" : "SANDI PLANS"} title={ar(locale) ? "الأسعار والباقات" : "Pricing & plans"} description={ar(locale) ? "ابدأ صغيرًا وادفع حسب المستخدمين والمنشآت، بلا مفاجآت." : "Start small and pay by seats and establishments, without surprises."} />
    <DemoNotice>{ar(locale) ? "أسعار معاينة للتجربة فقط، ليست عرضًا تجاريًا أو دفعًا فعليًا." : "Preview prices for evaluation only — not a commercial offer or checkout."}</DemoNotice>
    <div className="eco-filters">
      <label className="eco-field"><span>{ar(locale) ? "المستخدمون" : "Seats"}: {formatNumber(seats, locale)}</span><input type="range" min="1" max="150" value={seats} onChange={(e) => setSeats(Number(e.target.value))} /></label>
      <label className="eco-field"><span>{ar(locale) ? "المنشآت" : "Establishments"}: {formatNumber(establishments, locale)}</span><input type="range" min="1" max="600" value={establishments} onChange={(e) => setEstablishments(Number(e.target.value))} /></label>
      <label className="eco-toggle"><input type="checkbox" checked={yearly} onChange={(e) => setYearly(e.target.checked)} /><span>{ar(locale) ? "دفع سنوي — خصم معاينة 15%" : "Yearly billing — 15% preview discount"}</span></label>
    </div>
    <div className="eco-grid eco-grid-4">{(Object.keys(plans) as PlanId[]).map((id) => { const quote = planQuote(id, seats, establishments, yearly); const active = selected === id; return <article className={`panel eco-card ${active ? "eco-card-active" : ""}`} key={id}>
      <StatusPill label={id === "office" ? (ar(locale) ? "الأقرب للمكاتب" : "Best for offices") : names[id][ar(locale) ? 0 : 1]} tone={id === "office" ? "success" : "neutral"} />
      <h2>{names[id][ar(locale) ? 0 : 1]}</h2>
      <p className="eco-price">{formatMoney(quote.billed, locale, "USD")}<small> / {yearly ? (ar(locale) ? "سنة" : "year") : (ar(locale) ? "شهر" : "month")}</small></p>
      <p>{ar(locale) ? `يشمل ${plans[id].includedSeats} مستخدمين و${plans[id].includedEstablishments} منشأة` : `Includes ${plans[id].includedSeats} seats and ${plans[id].includedEstablishments} establishments`}</p>
      {yearly && <p className="eco-muted">{ar(locale) ? "توفير معاينة" : "Preview saving"}: {formatMoney(quote.yearlySaving, locale, "USD")}</p>}
      <Button kind={active ? "primary" : "secondary"} onClick={() => { setSelected(id); save("sandi-plan-preview", id); }}>{active ? (ar(locale) ? "مختارة كمعاينة" : "Selected preview") : (ar(locale) ? "اختيار" : "Choose")}</Button>
    </article>; })}</div>
    <section className="panel eco-panel"><h2>{ar(locale) ? "كل الباقات تشمل" : "Every plan includes"}</h2><div className="eco-chips"><span>{ar(locale) ? "عربي RTL وإنجليزي" : "Arabic RTL & English"}</span><span>{ar(locale) ? "رادار امتثال" : "Compliance radar"}</span><span>{ar(locale) ? "مسودات ذكاء باعتماد" : "Approval-gated AI drafts"}</span><span>{ar(locale) ? "نسخ احتياطي عند الإنتاج" : "Backups in production"}</span><span>{ar(locale) ? "حزم دول وقطاعات" : "Country & sector packs"}</span></div>
    <p><Link href="/partners/">{ar(locale) ? "هل تبيع لعملاء في دولتك؟ جرّب بوابة الشركاء" : "Selling in your country? Try the partner portal"} <Icon name="arrow" size={14} /></Link></p></section>
  </div>;
}
