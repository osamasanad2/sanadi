"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Avatar, Button, EmptyState, StatusPill } from "@/components/ui";
import { Icon } from "@/components/icon";
import {
  demoClients,
  demoInvoiceStatusCounts,
  demoInvoices,
  invoiceStatusOrder,
  type InvoiceStatus
} from "@/data/demo";
import { useLocale } from "@/i18n/locale-context";
import { formatMoney, formatNumber } from "@/i18n/format";
import {
  anomalyFlags,
  canTransitionInvoice,
  cashflowNet,
  cashflowWeeks,
  clientHealth,
  closeChecklist,
  closeProgress,
  complianceItems,
  healthBand,
  invoiceTransitions,
  latePaymentRisks,
  sortCompliance,
  type ComplianceKind,
  type Priority
} from "./insights";

function clientName(clientId: string, locale: "ar" | "en") {
  const client = demoClients.find((item) => item.id === clientId) ?? demoClients[0];
  return locale === "ar" ? client.tradeName : client.tradeNameEn;
}

function priorityLabel(priority: Priority, locale: "ar" | "en") {
  const labels = {
    critical: locale === "ar" ? "حرجة" : "Critical",
    high: locale === "ar" ? "عالية" : "High",
    medium: locale === "ar" ? "متوسطة" : "Medium",
    low: locale === "ar" ? "منخفضة" : "Low"
  };
  return labels[priority];
}

function priorityTone(priority: Priority): "danger" | "warning" | "info" | "neutral" {
  if (priority === "critical") return "danger";
  if (priority === "high") return "warning";
  if (priority === "medium") return "info";
  return "neutral";
}

function useStoredState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    // localStorage is external; read after mount so static HTML hydrates cleanly.
    queueMicrotask(() => {
      try {
        const raw = window.localStorage.getItem(key);
        if (raw) setValue(JSON.parse(raw) as T);
      } catch {
        // Local preview storage is optional; invalid data falls back safely.
      }
      setHydrated(true);
    });
  }, [key]);
  const update = (next: T | ((current: T) => T)) => {
    setValue((current) => {
      const resolved = typeof next === "function" ? (next as (value: T) => T)(current) : next;
      try { window.localStorage.setItem(key, JSON.stringify(resolved)); } catch { /* browser-only preview */ }
      return resolved;
    });
  };
  return { value, update, hydrated };
}

export function ComplianceRadar({ compact = false }: { compact?: boolean }) {
  const { locale } = useLocale();
  const [kind, setKind] = useState<"all" | ComplianceKind>("all");
  const [query, setQuery] = useState("");
  const items = useMemo(() => sortCompliance(complianceItems).filter((item) => {
    const text = `${locale === "ar" ? item.titleAr : item.titleEn} ${locale === "ar" ? item.detailAr : item.detailEn} ${clientName(item.clientId, locale)}`.toLocaleLowerCase(locale);
    return (kind === "all" || item.kind === kind) && text.includes(query.toLocaleLowerCase(locale));
  }), [kind, locale, query]);
  const visible = compact ? items.slice(0, 4) : items;

  return (
    <section className="panel wave-panel" aria-labelledby="compliance-radar-title">
      <div className="panel-heading wave-heading">
        <div>
          <div className="section-overline">{locale === "ar" ? "رادار الامتثال" : "COMPLIANCE RADAR"}</div>
          <h2 id="compliance-radar-title">{locale === "ar" ? "التسجيلات والتفويضات والمواعيد" : "Registrations, authorizations & deadlines"}</h2>
          <p className="wave-subtitle">{locale === "ar" ? "مرتبة بالأولوية والاستحقاق · بيانات اصطناعية محلية" : "Sorted by priority and due date · synthetic local data"}</p>
        </div>
        <span className="counter-badge" aria-label={locale === "ar" ? `${items.length} تنبيهات` : `${items.length} alerts`}>{formatNumber(items.length, locale)}</span>
      </div>
      {!compact && (
        <div className="wave-filters">
          <label className="wave-search"><Icon name="search" size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={locale === "ar" ? "ابحث في الرادار..." : "Search radar..."} aria-label={locale === "ar" ? "بحث رادار الامتثال" : "Search compliance radar"} /></label>
          <select value={kind} onChange={(event) => setKind(event.target.value as "all" | ComplianceKind)} aria-label={locale === "ar" ? "نوع التنبيه" : "Alert type"}>
            <option value="all">{locale === "ar" ? "كل الأنواع" : "All types"}</option>
            <option value="registration">{locale === "ar" ? "تسجيلات ضريبية" : "Tax registrations"}</option>
            <option value="authorization">{locale === "ar" ? "تفويضات" : "Authorizations"}</option>
            <option value="deadline">{locale === "ar" ? "مواعيد" : "Deadlines"}</option>
            <option value="document">{locale === "ar" ? "مستندات" : "Documents"}</option>
          </select>
        </div>
      )}
      <div className="radar-list">
        {visible.map((item) => (
          <Link className={`radar-item radar-${item.priority}`} href={item.href} key={item.id}>
            <span className="radar-icon"><Icon name={item.kind === "authorization" ? "shield" : item.kind === "deadline" ? "calendar" : item.kind === "document" ? "file" : "receipt"} size={17} /></span>
            <span className="radar-copy"><strong>{locale === "ar" ? item.titleAr : item.titleEn}</strong><small>{locale === "ar" ? item.detailAr : item.detailEn}</small></span>
            <span className="radar-due"><strong>{formatNumber(item.dueInDays, locale)}</strong><small>{locale === "ar" ? "يومًا" : "days"}</small></span>
            <StatusPill label={priorityLabel(item.priority, locale)} tone={priorityTone(item.priority)} />
          </Link>
        ))}
      </div>
      {!visible.length && <EmptyState title={locale === "ar" ? "لا تنبيهات مطابقة" : "No matching alerts"} description={locale === "ar" ? "غيّر البحث أو نوع التنبيه." : "Change the search or alert type."} action={<Button kind="secondary" onClick={() => { setQuery(""); setKind("all"); }}>{locale === "ar" ? "مسح عوامل التصفية" : "Clear filters"}</Button>} />}
    </section>
  );
}

export function MonthEndClose({ fixedClientId }: { fixedClientId?: string }) {
  const { locale } = useLocale();
  const [clientId, setClientId] = useState(fixedClientId ?? demoClients[0].id);
  const activeClientId = fixedClientId ?? clientId;
  const storage = useStoredState<string[]>(`sandi-month-close:${activeClientId}`, []);
  const progress = closeProgress(storage.value);
  const toggle = (id: string) => storage.update((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);

  return (
    <section className="panel wave-panel" aria-labelledby="month-close-title">
      <div className="panel-heading wave-heading">
        <div>
          <div className="section-overline">{locale === "ar" ? "إقفال نهاية الشهر" : "MONTH-END CLOSE"}</div>
          <h2 id="month-close-title">{locale === "ar" ? "قائمة إقفال لكل منشأة" : "Close checklist per establishment"}</h2>
          <p className="wave-subtitle">{locale === "ar" ? "تُحفظ في هذا المتصفح فقط · لا ترحيل محاسبي فعلي" : "Saved in this browser only · no accounting posting"}</p>
        </div>
        <strong className="wave-progress-number">{formatNumber(progress, locale)}%</strong>
      </div>
      {!fixedClientId && (
        <label className="wave-field"><span>{locale === "ar" ? "المنشأة" : "Establishment"}</span>
          <select value={clientId} onChange={(event) => setClientId(event.target.value)}>
            {demoClients.map((client) => <option key={client.id} value={client.id}>{clientName(client.id, locale)}</option>)}
          </select>
        </label>
      )}
      <div className="wave-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label={locale === "ar" ? "تقدم الإقفال" : "Close progress"}><span style={{ width: `${progress}%` }} /></div>
      <div className="close-list">
        {closeChecklist.map((item) => {
          const done = storage.value.includes(item.id);
          return (
            <label className={`close-item ${done ? "close-done" : ""}`} key={item.id}>
              <input type="checkbox" checked={done} onChange={() => toggle(item.id)} disabled={!storage.hydrated} />
              <span className="close-check" aria-hidden="true">{done && <Icon name="check" size={13} />}</span>
              <span>{locale === "ar" ? item.labelAr : item.labelEn}</span>
            </label>
          );
        })}
      </div>
      <div className="wave-actions">
        <span role="status">{progress === 100 ? (locale === "ar" ? "جاهز للاعتماد التجريبي" : "Ready for demo approval") : (locale === "ar" ? `${formatNumber(storage.value.length, locale)} من ${formatNumber(closeChecklist.length, locale)} مكتملة` : `${formatNumber(storage.value.length, locale)} of ${formatNumber(closeChecklist.length, locale)} complete`)}</span>
        <Button kind="secondary" onClick={() => storage.update([])}>{locale === "ar" ? "إعادة تعيين" : "Reset"}</Button>
      </div>
    </section>
  );
}

export function HealthScores() {
  const { locale } = useLocale();
  const [band, setBand] = useState<"all" | "healthy" | "watch" | "risk">("all");
  const rows = clientHealth.filter((item) => band === "all" || healthBand(item.score) === band).sort((a, b) => a.score - b.score);
  return (
    <section className="panel wave-panel" aria-labelledby="health-title">
      <div className="panel-heading wave-heading">
        <div><div className="section-overline">{locale === "ar" ? "صحة المنشآت" : "CLIENT HEALTH"}</div><h2 id="health-title">{locale === "ar" ? "مؤشر صحة العميل" : "Client health score"}</h2><p className="wave-subtitle">{locale === "ar" ? "مؤشر توضيحي من بيانات اصطناعية، وليس تقييمًا ائتمانيًا" : "Illustrative synthetic score, not a credit rating"}</p></div>
        <select value={band} onChange={(event) => setBand(event.target.value as typeof band)} aria-label={locale === "ar" ? "نطاق الصحة" : "Health band"}>
          <option value="all">{locale === "ar" ? "كل النطاقات" : "All bands"}</option>
          <option value="healthy">{locale === "ar" ? "سليمة" : "Healthy"}</option>
          <option value="watch">{locale === "ar" ? "مراقبة" : "Watch"}</option>
          <option value="risk">{locale === "ar" ? "تحتاج تدخلًا" : "Needs action"}</option>
        </select>
      </div>
      <div className="health-list">
        {rows.map((item) => {
          const state = healthBand(item.score);
          return (
            <article className="health-row" key={item.clientId}>
              <Avatar name={clientName(item.clientId, locale)} small color={state === "risk" ? "gold" : "teal"} />
              <div className="health-main">
                <div className="health-title"><Link href={`/clients/${item.clientId}/`}>{clientName(item.clientId, locale)}</Link><StatusPill label={state === "healthy" ? (locale === "ar" ? "سليمة" : "Healthy") : state === "watch" ? (locale === "ar" ? "مراقبة" : "Watch") : (locale === "ar" ? "تحتاج تدخلًا" : "Needs action")} tone={state === "healthy" ? "success" : state === "watch" ? "warning" : "danger"} /></div>
                <div className="health-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={item.score} aria-label={`${clientName(item.clientId, locale)} ${item.score}`}><span className={`health-fill health-${state}`} style={{ width: `${item.score}%` }} /></div>
                <div className="health-factors">{item.factors.map((factor) => <span key={factor.labelEn}>{locale === "ar" ? factor.labelAr : factor.labelEn} <strong>{formatNumber(factor.score, locale)}</strong></span>)}</div>
              </div>
              <strong className="health-score">{formatNumber(item.score, locale)}</strong>
            </article>
          );
        })}
      </div>
      {!rows.length && <EmptyState title={locale === "ar" ? "لا منشآت في هذا النطاق" : "No clients in this band"} description={locale === "ar" ? "اختر نطاقًا آخر." : "Choose another band."} />}
    </section>
  );
}

export function CashflowPanel() {
  const { locale } = useLocale();
  const max = Math.max(...cashflowWeeks.flatMap((week) => [week.inflow, week.outflow]));
  return (
    <section className="panel wave-panel" aria-labelledby="cashflow-title">
      <div className="panel-heading wave-heading">
        <div><div className="section-overline">{locale === "ar" ? "التدفق والمخاطر" : "CASHFLOW & RISK"}</div><h2 id="cashflow-title">{locale === "ar" ? "توقع تدفق نقدي تجريبي" : "Synthetic cashflow forecast"}</h2><p className="wave-subtitle">{locale === "ar" ? "ليس توقعًا ماليًا معتمدًا · بيانات اصطناعية" : "Not an approved financial forecast · synthetic data"}</p></div>
        <div className="cashflow-net"><small>{locale === "ar" ? "صافي 4 أسابيع" : "4-week net"}</small><strong>{formatMoney(cashflowNet(cashflowWeeks), locale)}</strong></div>
      </div>
      <div className="cashflow-chart" role="img" aria-label={cashflowWeeks.map((week) => `${locale === "ar" ? week.labelAr : week.labelEn}: ${formatMoney(week.inflow, locale)} / ${formatMoney(week.outflow, locale)}`).join(", ")}>
        {cashflowWeeks.map((week) => (
          <div className="cashflow-week" key={week.labelEn}>
            <div className="cashflow-bars"><span className="cash-in" style={{ height: `${Math.round((week.inflow / max) * 100)}%` }} /><span className="cash-out" style={{ height: `${Math.round((week.outflow / max) * 100)}%` }} /></div>
            <small>{locale === "ar" ? week.labelAr : week.labelEn}</small>
            <strong>{formatMoney(week.inflow - week.outflow, locale)}</strong>
          </div>
        ))}
      </div>
      <div className="wave-legend"><span><i className="legend-in" />{locale === "ar" ? "وارد" : "Inflow"}</span><span><i className="legend-out" />{locale === "ar" ? "صادر" : "Outflow"}</span></div>
      <h3 className="wave-subheading">{locale === "ar" ? "مخاطر تأخر السداد" : "Late-payment risk"}</h3>
      <div className="risk-list">
        {latePaymentRisks.map((risk) => (
          <Link href={`/clients/${risk.clientId}/`} className="risk-row" key={risk.clientId}>
            <span><strong>{clientName(risk.clientId, locale)}</strong><small>{formatNumber(risk.daysLate, locale)} {locale === "ar" ? "يوم تأخر تجريبي" : "demo days late"}</small></span>
            <strong>{formatMoney(risk.amount, locale)}</strong>
            <StatusPill label={risk.risk === "high" ? (locale === "ar" ? "عالية" : "High") : risk.risk === "medium" ? (locale === "ar" ? "متوسطة" : "Medium") : (locale === "ar" ? "منخفضة" : "Low")} tone={risk.risk === "high" ? "danger" : risk.risk === "medium" ? "warning" : "success"} />
          </Link>
        ))}
      </div>
    </section>
  );
}

export function AnomalyPanel() {
  const { locale } = useLocale();
  const dismissedState = useStoredState<string[]>("sandi-anomalies-dismissed", []);
  const dismissed = dismissedState.value;
  const setDismissed = dismissedState.update;
  const visible = anomalyFlags.filter((item) => !dismissed.includes(item.id));
  return (
    <section className="panel wave-panel" aria-labelledby="anomaly-title">
      <div className="panel-heading wave-heading">
        <div><div className="section-overline">{locale === "ar" ? "التكرار والشذوذ" : "DUPLICATES & ANOMALIES"}</div><h2 id="anomaly-title">{locale === "ar" ? "تنبيهات تحتاج مراجعة بشرية" : "Flags needing human review"}</h2><p className="wave-subtitle">{locale === "ar" ? "لا حذف أو تعديل تلقائيًا" : "No automatic deletion or correction"}</p></div>
        <span className="counter-badge">{formatNumber(visible.length, locale)}</span>
      </div>
      <div className="anomaly-list">
        {visible.map((item) => (
          <article className="anomaly-row" key={item.id}>
            <span className="radar-icon"><Icon name="alert" size={16} /></span>
            <div><strong>{locale === "ar" ? item.titleAr : item.titleEn}</strong><small>{locale === "ar" ? item.detailAr : item.detailEn}</small></div>
            <StatusPill label={priorityLabel(item.severity, locale)} tone={priorityTone(item.severity)} />
            <Link className="text-link" href={item.href}>{locale === "ar" ? "مراجعة" : "Review"}</Link>
            <button className="icon-button compact" aria-label={locale === "ar" ? "إخفاء التنبيه محليًا" : "Dismiss flag locally"} onClick={() => setDismissed((current) => [...current, item.id])}><Icon name="close" size={14} /></button>
          </article>
        ))}
      </div>
      {!visible.length && <EmptyState icon="checkCircle" title={locale === "ar" ? "لا تنبيهات ظاهرة" : "No visible flags"} description={locale === "ar" ? "أخفيتها محليًا في هذا المتصفح." : "You dismissed them locally in this browser."} action={<Button kind="secondary" onClick={() => setDismissed([])}>{locale === "ar" ? "إظهارها مجددًا" : "Show again"}</Button>} />}
    </section>
  );
}

type DraftDecision = "pending" | "approved" | "rejected";

export function AssistantDrafts() {
  const { locale } = useLocale();
  const decisions = useStoredState<Record<string, DraftDecision>>("sandi-assistant-drafts", {});
  const rejected = demoInvoiceStatusCounts.rejected + demoInvoiceStatusCounts.failed;
  const drafts = [
    {
      id: "morning",
      titleAr: "مسودة إحاطة صباحية للمكتب",
      titleEn: "Draft morning office briefing",
      bodyAr: `اليوم: ${formatNumber(rejected, locale)} فاتورة تحتاج متابعة، وتفويض واحد حرج، و${formatNumber(demoInvoiceStatusCounts.pending_submission, locale)} بانتظار الإرسال في البيانات التجريبية.`,
      bodyEn: `Today: ${formatNumber(rejected, locale)} invoices need follow-up, one critical authorization, and ${formatNumber(demoInvoiceStatusCounts.pending_submission, locale)} pending submission in demo data.`
    },
    {
      id: "rejected",
      titleAr: "مسودة تشخيص فاتورة مرفوضة",
      titleEn: "Draft rejected-invoice diagnosis",
      bodyAr: "راجع بيانات المشتري والمبالغ والضريبة، ثم أعد الفاتورة إلى مسودة محلية للمراجعة. لا إرسال فعلي ولا اتصال بـZATCA.",
      bodyEn: "Review buyer data, amounts, and tax, then return the invoice to a local draft for review. No real submission or ZATCA connection."
    },
    {
      id: "followup",
      titleAr: "مسودة رسالة متابعة للعميل",
      titleEn: "Draft client follow-up message",
      bodyAr: "نرجو استكمال مستند التسجيل الناقص حتى نكمل مراجعة ملف المنشأة. الرسالة لن تُرسل من هذه المعاينة.",
      bodyEn: "Please complete the missing registration document so we can finish reviewing the client file. This preview will not send the message."
    }
  ];
  const decide = (id: string, decision: DraftDecision) => decisions.update((current) => ({ ...current, [id]: decision }));
  return (
    <section className="panel wave-panel assistant-drafts" aria-labelledby="assistant-drafts-title">
      <div className="panel-heading wave-heading">
        <div><div className="section-overline">{locale === "ar" ? "مساعد المكتب · مسودات فقط" : "AI OFFICE ASSISTANT · DRAFT ONLY"}</div><h2 id="assistant-drafts-title">{locale === "ar" ? "إحاطة وتشخيص بانتظار اعتمادك" : "Briefing and diagnosis awaiting approval"}</h2><p className="wave-subtitle">{locale === "ar" ? "واجهة تجريبية غير متصلة بنموذج ذكاء اصطناعي، ولا تنفذ أي إجراء" : "Disconnected demo UI, not connected to an AI model, and executes nothing"}</p></div>
        <StatusPill label={locale === "ar" ? "بدون تنفيذ" : "No execution"} tone="info" />
      </div>
      <div className="draft-grid">
        {drafts.map((draft) => {
          const decision = decisions.value[draft.id] ?? "pending";
          return (
            <article className="draft-card" key={draft.id}>
              <div className="draft-card-head"><span className="radar-icon"><Icon name="spark" size={16} /></span><strong>{locale === "ar" ? draft.titleAr : draft.titleEn}</strong></div>
              <p>{locale === "ar" ? draft.bodyAr : draft.bodyEn}</p>
              <div className="draft-actions">
                <StatusPill label={decision === "approved" ? (locale === "ar" ? "اعتمدت المسودة محليًا" : "Draft approved locally") : decision === "rejected" ? (locale === "ar" ? "رفضت المسودة" : "Draft rejected") : (locale === "ar" ? "بانتظار القرار" : "Awaiting decision")} tone={decision === "approved" ? "success" : decision === "rejected" ? "danger" : "warning"} />
                <button className="wave-small-button" onClick={() => decide(draft.id, "approved")}>{locale === "ar" ? "اعتماد المسودة" : "Approve draft"}</button>
                <button className="wave-small-button wave-small-muted" onClick={() => decide(draft.id, "rejected")}>{locale === "ar" ? "رفض" : "Reject"}</button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function ReportsExplorer() {
  const { locale } = useLocale();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | InvoiceStatus>("all");
  const [kind, setKind] = useState("all");
  const rows = demoInvoices.filter((invoice) => {
    const text = `${invoice.number} ${clientName(invoice.clientId, locale)}`.toLocaleLowerCase(locale);
    return text.includes(query.toLocaleLowerCase(locale)) && (status === "all" || invoice.status === status) && (kind === "all" || invoice.kind === kind);
  });
  const total = rows.reduce((sum, invoice) => sum + invoice.amount, 0);
  const tax = rows.reduce((sum, invoice) => sum + invoice.tax, 0);
  const exportCsv = () => {
    const csv = ["invoice,client,status,kind,amount,tax", ...rows.map((invoice) => [invoice.number, clientName(invoice.clientId, "en"), invoice.status, invoice.kind, invoice.amount, invoice.tax].join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "sandi-synthetic-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section className="panel wave-panel" aria-labelledby="reports-explorer-title">
      <div className="panel-heading wave-heading">
        <div><div className="section-overline">{locale === "ar" ? "مستكشف التقارير" : "REPORTS EXPLORER"}</div><h2 id="reports-explorer-title">{locale === "ar" ? "بحث وتصفية وتصدير محلي" : "Search, filter & local export"}</h2><p className="wave-subtitle">{locale === "ar" ? "عينة فواتير اصطناعية فقط" : "Synthetic invoice sample only"}</p></div>
        <Button kind="secondary" icon="download" onClick={exportCsv}>{locale === "ar" ? "تصدير CSV" : "Export CSV"}</Button>
      </div>
      <div className="wave-filters wave-filters-three">
        <label className="wave-search"><Icon name="search" size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={locale === "ar" ? "رقم الفاتورة أو المنشأة..." : "Invoice number or client..."} aria-label={locale === "ar" ? "بحث التقارير" : "Search reports"} /></label>
        <select value={status} onChange={(event) => setStatus(event.target.value as "all" | InvoiceStatus)} aria-label={locale === "ar" ? "حالة الفاتورة" : "Invoice status"}>
          <option value="all">{locale === "ar" ? "كل الحالات" : "All statuses"}</option>
          {invoiceStatusOrder.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}
        </select>
        <select value={kind} onChange={(event) => setKind(event.target.value)} aria-label={locale === "ar" ? "نوع الفاتورة" : "Invoice kind"}>
          <option value="all">{locale === "ar" ? "كل الأنواع" : "All kinds"}</option>
          <option value="standard">{locale === "ar" ? "قياسية" : "Standard"}</option>
          <option value="simplified">{locale === "ar" ? "مبسطة" : "Simplified"}</option>
          <option value="credit">{locale === "ar" ? "إشعار دائن" : "Credit note"}</option>
          <option value="debit">{locale === "ar" ? "إشعار مدين" : "Debit note"}</option>
        </select>
      </div>
      <div className="report-explorer-summary" role="status">
        <span><small>{locale === "ar" ? "الصفوف" : "Rows"}</small><strong>{formatNumber(rows.length, locale)}</strong></span>
        <span><small>{locale === "ar" ? "الإجمالي" : "Total"}</small><strong>{formatMoney(total, locale)}</strong></span>
        <span><small>{locale === "ar" ? "الضريبة" : "Tax"}</small><strong>{formatMoney(tax, locale)}</strong></span>
      </div>
      <div className="report-row-list">
        {rows.map((invoice) => (
          <Link href={`/invoices/${invoice.id}/`} className="report-row" key={invoice.id}>
            <span className="mono-cell">{invoice.number}</span><span>{clientName(invoice.clientId, locale)}</span>
            <StatusPill label={invoice.status.replaceAll("_", " ")} tone={invoice.status === "rejected" || invoice.status === "failed" ? "danger" : invoice.status === "cleared" || invoice.status === "reported" ? "success" : "warning"} />
            <strong>{formatMoney(invoice.amount, locale)}</strong>
          </Link>
        ))}
      </div>
      {!rows.length && <EmptyState title={locale === "ar" ? "لا نتائج" : "No results"} description={locale === "ar" ? "غيّر البحث أو عوامل التصفية." : "Change search or filters."} action={<Button kind="secondary" onClick={() => { setQuery(""); setStatus("all"); setKind("all"); }}>{locale === "ar" ? "مسح الكل" : "Clear all"}</Button>} />}
    </section>
  );
}

const statusLabels: Record<InvoiceStatus, { ar: string; en: string }> = {
  draft: { ar: "مسودة", en: "Draft" },
  validating: { ar: "قيد التحقق", en: "Validating" },
  pending_submission: { ar: "بانتظار الإرسال", en: "Pending submission" },
  cleared: { ar: "مخلّصة تجريبيًا", en: "Cleared (demo)" },
  reported: { ar: "مُبلّغ عنها تجريبيًا", en: "Reported (demo)" },
  rejected: { ar: "مرفوضة", en: "Rejected" },
  failed: { ar: "فاشلة", en: "Failed" }
};

export function InvoiceWorkflow({ invoiceId, initialStatus }: { invoiceId: string; initialStatus: InvoiceStatus }) {
  const { locale } = useLocale();
  const stored = useStoredState<InvoiceStatus>(`sandi-invoice-state:${invoiceId}`, initialStatus);
  const current = stored.hydrated ? stored.value : initialStatus;
  const nextStates = invoiceTransitions[current];
  return (
    <section className="panel wave-panel" aria-labelledby="invoice-workflow-title">
      <div className="panel-heading wave-heading">
        <div><div className="section-overline">{locale === "ar" ? "سير عمل محلي" : "LOCAL WORKFLOW"}</div><h2 id="invoice-workflow-title">{locale === "ar" ? "إجراءات حالة الفاتورة" : "Invoice state actions"}</h2><p className="wave-subtitle">{locale === "ar" ? "تتغير الحالة في هذا المتصفح فقط؛ لا إرسال إلى ZATCA" : "State changes in this browser only; nothing is sent to ZATCA"}</p></div>
        <StatusPill label={statusLabels[current][locale]} tone={current === "rejected" || current === "failed" ? "danger" : current === "cleared" || current === "reported" ? "success" : "warning"} />
      </div>
      <div className="workflow-steps" aria-label={locale === "ar" ? "حالات الفاتورة" : "Invoice states"}>
        {invoiceStatusOrder.map((status) => <span className={status === current ? "workflow-current" : ""} key={status}>{statusLabels[status][locale]}</span>)}
      </div>
      {nextStates.length ? (
        <div className="wave-actions">
          <span>{locale === "ar" ? "الانتقالات المحلية المسموحة:" : "Allowed local transitions:"}</span>
          <span className="workflow-buttons">{nextStates.map((status) => <Button key={status} kind="secondary" onClick={() => { if (canTransitionInvoice(current, status)) stored.update(status); }}>{locale === "ar" ? `إلى ${statusLabels[status].ar}` : `Move to ${statusLabels[status].en}`}</Button>)}</span>
        </div>
      ) : <p className="wave-note" role="status">{locale === "ar" ? "حالة نهائية في هذا النموذج التجريبي؛ لا انتقالات للخلف." : "Terminal state in this demo model; no backward transitions."}</p>}
      <button className="text-link wave-reset" onClick={() => stored.update(initialStatus)}>{locale === "ar" ? "استعادة الحالة الأصلية" : "Restore original state"}</button>
    </section>
  );
}

const permissionRows = [
  { id: "clients", ar: "عرض المنشآت المسندة", en: "View assigned clients" },
  { id: "invoices", ar: "إنشاء ومراجعة الفواتير", en: "Create and review invoices" },
  { id: "imports", ar: "استيراد Excel", en: "Excel import" },
  { id: "reports", ar: "التقارير والتصدير", en: "Reports and export" },
  { id: "settings", ar: "إعدادات المكتب", en: "Office settings" }
];
const roleColumns = [
  { id: "manager", ar: "مدير", en: "Manager" },
  { id: "accountant", ar: "محاسب", en: "Accountant" },
  { id: "viewer", ar: "مشاهد", en: "Viewer" }
];

export function TeamPermissionsMatrix() {
  const { locale } = useLocale();
  const initial = Object.fromEntries(permissionRows.flatMap((row) => roleColumns.map((role) => [`${row.id}:${role.id}`, role.id === "manager" || (role.id === "accountant" && row.id !== "settings") || (role.id === "viewer" && row.id === "clients")])));
  const matrix = useStoredState<Record<string, boolean>>("sandi-permission-matrix", initial);
  return (
    <section className="panel wave-panel" aria-labelledby="permissions-title">
      <div className="panel-heading wave-heading">
        <div><div className="section-overline">{locale === "ar" ? "مصفوفة الصلاحيات" : "PERMISSION MATRIX"}</div><h2 id="permissions-title">{locale === "ar" ? "أدوار المكتب التجريبية" : "Demo office roles"}</h2><p className="wave-subtitle">{locale === "ar" ? "تُحفظ محليًا للتوضيح ولا تفرض وصولًا فعليًا" : "Saved locally for illustration; enforces no real access"}</p></div>
        <Button kind="secondary" onClick={() => matrix.update(initial)}>{locale === "ar" ? "الافتراضي" : "Reset defaults"}</Button>
      </div>
      <div className="permission-matrix" role="table" aria-label={locale === "ar" ? "مصفوفة صلاحيات تجريبية" : "Demo permission matrix"}>
        <div className="permission-row permission-head" role="row"><span>{locale === "ar" ? "الصلاحية" : "Permission"}</span>{roleColumns.map((role) => <strong key={role.id}>{locale === "ar" ? role.ar : role.en}</strong>)}</div>
        {permissionRows.map((row) => (
          <div className="permission-row" role="row" key={row.id}>
            <span>{locale === "ar" ? row.ar : row.en}</span>
            {roleColumns.map((role) => {
              const key = `${row.id}:${role.id}`;
              const checked = Boolean(matrix.value[key]);
              return <label key={key}><input type="checkbox" checked={checked} onChange={() => matrix.update((current) => ({ ...current, [key]: !checked }))} aria-label={`${locale === "ar" ? row.ar : row.en} — ${locale === "ar" ? role.ar : role.en}`} /><span aria-hidden="true">{checked ? "✓" : "—"}</span></label>;
            })}
          </div>
        ))}
      </div>
    </section>
  );
}

export function SettingsExtras() {
  const { locale } = useLocale();
  const prefs = useStoredState("sandi-office-preferences", { radar: true, closeReminders: true, anomaly: true, compact: false });
  const toggle = (key: keyof typeof prefs.value) => prefs.update((current) => ({ ...current, [key]: !current[key] }));
  const options = [
    { key: "radar" as const, ar: "تنبيهات رادار الامتثال", en: "Compliance radar alerts", detailAr: "تسجيلات وتفويضات ومواعيد", detailEn: "Registrations, authorizations, deadlines" },
    { key: "closeReminders" as const, ar: "تذكير إقفال نهاية الشهر", en: "Month-end close reminders", detailAr: "حسب المنشأة والمسؤول", detailEn: "By establishment and owner" },
    { key: "anomaly" as const, ar: "تنبيهات التكرار والشذوذ", en: "Duplicate and anomaly flags", detailAr: "مراجعة بشرية قبل أي إجراء", detailEn: "Human review before any action" },
    { key: "compact" as const, ar: "تفضيل عرض مدمج", en: "Compact display preference", detailAr: "تفضيل محلي تجريبي", detailEn: "Local demo preference" }
  ];
  return (
    <section className="panel wave-panel" aria-labelledby="settings-extras-title">
      <div className="panel-heading wave-heading"><div><div className="section-overline">{locale === "ar" ? "تنبيهات المكتب" : "OFFICE ALERTS"}</div><h2 id="settings-extras-title">{locale === "ar" ? "تفضيلات محلية" : "Local preferences"}</h2><p className="wave-subtitle">{locale === "ar" ? "لا تُرسل إشعارات فعلية من المعاينة" : "The preview sends no real notifications"}</p></div></div>
      <div className="settings-toggle-list">
        {options.map((option) => (
          <label className="settings-toggle" key={option.key}>
            <span><strong>{locale === "ar" ? option.ar : option.en}</strong><small>{locale === "ar" ? option.detailAr : option.detailEn}</small></span>
            <input type="checkbox" checked={prefs.value[option.key]} onChange={() => toggle(option.key)} />
            <span className="toggle-track" aria-hidden="true"><i /></span>
          </label>
        ))}
      </div>
    </section>
  );
}
