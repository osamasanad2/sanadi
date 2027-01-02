"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import { Avatar, Button, DemoNotice, EmptyState, ErrorState, LoadingState, PageHeading, StatusPill, TableFrame } from "@/components/ui";
import { Icon } from "@/components/icon";
import { demoClients, demoInvoiceStatusCounts, demoInvoiceTotal, demoInvoices, demoTasks, employeeName, invoiceStatusOrder, type DemoClient, type DemoInvoice } from "@/data/demo";
import { useLocale } from "@/i18n/locale-context";
import { formatDate, formatMoney, formatNumber, formatToday } from "@/i18n/format";
import type { MessageKey } from "@/i18n/messages";
import { AnomalyPanel, AssistantDrafts, CashflowPanel, ComplianceRadar, HealthScores, InvoiceWorkflow, MonthEndClose, ReportsExplorer, SettingsExtras, TeamPermissionsMatrix } from "@/features/platform/platform-wave";
import { mappingMemoryKey, suggestColumnMapping } from "@/features/platform/insights";
import { HANDLED_NOTIFICATIONS_KEY, acceptedOf, analyticsSeries, bucketTotal, dashboardNotifications, operationsQueues, parseHandled, percentChange, seriesTotals, type AnalyticsPeriod, type DashboardNotification, type NotificationCategory } from "@/features/dashboard/dashboard-logic";

export type WorkspacePage =
  | "dashboard" | "clients" | "clientDetail" | "registrations" | "registrationNew"
  | "invoices" | "invoiceDetail" | "invoiceNew" | "imports" | "integrations"
  | "tasks" | "reports" | "team" | "settings" | "assistant";

function getClientName(client: DemoClient, locale: "ar" | "en") {
  return locale === "ar" ? client.tradeName : client.tradeNameEn;
}

function getLegalName(client: DemoClient, locale: "ar" | "en") {
  return locale === "ar" ? client.legalName : client.legalNameEn;
}

function getEmployeeName(key: DemoClient["ownerKey"], locale: "ar" | "en") {
  return employeeName[key][locale];
}

function clientStatusKey(status: DemoClient["status"]): MessageKey {
  if (status === "active") return "active";
  if (status === "onboarding") return "onboarding";
  return "needsReview";
}

function invoiceStatusKey(status: DemoInvoice["status"]): MessageKey {
  const keys: Record<DemoInvoice["status"], MessageKey> = {
    draft: "draft",
    validating: "validating",
    pending_submission: "pendingSubmission",
    cleared: "cleared",
    reported: "reported",
    rejected: "rejected",
    failed: "failed"
  };
  return keys[status];
}

function invoiceKindKey(kind: DemoInvoice["kind"]): MessageKey {
  if (kind === "standard") return "standardInvoice";
  if (kind === "simplified") return "simplifiedInvoice";
  if (kind === "credit") return "creditNote";
  return "debitNote";
}

function toneForInvoice(status: DemoInvoice["status"]): "success" | "warning" | "danger" | "info" | "neutral" {
  if (status === "cleared" || status === "reported") return "success";
  if (status === "validating" || status === "pending_submission") return "warning";
  if (status === "rejected" || status === "failed") return "danger";
  return "neutral";
}

const acceptedInvoiceCount = demoInvoiceStatusCounts.cleared + demoInvoiceStatusCounts.reported;
const inProgressInvoiceCount = demoInvoiceStatusCounts.validating + demoInvoiceStatusCounts.pending_submission;
const attentionInvoiceCount = demoInvoiceStatusCounts.rejected + demoInvoiceStatusCounts.failed;

function toneForClient(status: DemoClient["status"]): "success" | "warning" | "danger" | "info" | "neutral" {
  if (status === "active") return "success";
  if (status === "review") return "warning";
  return "info";
}

function DemoFooterNote({ t }: { t: (key: MessageKey) => string }) {
  return <div className="demo-caption"><span className="online-dot" />{t("syntheticRecords")}</div>;
}

function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  return <div role="status" className="toast"><span className="toast-check"><Icon name="check" size={15} /></span><span>{message}</span><button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close" size={14} /></button></div>;
}

export function WorkspaceScreen({ page, entityId }: { page: WorkspacePage; entityId?: string }) {
  const { locale, t } = useLocale();
  const [toast, setToast] = useState("");
  const notify = (message = t("operationSaved")) => setToast(message);
  const closeToast = () => setToast("");

  return (
    <>
      {page === "dashboard" && <DashboardPage notify={notify} />}
      {page === "clients" && <ClientsPage notify={notify} />}
      {page === "clientDetail" && <ClientDetailsPage clientId={entityId ?? demoClients[0].id} />}
      {page === "registrations" && <RegistrationsPage />}
      {page === "registrationNew" && <RegistrationFormPage notify={notify} />}
      {page === "invoices" && <InvoicesPage />}
      {page === "invoiceDetail" && <InvoiceDetailsPage invoiceId={entityId ?? demoInvoices[0].id} />}
      {page === "invoiceNew" && <InvoiceFormPage notify={notify} />}
      {page === "imports" && <ImportWizard />}
      {page === "integrations" && <IntegrationsPage notify={notify} />}
      {page === "tasks" && <TasksPage notify={notify} />}
      {page === "reports" && <ReportsPage />}
      {page === "team" && <TeamPage notify={notify} />}
      {page === "settings" && <SettingsPage notify={notify} />}
      {page === "assistant" && <AssistantPage />}
      {toast && <Toast message={toast} onClose={closeToast} />}
      <span className="screen-locale" aria-hidden="true">{locale}</span>
    </>
  );
}

function DashboardPage({ notify }: { notify: (message?: string) => void }) {
  const { locale, t } = useLocale();
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => {
    const update = () => setToday(new Date());
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const [period, setPeriod] = useState<AnalyticsPeriod>("week");
  const [noticeTab, setNoticeTab] = useState<"all" | NotificationCategory>("all");
  const [handled, setHandled] = useState<string[]>([]);
  useEffect(() => {
    queueMicrotask(() => setHandled(parseHandled(window.localStorage.getItem(HANDLED_NOTIFICATIONS_KEY))));
  }, []);
  const toggleHandled = (id: string) => {
    setHandled((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      try { window.localStorage.setItem(HANDLED_NOTIFICATIONS_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
      return next;
    });
  };
  const series = analyticsSeries(period);
  const totals = seriesTotals(series.buckets);
  const previousTotals = seriesTotals(series.previous);
  const acceptedChange = percentChange(totals.accepted, previousTotals.accepted);
  const chartMax = Math.max(...series.buckets.map((bucket) => bucketTotal(bucket)));
  const notifications = dashboardNotifications();
  const visibleNotifications = notifications.filter((item) => noticeTab === "all" || item.category === noticeTab);
  const openNotifications = notifications.filter((item) => !handled.includes(item.id)).length;
  const bucketLabel = (date: string) => {
    const value = new Date(date);
    if (period === "day") return value.toLocaleTimeString(locale === "ar" ? "ar-u-nu-latn" : "en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
    if (period === "year") return value.toLocaleDateString(locale === "ar" ? "ar-u-nu-latn" : "en-GB", { month: "short", timeZone: "UTC" });
    return value.toLocaleDateString(locale === "ar" ? "ar-u-nu-latn" : "en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  };
  const bucketDate = (date: string) => new Date(date).toLocaleDateString(locale === "ar" ? "ar-u-nu-latn" : "en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

  return (
    <div className="page-stack">
      <div className="welcome-row">
        <div>
          <div className="eyebrow welcome-eyebrow"><span className="online-dot" />{locale === "ar" ? "مساحة عمل المكتب" : "OFFICE WORKSPACE"}</div>
          <h1>{t("greeting")} <span className="greeting-sun">✳</span></h1>
          <p className="page-description">{t("dashboardIntro")}</p>
        </div>
        <div className="welcome-date"><Icon name="calendar" size={16} />{today ? <time dateTime={today.toISOString()}>{formatToday(today, locale)}</time> : <span role="status">{locale === "ar" ? "جارٍ تحميل التاريخ…" : "Loading date…"}</span>}<span className="date-divider" /> <StatusPill label={t("demoData")} tone="info" dot={false} /></div>
      </div>

      <div className="dashboard-toolbar">
        <div className="live-label"><span className="live-pulse" />{locale === "ar" ? "ملخص اليوم" : "TODAY'S BRIEF"}</div>
        <div className="toolbar-right"><button className="toolbar-select">{t("thisMonth")}<Icon name="chevron" size={14} /></button><button className="icon-button compact" aria-label={t("filter")}><Icon name="filter" size={16} /></button></div>
      </div>

      <section className="metrics-grid" aria-label={locale === "ar" ? "مؤشرات المكتب" : "Office metrics"}>
        <Metric title={t("activeClients")} value="48" change="+6.4%" trend="up" icon="building" tone="teal" caption={locale === "ar" ? "من أصل 56 منشأة" : "of 56 clients"} />
        <Metric title={locale === "ar" ? "إجمالي الفواتير التجريبية" : "Total demo invoices"} value={formatNumber(demoInvoiceTotal, locale)} change={locale === "ar" ? "7 حالات" : "7 states"} trend="flat" icon="receipt" tone="blue" caption={locale === "ar" ? "مجموع الحالات أدناه" : "sum of states below"} />
        <Metric title={t("acceptedInvoices")} value={formatNumber(acceptedInvoiceCount, locale)} change={`${((acceptedInvoiceCount / demoInvoiceTotal) * 100).toFixed(1)}%`} trend="up" icon="checkCircle" tone="green" caption={locale === "ar" ? "مخلّصة + مُبلّغ عنها" : "cleared + reported"} />
        <Metric title={locale === "ar" ? "تحتاج متابعة" : "Needs follow-up"} value={formatNumber(attentionInvoiceCount, locale)} change={locale === "ar" ? "مرفوضة + فاشلة" : "rejected + failed"} trend="flat" icon="clock" tone="gold" caption={locale === "ar" ? `${formatNumber(inProgressInvoiceCount, locale)} قيد التحقق أو الإرسال` : `${formatNumber(inProgressInvoiceCount, locale)} validating or pending`} />
      </section>

      <details className="panel invoice-status-details" open>
        <summary>
          <span><strong>{locale === "ar" ? "تفاصيل حالات الفواتير السعودية" : "Saudi invoice status details"}</strong><small>{locale === "ar" ? "بيانات اصطناعية — لا يوجد اتصال فعلي مع ZATCA" : "Synthetic data — no live ZATCA connection"}</small></span>
          <span className="status-total-check">{formatNumber(demoInvoiceTotal, locale)} = {locale === "ar" ? "مجموع الحالات السبع" : "sum of all seven states"}</span>
        </summary>
        <div className="invoice-status-grid" role="list" aria-label={locale === "ar" ? "عدد الفواتير حسب الحالة" : "Invoice count by status"}>
          {invoiceStatusOrder.map((status) => (
            <Link className="invoice-status-item" role="listitem" key={status} href={`/invoices/?status=${status}`} aria-label={`${t(invoiceStatusKey(status))}: ${formatNumber(demoInvoiceStatusCounts[status], locale)}`}>
              <StatusPill label={t(invoiceStatusKey(status))} tone={toneForInvoice(status)} />
              <strong>{formatNumber(demoInvoiceStatusCounts[status], locale)}</strong>
              <small>{((demoInvoiceStatusCounts[status] / demoInvoiceTotal) * 100).toFixed(1)}% · {locale === "ar" ? "عرض الفواتير" : "view invoices"}</small>
            </Link>
          ))}
        </div>
      </details>

      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div><div className="section-overline">{t("invoiceOverview")}</div><h2>{locale === "ar" ? "نشاط الفواتير" : "Invoice activity"}</h2></div>
            <div className="panel-heading-tools">
              <div className="period-switch" role="group" aria-label={locale === "ar" ? "فترة التحليل" : "Analytics period"}>
                {(["day", "week", "month", "year"] as AnalyticsPeriod[]).map((item) => (
                  <button key={item} type="button" className={period === item ? "period-active" : ""} aria-pressed={period === item} onClick={() => setPeriod(item)}>
                    {locale === "ar" ? { day: "اليوم", week: "الأسبوع", month: "الشهر", year: "السنة" }[item] : { day: "Day", week: "Week", month: "Month", year: "Year" }[item]}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="chart-legend-row" aria-label={locale === "ar" ? "مفتاح الرسم" : "Chart legend"}>
            <span><i className="legend-cleared" />{t("cleared")} {formatNumber(totals.cleared, locale)}</span>
            <span><i className="legend-reported" />{t("reported")} {formatNumber(totals.reported, locale)}</span>
            <span><i className="legend-rejected" />{t("rejected")} {formatNumber(totals.rejected, locale)}</span>
          </div>
          <div className="chart-total"><strong>{formatNumber(totals.accepted, locale)}</strong><span>{locale === "ar" ? "فاتورة مقبولة (مخلّصة + مُبلّغ عنها)" : "accepted invoices (cleared + reported)"}</span>{acceptedChange !== null && <span className={acceptedChange >= 0 ? "positive-change" : "negative-change"}><Icon name="trend" size={14} /> {acceptedChange >= 0 ? "+" : ""}{acceptedChange.toFixed(1)}% {locale === "ar" ? "عن الفترة السابقة" : "vs previous period"}</span>}</div>
          <div className="bar-chart analytics-chart">
            {series.buckets.map((bucket) => {
              const total = bucketTotal(bucket);
              const tooltip = `${bucketDate(bucket.date)} — ${locale === "ar" ? "مقبولة" : "Accepted"} ${formatNumber(acceptedOf(bucket), locale)} (${t("cleared")} ${formatNumber(bucket.cleared, locale)} · ${t("reported")} ${formatNumber(bucket.reported, locale)}) · ${t("rejected")} ${formatNumber(bucket.rejected, locale)}`;
              return (
                <div className="chart-column" key={bucket.date}>
                  <span className="chart-value">{formatNumber(total, locale)}</span>
                  <button type="button" className="bar-track analytics-bar" title={tooltip} aria-label={tooltip}>
                    <span className="bar-segment segment-rejected" style={{ height: `${(bucket.rejected / chartMax) * 100}%` }} />
                    <span className="bar-segment segment-reported" style={{ height: `${(bucket.reported / chartMax) * 100}%` }} />
                    <span className="bar-segment segment-cleared" style={{ height: `${(bucket.cleared / chartMax) * 100}%` }} />
                    <span className="chart-tooltip" role="tooltip">{tooltip}</span>
                  </button>
                  <small>{bucketLabel(bucket.date)}</small>
                </div>
              );
            })}
          </div>
          <div className="chart-direction"><span>{locale === "ar" ? "الأقدم" : "Oldest"}: {bucketLabel(series.buckets[0].date)}</span><span aria-hidden="true">{locale === "ar" ? "← اتجاه الزمن" : "time →"}</span><span>{locale === "ar" ? "الأحدث" : "Newest"}: {bucketLabel(series.buckets[series.buckets.length - 1].date)}</span></div>
        </section>

        <section className="panel alerts-panel" aria-labelledby="dashboard-alerts-title">
          <div className="panel-heading">
            <div><div className="section-overline">{locale === "ar" ? "مرتبة حسب الأولوية" : "SORTED BY PRIORITY"}</div><h2 id="dashboard-alerts-title">{locale === "ar" ? "تنبيهات تحتاج متابعة" : "Alerts needing follow-up"}</h2></div>
            <span className="counter-badge" aria-label={locale === "ar" ? `${openNotifications} تنبيهات مفتوحة` : `${openNotifications} open alerts`}>{String(openNotifications).padStart(2, "0")}</span>
          </div>
          <div className="notice-tabs" role="group" aria-label={locale === "ar" ? "تصنيف التنبيهات" : "Notification category"}>
            {([["all", locale === "ar" ? "الكل" : "All"], ["invoices", locale === "ar" ? "الفواتير" : "Invoices"], ["registrations", locale === "ar" ? "التسجيلات والتفويضات" : "Registrations & authorizations"]] as const).map(([value, label]) => (
              <button key={value} type="button" className={noticeTab === value ? "period-active" : ""} aria-pressed={noticeTab === value} onClick={() => setNoticeTab(value)}>{label}</button>
            ))}
          </div>
          <div className="alert-list">
            {visibleNotifications.map((item) => (
              <AlertItem key={item.id} item={item} handled={handled.includes(item.id)} onToggleHandled={() => toggleHandled(item.id)} />
            ))}
            {!visibleNotifications.length && <p className="alert-empty">{locale === "ar" ? "لا تنبيهات في هذا التصنيف." : "No alerts in this category."}</p>}
          </div>
          <Link className="panel-text-link" href="/tasks/">{t("reviewTasks")}<Icon name="arrow" size={14} /></Link>
        </section>
      </div>

      <section className="panel operations-panel" aria-labelledby="operations-title">
        <div className="panel-heading">
          <div><div className="section-overline">{locale === "ar" ? "مركز عمليات سندي" : "SANDI OPERATIONS CENTER"}</div><h2 id="operations-title">{locale === "ar" ? "كل ما يحتاج تدخلًا في مكان واحد" : "Everything needing intervention, in one place"}</h2></div>
          <StatusPill label={t("demoData")} tone="info" dot={false} />
        </div>
        <div className="operations-grid">
          {operationsQueues().map((queue) => (
            <Link key={queue.id} className="operations-queue" href={queue.href}>
              <span className="operations-icon"><Icon name={queue.icon} size={17} /></span>
              <strong>{formatNumber(queue.count, locale)}</strong>
              <span className="operations-label">{locale === "ar" ? queue.labelAr : queue.labelEn}</span>
              <small>{locale === "ar" ? queue.detailAr : queue.detailEn}</small>
            </Link>
          ))}
          <div className="operations-queue operations-ai">
            <span className="operations-icon"><Icon name="spark" size={17} /></span>
            <span className="operations-label">{locale === "ar" ? "توصيات ذكاء اصطناعي" : "AI recommendations"}</span>
            <small>{locale === "ar" ? "قريبًا — مسودات توصية للمراجعة البشرية فقط، المساعد غير متصل حاليًا ولا ينفّذ شيئًا." : "Coming soon — draft recommendations for human review only; the assistant is disconnected and executes nothing."}</small>
            <span className="coming-soon-badge">{locale === "ar" ? "قريبًا" : "Coming soon"}</span>
          </div>
        </div>
      </section>

      <div className="wave-grid"><ComplianceRadar compact /><MonthEndClose /></div>

      <div className="dashboard-bottom-grid">
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div><div className="section-overline">{locale === "ar" ? "آخر ما حدث" : "LATEST UPDATES"}</div><h2>{t("recentActivity")}</h2></div>
            <Link className="text-link" href="/tasks/">{t("viewActivity")}<Icon name="arrow" size={13} /></Link>
          </div>
          <div className="activity-feed">
            <ActivityItem color="teal" title={locale === "ar" ? "تمت إضافة فاتورة جديدة" : "New invoice added"} detail={locale === "ar" ? "مدار للحلول · INV-2026-24031" : "Madar Solutions · INV-2026-24031"} time={locale === "ar" ? "قبل 18 دقيقة" : "18 min ago"} />
            <ActivityItem color="blue" title={locale === "ar" ? "اكتملت مراجعة تسجيل ضريبي" : "Tax registration review completed"} detail={locale === "ar" ? "ركن كافيه · تسجيل ضريبة القيمة المضافة" : "Rukn Cafe · VAT registration"} time={locale === "ar" ? "قبل ساعة" : "1 hour ago"} />
            <ActivityItem color="gold" title={locale === "ar" ? "تم إسناد منشأة إلى منى" : "Client assigned to Mona"} detail={locale === "ar" ? "أطياف للخدمات · بواسطة أسامة سند" : "Atyaf Services · by Osama Sanad"} time={locale === "ar" ? "قبل 3 ساعات" : "3 hours ago"} />
          </div>
        </section>
        <section className="panel quick-panel">
          <div className="panel-heading"><div><div className="section-overline">{locale === "ar" ? "ابدأ من هنا" : "GET STARTED"}</div><h2>{t("quickActions")}</h2></div></div>
          <div className="quick-actions">
            <QuickAction icon="building" label={t("addClient")} href="/clients/" />
            <QuickAction icon="receipt" label={t("createInvoice")} href="/invoices/new/" />
            <QuickAction icon="upload" label={t("importExcel")} href="/imports/" />
            <QuickAction icon="check" label={t("reviewTasks")} href="/tasks/" />
          </div>
          <button className="insights-strip" onClick={() => notify(locale === "ar" ? "تنبيه: ملخص الذكاء الاصطناعي غير متصل." : "Note: AI briefing is not connected.")}>
            <span className="insights-spark"><Icon name="spark" size={17} /></span><span><strong>{locale === "ar" ? "ملخص المكتب الذكي" : "AI office briefing"}</strong><small>{locale === "ar" ? "ميزة تجريبية — المساعد غير متصل" : "Preview only — assistant disconnected"}</small></span><Icon name="arrow" size={14} />
          </button>
        </section>
      </div>
      <DemoFooterNote t={t} />
    </div>
  );
}

function Metric({ title, value, change, trend, icon, tone, caption }: { title: string; value: string; change: string; trend: "up" | "flat"; icon: "building" | "receipt" | "checkCircle" | "clock"; tone: "teal" | "blue" | "green" | "gold"; caption: string }) {
  return <div className="metric-panel"><div className={`metric-icon metric-${tone}`}><Icon name={icon} size={19} /></div><div className="metric-content"><div className="metric-label">{title}</div><div className="metric-value">{value}<span className={`metric-change ${trend === "up" ? "change-up" : "change-flat"}`}>{trend === "up" && <Icon name="trend" size={12} />}{change}</span></div><div className="metric-caption">{caption}</div></div><span className="metric-spark" aria-hidden="true"><i /><i /><i /><i /><i /></span></div>;
}

function AlertItem({ item, handled, onToggleHandled }: { item: DashboardNotification; handled: boolean; onToggleHandled: () => void }) {
  const { locale } = useLocale();
  const priorityLabel = item.priority === "critical" ? (locale === "ar" ? "حرجة" : "Critical") : item.priority === "high" ? (locale === "ar" ? "عالية" : "High") : (locale === "ar" ? "متوسطة" : "Medium");
  const title = locale === "ar" ? item.titleAr : item.titleEn;
  const description = locale === "ar" ? item.detailAr : item.detailEn;
  return (
    <div className={`alert-item alert-priority-${item.priority} ${handled ? "alert-handled" : ""}`}>
      <Link className="alert-main" href={item.href} aria-label={`${priorityLabel}: ${title}. ${description}`}>
        <span className={`alert-icon alert-${item.tone}`}><Icon name={item.icon} size={16} /></span>
        <span className="alert-copy"><strong>{title}</strong><small>{description}</small></span>
        <span className={`priority-label priority-label-${item.priority}`}>{priorityLabel}</span>
        <Icon name="chevron" className="alert-chevron" size={15} />
      </Link>
      <button type="button" className="alert-handled-button" aria-pressed={handled} onClick={onToggleHandled}>
        <Icon name="check" size={13} />{handled ? (locale === "ar" ? "تمت المعالجة" : "Handled") : (locale === "ar" ? "وضع كمُعالج" : "Mark handled")}
      </button>
    </div>
  );
}

function ActivityItem({ color, title, detail, time }: { color: "teal" | "blue" | "gold"; title: string; detail: string; time: string }) {
  return <div className="activity-item"><span className={`activity-marker marker-${color}`} /><div className="activity-copy"><strong>{title}</strong><small>{detail}</small></div><time>{time}</time></div>;
}

function QuickAction({ icon, label, href }: { icon: "building" | "receipt" | "upload" | "check"; label: string; href: string }) {
  return <Link className="quick-action" href={href}><span><Icon name={icon} size={17} /></span><strong>{label}</strong><Icon name="arrow" size={14} /></Link>;
}

function ClientsPage({ notify }: { notify: (message?: string) => void }) {
  const { locale, t } = useLocale();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<string | null>(null);
  const visibleClients = useMemo(() => demoClients.filter((client) => {
    const name = `${getClientName(client, locale)} ${getLegalName(client, locale)} ${client.taxNumber}`.toLocaleLowerCase(locale);
    const matches = name.includes(query.toLocaleLowerCase(locale));
    return matches && (status === "all" || client.status === status);
  }), [locale, query, status]);

  return <div className="page-stack">
    <PageHeading eyebrow={locale === "ar" ? "إدارة العملاء" : "CLIENT OPERATIONS"} title={t("clientDirectory")} description={t("clientSubtitle")} actions={<Button icon="plus" onClick={() => notify(locale === "ar" ? "إنشاء منشأة متاح بعد ربط الواجهة بالخلفية." : "Client creation will be available after backend integration.")}>{t("newClient")}</Button>} />
    <DemoNotice>{t("syntheticRecords")}</DemoNotice>
    <div className="toolbar-panel">
      <div className="table-search"><Icon name="search" size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={locale === "ar" ? "ابحث بالاسم أو الرقم الضريبي..." : "Search name or tax number..."} /></div>
      <div className="toolbar-controls"><select aria-label={t("status")} value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">{t("allStatuses")}</option><option value="active">{t("active")}</option><option value="onboarding">{t("onboarding")}</option><option value="review">{t("needsReview")}</option></select><button className="filter-button"><Icon name="filter" size={15} />{t("filter")}</button><div className="view-toggle"><button className="view-toggle-active" aria-label={locale === "ar" ? "عرض الجدول" : "Table view"}><Icon name="grid" size={15} /></button><button aria-label={locale === "ar" ? "عرض القائمة" : "List view"}><Icon name="menu" size={15} /></button></div></div>
    </div>
    <section className="panel data-panel">
      <div className="table-meta"><div><strong>{t("allClients")}</strong><span className="table-total">{visibleClients.length} {locale === "ar" ? "منشآت" : "clients"}</span></div><button className="icon-button compact" aria-label={t("actions")}><Icon name="more" /></button></div>
      <TableFrame className="card-table"><thead><tr><th>{t("client")}</th><th>{t("taxNumber")}</th><th>{t("industry")}</th><th>{t("assignedTo")}</th><th>{t("status")}</th><th>{t("lastActivity")}</th><th><span className="sr-only">{t("actions")}</span></th></tr></thead><tbody>
        {visibleClients.map((client) => <tr key={client.id}>
          <td data-label={t("client")}><Link className="client-cell" href={`/clients/${client.id}/`}><Avatar name={getClientName(client, locale)} color={client.id === "c-1002" ? "gold" : client.id === "c-1003" ? "violet" : "teal"} small /><span><strong>{getClientName(client, locale)}</strong><small>{getLegalName(client, locale)}</small></span></Link></td>
          <td data-label={t("taxNumber")} className="mono-cell">{client.taxNumber}</td><td data-label={t("industry")}>{locale === "ar" ? client.industry : industryEnglish(client.industry)}</td>
          <td data-label={t("assignedTo")}><span className="assigned-cell"><Avatar name={getEmployeeName(client.ownerKey, locale)} small />{getEmployeeName(client.ownerKey, locale)}</span></td>
          <td data-label={t("status")} className="status-cell"><StatusPill label={t(clientStatusKey(client.status))} tone={toneForClient(client.status)} /></td>
          <td data-label={t("lastActivity")} className="muted-cell">{client.activity}</td><td className="actions-cell"><button className="icon-button row-more" aria-label={t("actions")} onClick={() => setSelected(selected === client.id ? null : client.id)}><Icon name="more" size={17} /></button>{selected === client.id && <div className="row-menu"><Link href={`/clients/${client.id}/`} onClick={() => setSelected(null)}>{t("viewDetails")}</Link><button onClick={() => { setSelected(null); notify(locale === "ar" ? "تم فتح إجراء تجريبي." : "Demo action opened."); }}>{locale === "ar" ? "تعيين مسؤول" : "Assign owner"}</button></div>}</td>
        </tr>)}
      </tbody></TableFrame>
      {!visibleClients.length && <EmptyState title={t("noResults")} description={locale === "ar" ? "لا توجد منشآت تطابق هذا البحث أو عامل التصفية." : "No clients match this search or filter."} action={<Button kind="secondary" onClick={() => { setQuery(""); setStatus("all"); }}>{locale === "ar" ? "مسح البحث والتصفية" : "Clear search and filter"}</Button>} />}
      <div className="table-footer"><span>{locale === "ar" ? "عرض" : "Showing"} 1–{visibleClients.length} {locale === "ar" ? "من" : "of"} {visibleClients.length}</span><div><button disabled>‹</button><button className="pagination-current">1</button><button disabled>›</button></div></div>
    </section>
    <HealthScores />
  </div>;
}

function industryEnglish(industry: string) {
  const map: Record<string, string> = { "تقنية المعلومات": "Technology", "تجارة الجملة": "Wholesale", "الضيافة والمطاعم": "Hospitality", "خدمات مهنية": "Professional services", "تجزئة": "Retail", "خدمات أعمال": "Business services" };
  return map[industry] ?? industry;
}

function ClientDetailsPage({ clientId }: { clientId: string }) {
  const { locale, t } = useLocale();
  const client = demoClients.find((item) => item.id === clientId) ?? demoClients[0];
  return <div className="page-stack">
    <Link className="back-link" href="/clients/"><Icon name="arrow" size={14} />{t("backToClients")}</Link>
    <div className="client-hero panel">
      <div className="client-hero-main"><Avatar name={getClientName(client, locale)} color="teal" /><div><div className="hero-title-line"><h1>{getClientName(client, locale)}</h1><StatusPill label={t("active")} tone="success" /></div><p>{getLegalName(client, locale)} <span className="hero-separator">·</span> {client.city}, {locale === "ar" ? "السعودية" : "Saudi Arabia"}</p><div className="hero-meta"><span><Icon name="building" size={14} />{locale === "ar" ? "منشأة عميلة" : "Client organization"}</span><span><Icon name="clock" size={14} />{locale === "ar" ? "انضمت قبل 8 أشهر" : "Client for 8 months"}</span><span className="mono-cell">{client.taxNumber}</span></div></div></div>
      <div className="client-hero-actions"><Button kind="secondary" icon="edit">{locale === "ar" ? "تعديل الملف" : "Edit profile"}</Button><button className="icon-button" aria-label={t("actions")}><Icon name="more" /></button></div>
    </div>
    <div className="client-stat-row"><MiniStat label={t("branches")} value="03" icon="building" /><MiniStat label={t("registrationsCount")} value="02" icon="shield" /><MiniStat label={t("invoices")} value="1,284" icon="receipt" /><MiniStat label={t("documents")} value="12" icon="file" /></div>
    <div className="subnav-tabs"><button className="tab-active">{t("overview")}</button><button>{t("registrations")}</button><button>{t("invoices")}</button><button>{t("documents")}</button><button>{t("activity")}</button></div>
    <div className="details-grid">
      <section className="panel detail-card"><div className="panel-heading"><div><div className="section-overline">{locale === "ar" ? "بيانات المنشأة" : "ORGANIZATION DETAILS"}</div><h2>{t("clientProfile")}</h2></div><button className="icon-button compact" aria-label={t("actions")}><Icon name="edit" size={16} /></button></div><dl className="detail-list"><Detail label={t("legalName")} value={getLegalName(client, locale)} /><Detail label={t("commercialName")} value={getClientName(client, locale)} /><Detail label={t("country")} value={locale === "ar" ? "المملكة العربية السعودية" : "Saudi Arabia"} /><Detail label={t("industry")} value={locale === "ar" ? client.industry : industryEnglish(client.industry)} /><Detail label={locale === "ar" ? "البريد الإلكتروني" : "Email"} value="accounts@madar.example" /><Detail label={locale === "ar" ? "رقم التواصل" : "Phone"} value="+966 11 000 0000" /></dl></section>
      <section className="panel detail-card"><div className="panel-heading"><div><div className="section-overline">{locale === "ar" ? "ملفات الفوترة" : "E-INVOICING PROFILES"}</div><h2>{t("registrationsTitle")}</h2></div><Link className="icon-button compact" href="/registrations/"><Icon name="arrow" size={16} /></Link></div><div className="registration-summary"><span className="integration-mark">SA</span><div><strong>{locale === "ar" ? "تسجيل ضريبة القيمة المضافة" : "VAT registration"}</strong><small>{locale === "ar" ? "الكيان الرئيسي · فرع الرياض" : "Primary entity · Riyadh branch"}</small></div><StatusPill label={t("complete")} tone="success" /></div><div className="registration-summary"><span className="integration-mark integration-mark-muted">SA</span><div><strong>{locale === "ar" ? "ملف فوترة مبسطة" : "Simplified invoicing profile"}</strong><small>{locale === "ar" ? "3 وحدات إصدار" : "3 EGS units"}</small></div><StatusPill label={t("complete")} tone="success" /></div><Link className="panel-text-link" href="/registrations/new/">{t("addRegistration")}<Icon name="arrow" size={14} /></Link></section>
    </div>
    <div className="wave-grid"><MonthEndClose fixedClientId={client.id} /><ComplianceRadar compact /></div>
  </div>;
}

function MiniStat({ label, value, icon }: { label: string; value: string; icon: "building" | "shield" | "receipt" | "file" | "calendar" | "alert" | "checkCircle" | "users" | "mail" }) {
  return <div className="mini-stat"><span className="mini-stat-icon"><Icon name={icon} size={16} /></span><span><small>{label}</small><strong>{value}</strong></span></div>;
}
function Detail({ label, value }: { label: string; value: string }) {
  return <div><dt>{label}</dt><dd>{value}</dd></div>;
}

type Registration = { id: string; clientId: string; entity: string; country: string; number: string; type: MessageKey; authority: string; end: string; state: "complete" | "expiringSoon" | "suspended"; branch: string };
const registrations: Registration[] = [
  { id: "TR-1028", clientId: "c-1001", entity: "مدار التقنية المحدودة", country: "SA", number: "310245678900003", type: "vat", authority: "ZATCA", end: "2027-01-26T00:00:00Z", state: "expiringSoon", branch: "الرياض + 2" },
  { id: "TR-1027", clientId: "c-1003", entity: "ركن الضيافة المحدودة", country: "SA", number: "310198765400003", type: "vat", authority: "ZATCA", end: "2028-04-18T00:00:00Z", state: "complete", branch: "جميع الفروع" },
  { id: "TR-1026", clientId: "c-1005", entity: "السهل للتجارة", country: "SA", number: "310887766500003", type: "vat", authority: "ZATCA", end: "2027-02-10T00:00:00Z", state: "complete", branch: "مكة + 3" },
  { id: "TR-1025", clientId: "c-1002", entity: "نجد للتوريدات", country: "SA", number: "310067894500003", type: "vat", authority: "ZATCA", end: "2027-06-30T00:00:00Z", state: "suspended", branch: "جدة" }
];

function RegistrationsPage() {
  const { locale, t } = useLocale();
  const [country, setCountry] = useState("all");
  return <div className="page-stack">
    <PageHeading eyebrow={locale === "ar" ? "الامتثال والملفات" : "COMPLIANCE & PROFILES"} title={t("registrationsTitle")} description={t("registrationsSubtitle")} actions={<Button href="/registrations/new/" icon="plus">{t("addRegistration")}</Button>} />
    <DemoNotice>{t("syntheticRecords")}</DemoNotice>
    <div className="registration-summary-strip"><div><span className="summary-count count-green">31</span><span>{t("complete")}</span></div><div><span className="summary-count count-amber">04</span><span>{t("expiringSoon")}</span></div><div><span className="summary-count count-red">02</span><span>{t("needsReview")}</span></div><div className="summary-strip-action"><span className="alert-icon alert-amber"><Icon name="alert" size={15} /></span><span>{locale === "ar" ? "تسجيلان يتطلبان إجراءً هذا الشهر" : "2 registrations need action this month"}</span></div></div>
    <ComplianceRadar />
    <section className="panel data-panel">
      <div className="table-meta"><div><strong>{locale === "ar" ? "كل التسجيلات" : "All registrations"}</strong><span className="table-total">37 {locale === "ar" ? "تسجيلًا" : "records"}</span></div><div className="toolbar-controls"><select aria-label={t("country")} value={country} onChange={(event) => setCountry(event.target.value)}><option value="all">{locale === "ar" ? "كل الدول" : "All countries"}</option><option value="SA">{locale === "ar" ? "السعودية" : "Saudi Arabia"}</option><option value="EG" disabled>{locale === "ar" ? "مصر (بحث فقط)" : "Egypt (research only)"}</option></select><button className="filter-button"><Icon name="filter" size={15} />{t("filter")}</button></div></div>
      <TableFrame className="card-table"><thead><tr><th>{t("client")}</th><th>{t("legalEntity")}</th><th>{t("taxNumber")}</th><th>{t("taxType")}</th><th>{t("branchScope")}</th><th>{t("expiryDate")}</th><th>{t("reviewStatus")}</th></tr></thead><tbody>{registrations.filter((item) => country === "all" || item.country === country).map((item) => { const client = demoClients.find((candidate) => candidate.id === item.clientId) ?? demoClients[0]; const tone = item.state === "complete" ? "success" : item.state === "expiringSoon" ? "warning" : "danger"; return <tr key={item.id}><td data-label={t("client")}><Link className="table-link" href={`/clients/${client.id}/`}>{getClientName(client, locale)}</Link></td><td data-label={t("legalEntity")}>{locale === "ar" ? item.entity : getLegalName(client, locale)}</td><td data-label={t("taxNumber")} className="mono-cell">{item.number}</td><td data-label={t("taxType")}>{t(item.type)} <span className="country-code">{item.authority}</span></td><td data-label={t("branchScope")}>{item.branch}</td><td data-label={t("expiryDate")}>{formatDate(item.end, locale)}</td><td data-label={t("reviewStatus")} className="status-cell"><StatusPill label={t(item.state)} tone={tone} /></td></tr>; })}</tbody></TableFrame>
      {registrations.filter((item) => country === "all" || item.country === country).length === 0 && <EmptyState title={t("noResults")} description={locale === "ar" ? "لا توجد تسجيلات لهذه الدولة في البيانات التجريبية." : "No registrations for this country in the demo data."} action={<Button kind="secondary" onClick={() => setCountry("all")}>{locale === "ar" ? "عرض كل الدول" : "Show all countries"}</Button>} />}
      <div className="table-footer"><span>{locale === "ar" ? "عرض 4 من 37 تسجيلًا" : "Showing 4 of 37 registrations"}</span><div><button disabled>‹</button><button className="pagination-current">1</button><button>2</button><button>3</button><button disabled>›</button></div></div>
    </section>
  </div>;
}


type DraftStatus = "idle" | "restored" | "saved";

/** Autosaves a form draft to localStorage (this browser only) and restores it on mount. */
function useLocalDraft<T>(storageKey: string, value: T, locale: "ar" | "en", restore: (draft: T) => void) {
  const [status, setStatus] = useState<DraftStatus>("idle");
  const [savedAt, setSavedAt] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const skipNextSave = useRef(false);
  const restoreRef = useRef(restore);
  useEffect(() => {
    restoreRef.current = restore;
  });

  useEffect(() => {
    // localStorage is an external system; read it once after mount so the
    // statically exported HTML and the first client render agree.
    queueMicrotask(() => {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          restoreRef.current(JSON.parse(raw) as T);
          setStatus("restored");
        }
      } catch {
        // Corrupt or unavailable storage: start with a clean form.
      }
      setHydrated(true);
    });
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(value));
        setSavedAt(new Date().toLocaleTimeString(locale === "ar" ? "ar-u-nu-latn" : "en-GB", { hour: "2-digit", minute: "2-digit" }));
        setStatus("saved");
      } catch {
        // Storage full/blocked: the form still works without autosave.
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [hydrated, locale, storageKey, value]);

  const clear = () => {
    skipNextSave.current = true;
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Nothing to clear.
    }
    setStatus("idle");
    setSavedAt("");
  };

  return { status, savedAt, clear };
}

function DraftNotice({ status, savedAt, locale, onClear }: { status: DraftStatus; savedAt: string; locale: "ar" | "en"; onClear: () => void }) {
  const text =
    status === "restored"
      ? locale === "ar" ? "تمت استعادة مسودة محفوظة في هذا المتصفح. أكمل من حيث توقفت." : "A draft saved in this browser was restored. Continue where you left off."
      : status === "saved"
        ? locale === "ar" ? `حُفظت المسودة تلقائيًا في هذا المتصفح فقط${savedAt ? ` · ${savedAt}` : ""}.` : `Draft autosaved in this browser only${savedAt ? ` · ${savedAt}` : ""}.`
        : locale === "ar" ? "تُحفظ المسودة تلقائيًا في هذا المتصفح فقط أثناء الكتابة." : "Your draft autosaves in this browser only as you type.";
  return (
    <div className="draft-notice" role="status">
      <Icon name="checkCircle" size={16} />
      <span>{text}</span>
      {status !== "idle" && (
        <button type="button" className="text-link" onClick={onClear}>
          {locale === "ar" ? "حذف المسودة" : "Delete draft"}
        </button>
      )}
    </div>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return <span className="field-error" id={id} role="alert">{message}</span>;
}

function ErrorSummary({ errors, locale }: { errors: Record<string, string>; locale: "ar" | "en" }) {
  const messages = Object.values(errors);
  if (!messages.length) return null;
  return (
    <div className="error-summary" role="alert">
      <strong><Icon name="alert" size={16} />{locale === "ar" ? `راجع ${messages.length} من الحقول قبل المتابعة:` : `Fix ${messages.length} field(s) before continuing:`}</strong>
      <ul>{messages.map((message) => <li key={message}>{message}</li>)}</ul>
    </div>
  );
}

function focusFirstInvalid(form: HTMLFormElement | null) {
  form?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
}


type RegistrationDraft = {
  client: string; entity: string; country: string; taxType: string;
  number: string; effective: string; expiry: string; branchScope: string;
  profileType: string; email: string;
};
const emptyRegistration: RegistrationDraft = {
  client: "", entity: "", country: "SA", taxType: "vat", number: "",
  effective: "", expiry: "", branchScope: "all", profileType: "e-invoicing", email: ""
};

function RegistrationFormPage({ notify }: { notify: (message?: string) => void }) {
  const { locale, t } = useLocale();
  const [draft, setDraft] = useState<RegistrationDraft>(emptyRegistration);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const { status, savedAt, clear } = useLocalDraft<RegistrationDraft>(
    "sandi-draft-registration", draft, locale, (restored) => setDraft({ ...emptyRegistration, ...restored })
  );
  const set = (field: keyof RegistrationDraft) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setDraft((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setSaved(false);
  };
  const required = locale === "ar" ? "هذا الحقل مطلوب." : "This field is required.";

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!draft.client) next.client = locale === "ar" ? "اختر المنشأة." : "Choose the client.";
    if (!draft.entity) next.entity = locale === "ar" ? "اختر الكيان القانوني." : "Choose the legal entity.";
    if (!draft.number.trim()) next.number = locale === "ar" ? "أدخل رقم التسجيل كما يظهر في المستند." : "Enter the registration number as shown on the document.";
    if (!draft.effective) next.effective = locale === "ar" ? "أدخل تاريخ السريان." : "Enter the effective date.";
    if (!draft.expiry) next.expiry = locale === "ar" ? "أدخل تاريخ الانتهاء." : "Enter the expiry date.";
    if (draft.effective && draft.expiry && draft.expiry <= draft.effective) {
      next.expiry = locale === "ar" ? "تاريخ الانتهاء يجب أن يكون بعد تاريخ السريان." : "Expiry date must be after the effective date.";
    }
    if (draft.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)) {
      next.email = locale === "ar" ? "أدخل بريدًا إلكترونيًا صحيحًا." : "Enter a valid email address.";
    }
    setErrors(next);
    if (Object.keys(next).length) {
      window.setTimeout(() => focusFirstInvalid(formRef.current), 0);
      return;
    }
    setSaved(true);
    clear();
    notify(locale === "ar" ? "حُفظت مسودة التسجيل محليًا للمراجعة (بيانات تجريبية)." : "Registration draft saved locally for review (demo data).");
  };

  const clearDraft = () => {
    setDraft(emptyRegistration);
    setErrors({});
    setSaved(false);
    clear();
  };

  return <div className="page-stack">
    <Link className="back-link" href="/registrations/"><Icon name="arrow" size={14} />{t("registrationsTitle")}</Link>
    <PageHeading eyebrow={locale === "ar" ? "تسجيل جديد" : "NEW REGISTRATION"} title={t("addTaxRegistration")} description={t("registrationFormIntro")} />
    <DemoNotice>{locale === "ar" ? "حقول العرض التوضيحي لا تُرسل إلى جهة ضريبية." : "Preview fields are not sent to a tax authority."}</DemoNotice>
    <DraftNotice status={status} savedAt={savedAt} locale={locale} onClear={clearDraft} />
    <form className="form-layout" onSubmit={submit} noValidate ref={formRef}>
      <ErrorSummary errors={errors} locale={locale} />
      <section className="panel form-section"><div className="form-section-head"><span className="form-step">01</span><div><h2>{locale === "ar" ? "نطاق التسجيل" : "Registration scope"}</h2><p>{locale === "ar" ? "حدّد المنشأة والكيان والدولة المرتبطة بالتسجيل." : "Choose the client, legal entity, and registration country."}</p></div></div>
        <div className="form-grid">
          <label>{t("client")} *<select value={draft.client} onChange={set("client")} aria-invalid={Boolean(errors.client)} aria-describedby={errors.client ? "reg-client-error" : undefined}><option value="" disabled>{t("selectClient")}</option>{demoClients.map((client) => <option key={client.id} value={client.id}>{getClientName(client, locale)}</option>)}</select><FieldError id="reg-client-error" message={errors.client} /></label>
          <label>{t("legalEntity")} *<select value={draft.entity} onChange={set("entity")} aria-invalid={Boolean(errors.entity)} aria-describedby={errors.entity ? "reg-entity-error" : undefined}><option value="" disabled>{t("selectEntity")}</option><option value="madar-llc">مدار التقنية المحدودة</option><option value="madar-trading">مدار للتجارة</option></select><FieldError id="reg-entity-error" message={errors.entity} /></label>
          <label>{t("country")}<select value={draft.country} onChange={set("country")}><option value="SA">{locale === "ar" ? "المملكة العربية السعودية" : "Saudi Arabia"}</option><option value="EG">{locale === "ar" ? "مصر — حزمة قيد البحث" : "Egypt — research pack"}</option></select></label>
          <label>{t("taxType")}<select value={draft.taxType} onChange={set("taxType")}><option value="vat">{t("vat")}</option><option value="income">{t("incomeTax")}</option></select></label>
        </div>
        {draft.country === "EG" && <div className="inline-alert"><Icon name="info" size={16} /><span>{locale === "ar" ? "حزمة مصر غير متصلة. لا تُستخدم هذه البيانات للإرسال." : "Egypt pack is not connected. This data cannot be submitted."}</span></div>}
      </section>
      <section className="panel form-section"><div className="form-section-head"><span className="form-step">02</span><div><h2>{locale === "ar" ? "بيانات التسجيل" : "Registration details"}</h2><p>{locale === "ar" ? "أضف الرقم والتواريخ ونطاق الفروع." : "Add the number, dates, and branch scope."}</p></div></div>
        <div className="form-grid">
          <label>{t("registrationNumber")} *<input value={draft.number} onChange={set("number")} inputMode="numeric" dir="ltr" aria-invalid={Boolean(errors.number)} aria-describedby={errors.number ? "reg-number-error" : undefined} placeholder={locale === "ar" ? "أدخل الرقم كما يظهر في المستند" : "Enter the number as shown on the document"} /><FieldError id="reg-number-error" message={errors.number} /></label>
          <label>{t("authority")}<input readOnly value={draft.country === "SA" ? "ZATCA" : "ETA — research only"} /></label>
          <label>{t("effectiveDate")} *<input type="date" dir="ltr" value={draft.effective} onChange={set("effective")} aria-invalid={Boolean(errors.effective)} aria-describedby={errors.effective ? "reg-effective-error" : "reg-date-hint"} /><FieldError id="reg-effective-error" message={errors.effective} /></label>
          <label>{t("expiryDate")} *<input type="date" dir="ltr" value={draft.expiry} onChange={set("expiry")} aria-invalid={Boolean(errors.expiry)} aria-describedby={errors.expiry ? "reg-expiry-error" : "reg-date-hint"} /><FieldError id="reg-expiry-error" message={errors.expiry} /></label>
          <p className="field-hint field-wide" id="reg-date-hint">{locale === "ar" ? "صيغة التاريخ: سنة-شهر-يوم (مثال: 2027-01-31)." : "Date format: year-month-day (for example 2027-01-31)."}</p>
          <label className="field-wide">{t("branchScope")}<select value={draft.branchScope} onChange={set("branchScope")}><option value="all">{locale === "ar" ? "جميع الفروع" : "All branches"}</option><option value="selected">{locale === "ar" ? "اختيار فروع محددة" : "Select specific branches"}</option></select></label>
        </div>
      </section>
      <section className="panel form-section"><div className="form-section-head"><span className="form-step">03</span><div><h2>{locale === "ar" ? "ملف الفوترة والوثائق" : "E-invoicing profile & documents"}</h2><p>{locale === "ar" ? "اربط ملف الفوترة وأضف مرجع المستند." : "Link a profile and add a document reference."}</p></div></div>
        <div className="form-grid">
          <label>{t("profileType")}<select value={draft.profileType} onChange={set("profileType")}><option value="e-invoicing">{locale === "ar" ? "ملف فوترة إلكترونية" : "E-invoicing profile"}</option><option value="none">{locale === "ar" ? "لم يتم التحديد" : "Not selected"}</option></select></label>
          <label>{t("contactEmail")}<input type="email" dir="ltr" value={draft.email} onChange={set("email")} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "reg-email-error" : undefined} placeholder="finance@example.com" /><FieldError id="reg-email-error" message={errors.email} /></label>
          <label className="field-wide">{t("documentReference")}<button type="button" className="file-reference" onClick={() => notify(locale === "ar" ? "مرفقات المستندات غير مفعّلة في العرض." : "Document uploads are not active in this preview.")}><Icon name="paperclip" size={15} />{locale === "ar" ? "إرفاق مستند مرجعي" : "Attach a document reference"}<span>{locale === "ar" ? "غير متصل" : "Not connected"}</span></button></label>
        </div>
      </section>
      <p className="field-hint">{locale === "ar" ? "* حقول مطلوبة. " : "* Required fields. "}{required}</p>
      <div className="form-actions"><Button href="/registrations/" kind="secondary">{t("cancel")}</Button><Button kind="secondary" onClick={() => notify(locale === "ar" ? "المسودة محفوظة تلقائيًا في هذا المتصفح." : "The draft is autosaved in this browser.")}>{t("saveDraft")}</Button><Button type="submit" icon="arrow">{saved ? t("complete") : t("submitReview")}</Button></div>
    </form>
  </div>;
}


function InvoicesPage() {
  const { locale, t } = useLocale();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("status");
    if (requested && (invoiceStatusOrder as string[]).includes(requested)) {
      queueMicrotask(() => setStatus(requested));
    }
  }, []);
  const visible = useMemo(() => demoInvoices.filter((invoice) => {
    const client = demoClients.find((item) => item.id === invoice.clientId) ?? demoClients[0];
    return `${invoice.number} ${getClientName(client, locale)}`.toLowerCase().includes(query.toLowerCase()) && (status === "all" || invoice.status === status);
  }), [locale, query, status]);
  return <div className="page-stack">
    <PageHeading eyebrow={locale === "ar" ? "إدارة المستندات" : "DOCUMENT OPERATIONS"} title={t("invoicesTitle")} description={t("invoicesSubtitle")} actions={<Button href="/invoices/new/" icon="plus">{t("createInvoice")}</Button>} />
    <DemoNotice>{t("noLiveConnection")} · {t("syntheticRecords")}</DemoNotice>
    <div className="invoice-overview-strip"><div><span className="invoice-strip-icon strip-teal"><Icon name="receipt" size={16} /></span><span><small>{locale === "ar" ? "إجمالي المستندات" : "Total documents"}</small><strong>{formatNumber(demoInvoiceTotal, locale)}</strong></span></div><div><span className="invoice-strip-icon strip-green"><Icon name="checkCircle" size={16} /></span><span><small>{t("acceptedInvoices")}</small><strong>{formatNumber(acceptedInvoiceCount, locale)}</strong></span></div><div><span className="invoice-strip-icon strip-amber"><Icon name="clock" size={16} /></span><span><small>{locale === "ar" ? "تحقق + بانتظار الإرسال" : "Validating + pending"}</small><strong>{formatNumber(inProgressInvoiceCount, locale)}</strong></span></div><div><span className="invoice-strip-icon strip-red"><Icon name="alert" size={16} /></span><span><small>{locale === "ar" ? "مرفوضة + فاشلة" : "Rejected + failed"}</small><strong>{formatNumber(attentionInvoiceCount, locale)}</strong></span></div></div>
    <AnomalyPanel />
    <section className="panel data-panel"><div className="table-meta"><div><strong>{locale === "ar" ? "كل الفواتير" : "All invoices"}</strong><span className="table-total">{visible.length} {locale === "ar" ? "مستندات ظاهرة" : "shown"}</span></div><div className="table-meta-actions"><div className="table-search compact-search"><Icon name="search" size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={locale === "ar" ? "بحث..." : "Search..."} /></div><select aria-label={t("submissionStatus")} value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">{t("allStatuses")}</option><option value="cleared">{t("cleared")}</option><option value="reported">{t("reported")}</option><option value="draft">{t("draft")}</option><option value="validating">{t("validating")}</option><option value="pending_submission">{t("pendingSubmission")}</option><option value="rejected">{t("rejected")}</option><option value="failed">{t("failed")}</option></select><button className="filter-button"><Icon name="download" size={15} />{locale === "ar" ? "تصدير" : "Export"}</button></div></div>
      <TableFrame className="card-table invoice-card-table"><thead><tr><th>{t("invoiceNumber")}</th><th>{t("client")}</th><th>{t("invoiceType")}</th><th>{t("invoiceDate")}</th><th>{t("amount")}</th><th>{t("tax")}</th><th>{t("submissionStatus")}</th><th>{t("authorityResponse")}</th></tr></thead><tbody>{visible.map((invoice) => { const client = demoClients.find((item) => item.id === invoice.clientId) ?? demoClients[0]; return <tr key={invoice.id}><td data-label={t("invoiceNumber")}><Link className="table-link mono-cell" href={`/invoices/${invoice.id}/`}>{invoice.number}</Link></td><td data-label={t("client")}><Link className="client-cell table-client-link" href={`/clients/${client.id}/`}><Avatar name={getClientName(client, locale)} small color="teal" /><span><strong>{getClientName(client, locale)}</strong></span></Link></td><td data-label={t("invoiceType")}>{t(invoiceKindKey(invoice.kind))}</td><td data-label={t("invoiceDate")}>{formatDate(invoice.date, locale)}</td><td data-label={t("amount")} className="amount-cell">{formatMoney(invoice.amount, locale)}</td><td data-label={t("tax")} className="muted-cell">{formatMoney(invoice.tax, locale)}</td><td data-label={t("submissionStatus")} className="status-cell"><StatusPill label={t(invoiceStatusKey(invoice.status))} tone={toneForInvoice(invoice.status)} /></td><td data-label={t("authorityResponse")} className={invoice.status === "rejected" || invoice.status === "failed" ? "response-error" : "muted-cell"}>{locale === "ar" ? invoice.response : responseEnglish(invoice.status)}</td></tr>; })}</tbody></TableFrame>
      {!visible.length && <EmptyState title={t("noResults")} description={locale === "ar" ? "لا توجد فواتير تطابق هذا البحث أو عامل التصفية." : "No invoices match this search or filter."} action={<Button kind="secondary" onClick={() => { setQuery(""); setStatus("all"); }}>{locale === "ar" ? "مسح البحث والتصفية" : "Clear search and filter"}</Button>} />}
      <div className="table-footer"><span>{locale === "ar" ? "عرض" : "Showing"} {formatNumber(visible.length, locale)} {locale === "ar" ? `من ${formatNumber(demoInvoiceTotal, locale)} فاتورة` : `of ${formatNumber(demoInvoiceTotal, locale)} invoices`}</span><div><button disabled>‹</button><button className="pagination-current">1</button><button>2</button><button>3</button><button disabled>›</button></div></div>
    </section>
  </div>;
}

function responseEnglish(status: DemoInvoice["status"]) {
  const labels: Record<DemoInvoice["status"], string> = { draft: "Not submitted", validating: "Validating locally", pending_submission: "Pending demo submission", cleared: "Cleared (synthetic)", reported: "Reported (synthetic)", rejected: "Review required", failed: "Demo failure — retry needed" };
  return labels[status];
}

function InvoiceDetailsPage({ invoiceId }: { invoiceId: string }) {
  const { locale, t } = useLocale();
  const invoice = demoInvoices.find((item) => item.id === invoiceId) ?? demoInvoices[0];
  const client = demoClients.find((item) => item.id === invoice.clientId) ?? demoClients[0];
  return <div className="page-stack">
    <Link className="back-link" href="/invoices/"><Icon name="arrow" size={14} />{t("invoicesTitle")}</Link>
    <div className="invoice-detail-hero panel"><div><div className="eyebrow">{t("invoiceDetails")}</div><div className="invoice-title-line"><h1 className="mono-title">{invoice.number}</h1><StatusPill label={t(invoiceStatusKey(invoice.status))} tone={toneForInvoice(invoice.status)} /></div><p>{getClientName(client, locale)} <span className="hero-separator">·</span> {formatDate(invoice.date, locale)}</p></div><div className="invoice-detail-actions"><Button kind="secondary" icon="download">{locale === "ar" ? "تنزيل PDF" : "Download PDF"}</Button><button className="icon-button" aria-label={t("actions")}><Icon name="more" /></button></div></div>
    <DemoNotice>{locale === "ar" ? "حالة الفاتورة معروضة من بيانات اصطناعية ولا تمثل اتصالًا بالهيئة." : "Invoice status uses synthetic data and does not represent an authority connection."}</DemoNotice>
    <div className="details-grid invoice-details-grid"><section className="panel detail-card"><div className="panel-heading"><div><div className="section-overline">{locale === "ar" ? "معلومات المستند" : "DOCUMENT INFORMATION"}</div><h2>{t("invoiceDetails")}</h2></div></div><dl className="detail-list"><Detail label={t("client")} value={getLegalName(client, locale)} /><Detail label={t("invoiceType")} value={t(invoiceKindKey(invoice.kind))} /><Detail label={t("invoiceDate")} value={formatDate(invoice.date, locale)} /><Detail label={t("country")} value={locale === "ar" ? "السعودية" : "Saudi Arabia"} /><Detail label={t("taxNumber")} value={client.taxNumber} /><Detail label={locale === "ar" ? "معرّف الجهة" : "Authority reference"} value="DEMO-REF-2026-001" /></dl></section>
      <section className="panel detail-card"><div className="panel-heading"><div><div className="section-overline">{locale === "ar" ? "ملخص المبالغ" : "AMOUNT SUMMARY"}</div><h2>{locale === "ar" ? "الإجمالي" : "Totals"}</h2></div></div><div className="amount-summary"><div><span>{locale === "ar" ? "المجموع قبل الضريبة" : "Subtotal"}</span><strong>{formatMoney(invoice.amount - invoice.tax, locale)}</strong></div><div><span>{t("tax")}</span><strong>{formatMoney(invoice.tax, locale)}</strong></div><div className="amount-total"><span>{locale === "ar" ? "الإجمالي شامل الضريبة" : "Total including tax"}</span><strong>{formatMoney(invoice.amount, locale)}</strong></div></div><div className={`response-card ${invoice.status === "rejected" || invoice.status === "failed" ? "response-error-card" : "response-ok"}`}><Icon name={invoice.status === "rejected" || invoice.status === "failed" ? "alert" : "checkCircle"} size={17} /><div><strong>{t(invoiceStatusKey(invoice.status))}</strong><small>{locale === "ar" ? "حالة اصطناعية — لا يوجد اتصال فعلي مع ZATCA" : "Synthetic state — no live ZATCA connection"}</small></div></div></section>
    </div>
    <InvoiceWorkflow invoiceId={invoice.id} initialStatus={invoice.status} />
    <section className="panel timeline-panel"><div className="panel-heading"><div><div className="section-overline">{locale === "ar" ? "سجل دورة الحياة" : "LIFECYCLE HISTORY"}</div><h2>{locale === "ar" ? "العمليات" : "Events"}</h2></div></div><div className="timeline"><TimelineItem title={t(invoiceStatusKey(invoice.status))} detail={locale === "ar" ? "بيانات توضيحية فقط — لا يوجد اتصال مباشر." : "Illustrative record only — no live connection."} time="28 Dec 2026 · 09:21" done /><TimelineItem title={locale === "ar" ? "تم إرسال المستند" : "Document submitted"} detail={locale === "ar" ? "عملية إرسال تجريبية." : "Synthetic submission event."} time="28 Dec 2026 · 09:20" done /><TimelineItem title={locale === "ar" ? "تم إنشاء المسودة" : "Draft created"} detail={locale === "ar" ? "بواسطة منى أحمد" : "By Mona Ahmed"} time="28 Dec 2026 · 09:14" done /></div></section>
  </div>;
}

function TimelineItem({ title, detail, time, done }: { title: string; detail: string; time: string; done?: boolean }) {
  return <div className="timeline-item"><span className={`timeline-dot ${done ? "timeline-done" : ""}`}>{done && <Icon name="check" size={11} />}</span><div><strong>{title}</strong><small>{detail}</small></div><time>{time}</time></div>;
}


type InvoiceLine = { description: string; quantity: string; unitPrice: string };
type InvoiceDraft = {
  client: string; type: string; date: string; currency: string;
  customer: string; buyerTax: string; lines: InvoiceLine[];
};
const emptyInvoice: InvoiceDraft = {
  client: "", type: "standard", date: "2026-12-28", currency: "SAR",
  customer: "", buyerTax: "", lines: [{ description: "", quantity: "1", unitPrice: "" }]
};

function InvoiceFormPage({ notify }: { notify: (message?: string) => void }) {
  const { locale, t } = useLocale();
  const [draft, setDraft] = useState<InvoiceDraft>(emptyInvoice);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const { status, savedAt, clear } = useLocalDraft<InvoiceDraft>(
    "sandi-draft-invoice", draft, locale,
    (restored) => setDraft({ ...emptyInvoice, ...restored, lines: restored.lines?.length ? restored.lines : emptyInvoice.lines })
  );
  const set = (field: "client" | "type" | "date" | "currency" | "customer" | "buyerTax") =>
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setDraft((current) => ({ ...current, [field]: event.target.value }));
      setErrors((current) => ({ ...current, [field]: "" }));
      setSaved(false);
    };
  const setLine = (index: number, field: keyof InvoiceLine) => (event: ChangeEvent<HTMLInputElement>) => {
    setDraft((current) => ({
      ...current,
      lines: current.lines.map((line, i) => (i === index ? { ...line, [field]: event.target.value } : line))
    }));
    setErrors((current) => ({ ...current, lines: "" }));
    setSaved(false);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!draft.client) next.client = locale === "ar" ? "اختر المنشأة." : "Choose the client.";
    if (!draft.date) next.date = locale === "ar" ? "أدخل تاريخ الفاتورة." : "Enter the invoice date.";
    if (!draft.customer.trim()) next.customer = locale === "ar" ? "أدخل اسم العميل." : "Enter the customer name.";
    const validLine = draft.lines.some((line) => line.description.trim() && Number(line.quantity) >= 1 && Number(line.unitPrice) > 0);
    if (!validLine) {
      next.lines = locale === "ar"
        ? "أضف بندًا واحدًا على الأقل: وصف وكمية (1 فأكثر) وسعر وحدة أكبر من صفر."
        : "Add at least one line: description, quantity (1 or more) and unit price above zero.";
    }
    setErrors(next);
    if (Object.keys(next).length) {
      window.setTimeout(() => focusFirstInvalid(formRef.current), 0);
      return;
    }
    setSaved(true);
    clear();
    notify(locale === "ar" ? "حُفظت مسودة الفاتورة محليًا للمراجعة (بيانات تجريبية، بلا حساب ضريبة)." : "Invoice draft saved locally for review (demo data, no tax calculation).");
  };

  const clearDraft = () => {
    setDraft(emptyInvoice);
    setErrors({});
    setSaved(false);
    clear();
  };

  return <div className="page-stack">
    <Link className="back-link" href="/invoices/"><Icon name="arrow" size={14} />{t("invoicesTitle")}</Link>
    <PageHeading eyebrow={locale === "ar" ? "فاتورة جديدة" : "NEW DOCUMENT"} title={t("createNewInvoice")} description={t("invoiceFormIntro")} />
    <DemoNotice>{t("taxNotCalculated")} · {t("noLiveConnection")}</DemoNotice>
    <DraftNotice status={status} savedAt={savedAt} locale={locale} onClear={clearDraft} />
    <ErrorSummary errors={errors} locale={locale} />
    <form className="invoice-create-layout" onSubmit={submit} noValidate ref={formRef}>
      <div className="form-layout">
        <section className="panel form-section"><div className="form-section-head"><span className="form-step">01</span><div><h2>{locale === "ar" ? "بيانات الفاتورة" : "Invoice details"}</h2><p>{locale === "ar" ? "حدد المنشأة ونوع المستند." : "Choose the client and document type."}</p></div></div>
          <div className="form-grid">
            <label>{t("client")} *<select value={draft.client} onChange={set("client")} aria-invalid={Boolean(errors.client)} aria-describedby={errors.client ? "inv-client-error" : undefined}><option value="" disabled>{t("selectClient")}</option>{demoClients.map((client) => <option key={client.id} value={client.id}>{getClientName(client, locale)}</option>)}</select><FieldError id="inv-client-error" message={errors.client} /></label>
            <label>{t("invoiceKind")}<select value={draft.type} onChange={set("type")}><option value="standard">{t("standardInvoice")}</option><option value="simplified">{t("simplifiedInvoice")}</option><option value="credit">{t("creditNote")}</option><option value="debit">{t("debitNote")}</option></select></label>
            <label>{t("invoiceDate")} *<input type="date" dir="ltr" value={draft.date} onChange={set("date")} aria-invalid={Boolean(errors.date)} aria-describedby={errors.date ? "inv-date-error" : "inv-date-hint"} /><FieldError id="inv-date-error" message={errors.date} /></label>
            <label>{t("currency")}<select value={draft.currency} onChange={set("currency")}><option value="SAR">SAR — Saudi Riyal</option><option value="EGP">EGP — Egyptian Pound</option></select></label>
            <p className="field-hint field-wide" id="inv-date-hint">{locale === "ar" ? "صيغة التاريخ: سنة-شهر-يوم (مثال: 2026-12-28)." : "Date format: year-month-day (for example 2026-12-28)."}</p>
          </div>
        </section>
        <section className="panel form-section"><div className="form-section-head"><span className="form-step">02</span><div><h2>{locale === "ar" ? "بيانات المشتري" : "Customer details"}</h2><p>{locale === "ar" ? "بيانات تجريبية لمسودة قابلة للمراجعة." : "Synthetic data for a reviewable draft."}</p></div></div>
          <div className="form-grid">
            <label>{t("customerName")} *<input value={draft.customer} onChange={set("customer")} aria-invalid={Boolean(errors.customer)} aria-describedby={errors.customer ? "inv-customer-error" : undefined} placeholder={locale === "ar" ? "اسم العميل" : "Customer name"} /><FieldError id="inv-customer-error" message={errors.customer} /></label>
            <label>{locale === "ar" ? "الرقم الضريبي للمشتري" : "Buyer tax number"}<input value={draft.buyerTax} onChange={set("buyerTax")} dir="ltr" inputMode="numeric" placeholder="3XXXXXXXXXXXXXX" /></label>
          </div>
        </section>
        <section className="panel form-section"><div className="form-section-head"><span className="form-step">03</span><div><h2>{locale === "ar" ? "بنود الفاتورة" : "Invoice lines"}</h2><p>{locale === "ar" ? "يتم حفظ البنود كمسودة فقط." : "Lines are saved as a draft only."}</p></div></div>
          <div className="invoice-line-heading"><span>{t("lineDescription")} *</span><span>{t("quantity")} *</span><span>{t("unitPrice")} *</span><span>{t("amount")}</span><span /></div>
          {draft.lines.map((line, index) => (
            <div className="invoice-line-row" key={index}>
              <input aria-label={t("lineDescription")} value={line.description} onChange={setLine(index, "description")} aria-invalid={Boolean(errors.lines)} placeholder={locale === "ar" ? "وصف الخدمة أو المنتج" : "Service or item description"} />
              <input aria-label={t("quantity")} type="number" dir="ltr" min="1" value={line.quantity} onChange={setLine(index, "quantity")} aria-invalid={Boolean(errors.lines)} />
              <input aria-label={t("unitPrice")} type="number" dir="ltr" min="0" step="0.01" value={line.unitPrice} onChange={setLine(index, "unitPrice")} aria-invalid={Boolean(errors.lines)} placeholder="0.00" />
              <span className="line-total">{line.description && Number(line.unitPrice) > 0 ? formatMoney(Number(line.quantity || 0) * Number(line.unitPrice), locale, draft.currency) : "—"}</span>
              <button type="button" className="icon-button" onClick={() => setDraft((current) => ({ ...current, lines: current.lines.length > 1 ? current.lines.filter((_, i) => i !== index) : current.lines }))} aria-label={locale === "ar" ? "حذف البند" : "Remove line"}><Icon name="close" size={15} /></button>
            </div>
          ))}
          <FieldError id="inv-lines-error" message={errors.lines} />
          <button type="button" className="add-line-button" onClick={() => setDraft((current) => ({ ...current, lines: [...current.lines, { description: "", quantity: "1", unitPrice: "" }] }))}><Icon name="plus" size={15} />{t("addLine")}</button>
        </section>
      </div>
      <aside className="invoice-sidebar panel"><div className="section-overline">{locale === "ar" ? "مراجعة المسودة" : "DRAFT REVIEW"}</div><h2>{locale === "ar" ? "ملخص الفاتورة" : "Invoice summary"}</h2>
        <div className="draft-preview"><span className="draft-document-icon"><Icon name="file" size={23} /></span><strong>{draft.type === "standard" ? t("standardInvoice") : draft.type === "simplified" ? t("simplifiedInvoice") : draft.type === "credit" ? t("creditNote") : t("debitNote")}</strong><small>{locale === "ar" ? "تظهر هنا معاينة المستند" : "Document preview appears here"}</small></div>
        <div className="amount-summary"><div><span>{locale === "ar" ? "المجموع الفرعي" : "Subtotal"}</span><strong>—</strong></div><div><span>{t("tax")}</span><strong>—</strong></div><div className="amount-total"><span>{locale === "ar" ? "الإجمالي" : "Total"}</span><strong>—</strong></div></div>
        <p className="sidebar-note"><Icon name="info" size={15} />{t("taxNotCalculated")}</p>
        <Button type="submit" icon="file" className="full-button">{saved ? t("complete") : locale === "ar" ? "حفظ للمراجعة" : "Save for review"}</Button>
        <Button kind="secondary" className="full-button" onClick={() => notify(locale === "ar" ? "المسودة محفوظة تلقائيًا في هذا المتصفح، حتى لو لم تكتمل." : "The draft is autosaved in this browser, even if incomplete.")}>{t("saveDraft")}</Button>
        <Button href="/invoices/" kind="ghost" className="full-button">{t("cancel")}</Button>
      </aside>
    </form>
  </div>;
}


const invoiceFields: { id: string; label: MessageKey }[] = [
  { id: "invoiceNumber", label: "invoiceNumber" },
  { id: "client", label: "client" },
  { id: "invoiceDate", label: "invoiceDate" },
  { id: "amount", label: "amount" },
  { id: "tax", label: "tax" }
];

function ImportWizard() {
  const { locale, t } = useLocale();
  const [step, setStep] = useState(0);
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [fileError, setFileError] = useState("");
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [importClientId, setImportClientId] = useState(demoClients[0].id);
  const [rememberedMapping, setRememberedMapping] = useState(false);

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setFileError("");
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { setFileError(locale === "ar" ? "حجم الملف يتجاوز 10 ميغابايت." : "File exceeds 10 MB."); return; }
    if (!/\.(xlsx|csv)$/i.test(file.name)) { setFileError(locale === "ar" ? "اختر ملف XLSX أو CSV." : "Choose an XLSX or CSV file."); return; }
    setBusy(true);
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array", sheets: 0, dense: true });
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) throw new Error("No worksheet found.");
      const worksheet = workbook.Sheets[sheetName];
      const rawRows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1, defval: "", raw: false });
      if (!rawRows.length) throw new Error("The selected sheet is empty.");
      const nextHeaders = (rawRows[0] ?? []).map((cell) => String(cell ?? "").trim());
      const nextRows = rawRows.slice(1, 5001).map((row) => nextHeaders.map((_, index) => String(row[index] ?? "").trim()));
      if (nextHeaders.every((header) => !header) || nextRows.length === 0) throw new Error("The selected sheet needs headers and data rows.");
      setFileName(file.name);
      setHeaders(nextHeaders);
      setRows(nextRows);
      const suggested = suggestColumnMapping(nextHeaders, invoiceFields.map((field) => field.id));
      let nextMapping = suggested;
      let remembered = false;
      try {
        const saved = window.localStorage.getItem(mappingMemoryKey(importClientId, nextHeaders));
        if (saved) {
          const parsed = JSON.parse(saved) as Record<string, string>;
          nextMapping = Object.fromEntries(invoiceFields.map((field) => [field.id, nextHeaders.includes(parsed[field.id]) ? parsed[field.id] : suggested[field.id] ?? ""]));
          remembered = true;
        }
      } catch { /* local mapping memory is optional */ }
      setMapping(nextMapping);
      setRememberedMapping(remembered);
      setStep(1);
    } catch {
      setFileError(locale === "ar" ? "تعذرت قراءة الملف. تحقق من تنسيقه والصف الأول." : "Could not read the file. Check the format and first row.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  const validRows = rows.filter((row) => invoiceFields.slice(0, 4).every((field) => {
    const header = mapping[field.id];
    const index = headers.indexOf(header);
    return index >= 0 && Boolean(row[index]);
  })).length;
  const errorRows = rows.length - validRows;
  const wizardTitles = [t("stepChooseFile"), t("stepMapColumns"), t("stepPreview"), t("stepValidation")];

  return <div className="page-stack">
    <PageHeading eyebrow={locale === "ar" ? "استيراد وتصدير" : "DATA EXCHANGE"} title={t("importTitle")} description={t("importSubtitle")} actions={<Button kind="secondary" icon="download" onClick={() => downloadTemplate(locale)}>{locale === "ar" ? "تنزيل القالب" : "Download template"}</Button>} />
    <DemoNotice>{locale === "ar" ? "تتم قراءة الملف داخل المتصفح لهذه المعاينة فقط؛ لا يُرفع أو يُحفظ على خادم." : "The file is read in this browser preview only; it is not uploaded or stored on a server."}</DemoNotice>
    <section className="panel wizard-panel">
      <div className="wizard-steps">{wizardTitles.map((title, index) => <div className={`wizard-step ${step === index ? "wizard-step-active" : ""} ${step > index ? "wizard-step-done" : ""}`} key={title}><span>{step > index ? <Icon name="check" size={14} /> : `0${index + 1}`}</span><strong>{title}</strong>{index < wizardTitles.length - 1 && <i />}</div>)}</div>
      {step === 0 && <div className="wizard-body"><label className="wave-field import-client-field"><span>{locale === "ar" ? "المنشأة صاحبة ملف الاستيراد" : "Establishment for this import"}</span><select value={importClientId} onChange={(event) => setImportClientId(event.target.value)}>{demoClients.map((client) => <option key={client.id} value={client.id}>{getClientName(client, locale)}</option>)}</select><small>{locale === "ar" ? "تُحفظ مطابقة الأعمدة لهذه المنشأة في هذا المتصفح فقط." : "Column mapping is remembered for this establishment in this browser only."}</small></label><div className="upload-dropzone"><span className="upload-illustration"><Icon name="upload" size={24} /></span><h2>{t("dropFile")}</h2><p>{t("supportedFiles")}</p><label className="button button-primary upload-label">{busy ? (locale === "ar" ? "جارٍ قراءة الملف..." : "Reading file...") : t("chooseFile")}<input type="file" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" onChange={readFile} disabled={busy} /></label><span className="template-hint"><Icon name="file" size={14} />{locale === "ar" ? "استخدم قالب سندي لتسهيل مطابقة الأعمدة." : "Use the SANDI template for easier column mapping."}</span>{busy && <LoadingState label={locale === "ar" ? "جارٍ قراءة الملف محليًا..." : "Reading the file locally..."} />}{fileError && <ErrorState title={locale === "ar" ? "تعذرت قراءة الملف" : "Could not read the file"} description={fileError} />}</div><div className="import-guidance"><div><span>01</span><p>{locale === "ar" ? "اختر ملف XLSX أو CSV من جهازك." : "Choose an XLSX or CSV file from your device."}</p></div><div><span>02</span><p>{locale === "ar" ? "طابق الأعمدة مع حقول الفاتورة." : "Map columns to invoice fields."}</p></div><div><span>03</span><p>{locale === "ar" ? "راجع الصفوف قبل بدء الاستيراد." : "Review rows before starting the import."}</p></div></div></div>}
      {step === 1 && <div className="wizard-content"><div className="wizard-file-row"><span className="file-badge"><Icon name="file" size={18} /></span><div><strong>{fileName}</strong><small>{rows.length} {locale === "ar" ? "صف بيانات ·" : "data rows ·"} {headers.length} {locale === "ar" ? "أعمدة" : "columns"}</small></div><StatusPill label={locale === "ar" ? "تمت القراءة محليًا" : "Read locally"} tone="success" /></div>{rememberedMapping && <div className="inline-alert alert-wide" role="status"><Icon name="checkCircle" size={16} /><span>{locale === "ar" ? "استعدنا مطابقة الأعمدة المحفوظة لهذه المنشأة من هذا المتصفح." : "Restored the saved column mapping for this establishment from this browser."}</span><button className="text-link" onClick={() => { try { window.localStorage.removeItem(mappingMemoryKey(importClientId, headers)); } catch { /* optional */ } setRememberedMapping(false); }}>{locale === "ar" ? "نسيانها" : "Forget it"}</button></div>}<div className="mapping-grid">{invoiceFields.map((field) => <label key={field.id}><span>{t(field.label)}{field.id !== "tax" && <b>*</b>}</span><select value={mapping[field.id] ?? ""} onChange={(event) => setMapping({ ...mapping, [field.id]: event.target.value })}><option value="">{locale === "ar" ? "لا يوجد عمود مطابق" : "No matching column"}</option>{headers.filter(Boolean).map((header, index) => <option key={`${header}-${index}`} value={header}>{header}</option>)}</select></label>)}</div><div className="wizard-actions"><Button kind="secondary" onClick={() => setStep(0)}>{t("previous")}</Button><Button onClick={() => { try { window.localStorage.setItem(mappingMemoryKey(importClientId, headers), JSON.stringify(mapping)); } catch { /* optional */ } setRememberedMapping(true); setStep(2); }} icon="arrow">{t("continue")}</Button></div></div>}
      {step === 2 && <div className="wizard-content"><div className="preview-summary"><div><strong>{fileName}</strong><small>{locale === "ar" ? "معاينة أول 5 صفوف" : "Preview of first 5 rows"}</small></div><span>{rows.length} {locale === "ar" ? "صفًا" : "rows"}</span></div><div className="table-frame"><table><thead><tr>{headers.map((header, index) => <th key={`${header}-${index}`}>{header || (locale === "ar" ? "بلا عنوان" : "Untitled")}</th>)}</tr></thead><tbody>{rows.slice(0, 5).map((row, rowIndex) => <tr key={rowIndex}>{headers.map((header, index) => <td key={`${header}-${index}`}>{row[index] || "—"}</td>)}</tr>)}</tbody></table></div><div className="wizard-actions"><Button kind="secondary" onClick={() => setStep(1)}>{t("previous")}</Button><Button onClick={() => setStep(3)} icon="arrow">{t("continue")}</Button></div></div>}
      {step === 3 && <div className="wizard-content"><div className="import-result-banner"><span className="result-check"><Icon name="check" size={17} /></span><div><h2>{t("importSummary")}</h2><p>{locale === "ar" ? "تم التحقق من البيانات محليًا. لن تُنشأ سجلات محفوظة في هذا العرض." : "Rows were checked locally. This preview will not create persisted records."}</p></div></div><div className="import-result-grid"><ResultCount title={t("validRows")} value={validRows} tone="green" /><ResultCount title={t("warningRows")} value="0" tone="amber" /><ResultCount title={t("errorRows")} value={errorRows} tone="red" /></div>{errorRows > 0 && <div className="inline-alert alert-wide"><Icon name="alert" size={16} /><span>{locale === "ar" ? "تحتوي بعض الصفوف على بيانات مطلوبة ناقصة. راجع مطابقة الأعمدة." : "Some rows are missing required fields. Review the column mapping."}</span></div>}<div className="wizard-actions"><Button kind="secondary" onClick={() => setStep(2)}>{t("previous")}</Button><Button onClick={() => { setStep(0); setRows([]); setHeaders([]); setFileName(""); }}>{locale === "ar" ? "بدء استيراد جديد" : "Start another import"}</Button></div></div>}
    </section>
    <p className="security-note"><Icon name="shield" size={15} />{locale === "ar" ? "لا ترفع بيانات حقيقية أو مستندات تحتوي على معلومات شخصية إلى العرض التجريبي." : "Do not use real customer records or personal documents in this preview."}</p>
  </div>;
}

function ResultCount({ title, value, tone }: { title: string; value: number | string; tone: "green" | "amber" | "red" }) {
  return <div className="result-count"><span className={`result-count-number result-${tone}`}>{value}</span><span>{title}</span></div>;
}

function downloadTemplate(locale: "ar" | "en") {
  const sheet = XLSX.utils.aoa_to_sheet([locale === "ar" ? ["رقم الفاتورة", "المنشأة", "التاريخ", "المبلغ", "الضريبة"] : ["Invoice number", "Client", "Date", "Amount", "Tax"]]);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Invoices");
  XLSX.writeFile(book, "sandi-invoice-template.xlsx");
}

function IntegrationsPage({ notify }: { notify: (message?: string) => void }) {
  const { locale, t } = useLocale();
  const integrations = [
    { title: t("zatcaName"), description: t("zatcaDescription"), mark: "SA", tone: "green", status: t("disconnected"), detail: locale === "ar" ? "موصل غير مهيّأ" : "Connector not configured" },
    { title: t("etaName"), description: t("etaDescription"), mark: "EG", tone: "gold", status: t("notConfigured"), detail: locale === "ar" ? "بحث معماري فقط" : "Architecture research only" },
    { title: t("whatsappName"), description: t("whatsappDescription"), mark: "WA", tone: "teal", status: t("disconnected"), detail: locale === "ar" ? "لا يتم إرسال رسائل" : "No messages are sent" }
  ];
  return <div className="page-stack"><PageHeading eyebrow={locale === "ar" ? "الموصلات والخدمات" : "PROVIDERS & SERVICES"} title={t("integrationsTitle")} description={t("integrationsSubtitle")} /><DemoNotice>{t("noLiveConnection")} · {locale === "ar" ? "لا تُخزن مفاتيح أو شهادات في هذه الواجهة." : "No keys or certificates are stored in this interface."}</DemoNotice><div className="integration-hero panel"><span className="integration-hero-icon"><Icon name="plug" size={21} /></span><div><div className="section-overline">{locale === "ar" ? "حالة الاتصال" : "CONNECTION STATUS"}</div><h2>{locale === "ar" ? "كل الموصلات مفصولة بأمان" : "All connectors are safely disconnected"}</h2><p>{locale === "ar" ? "سيتم إعداد الاتصالات من خادم محمي بعد اعتماد نطاق التكامل." : "Connectors will be configured through a secure backend after the integration scope is approved."}</p></div><StatusPill label={t("disconnected")} tone="neutral" /></div><div className="integration-grid">{integrations.map((item) => <article className="panel integration-card" key={item.mark}><div className="integration-card-top"><span className={`integration-logo integration-${item.tone}`}>{item.mark}</span><StatusPill label={item.status} tone={item.tone === "green" ? "warning" : "neutral"} /></div><h3>{item.title}</h3><p>{item.description}</p><div className="integration-detail"><span className="integration-state-dot" />{item.detail}</div><button className="integration-action" onClick={() => notify(locale === "ar" ? "إعداد الموصل غير متاح في العرض." : "Connector setup is unavailable in this preview.")}>{t("configuration")}<Icon name="arrow" size={14} /></button></article>)}</div><section className="panel integration-security"><span className="security-shield"><Icon name="shield" size={19} /></span><div><h3>{locale === "ar" ? "الشهادات والمفاتيح تبقى في الخادم" : "Certificates and keys stay on the backend"}</h3><p>{locale === "ar" ? "لا يتم إدخال كلمات مرور بوابة الهيئة أو المفاتيح الخاصة في الواجهة الأمامية." : "Portal passwords and private keys must never be entered into the frontend."}</p></div><Link href="/settings/"><Icon name="arrow" size={15} />{t("settingsTitle")}</Link></section></div>;
}

function TasksPage({ notify }: { notify: (message?: string) => void }) {
  const { locale, t } = useLocale();
  const [done, setDone] = useState<string[]>(demoTasks.filter((task) => task.done).map((task) => task.id));
  const openTasks = demoTasks.filter((task) => !done.includes(task.id));
  return <div className="page-stack"><PageHeading eyebrow={locale === "ar" ? "مركز المتابعة" : "WORK QUEUE"} title={t("tasksTitle")} description={t("tasksSubtitle")} actions={<Button kind="secondary" icon="filter">{t("filter")}</Button>} /><div className="task-summary-row"><MiniStat label={t("dueToday")} value="06" icon="calendar" /><MiniStat label={t("overdue")} value="02" icon="alert" /><MiniStat label={t("completed")} value={String(done.length).padStart(2, "0")} icon="checkCircle" /></div><div className="task-columns"><section className="panel task-panel"><div className="panel-heading"><div><div className="section-overline">{locale === "ar" ? "قائمة الأولوية" : "PRIORITY QUEUE"}</div><h2>{locale === "ar" ? "المهام المفتوحة" : "Open tasks"}</h2></div><span className="counter-badge">{openTasks.length}</span></div><div className="task-list">{openTasks.map((task) => { const client = demoClients.find((item) => item.id === task.clientId) ?? demoClients[0]; return <div className="task-item" key={task.id}><button className="task-check" aria-label={t("markDone")} onClick={() => { setDone([...done, task.id]); notify(locale === "ar" ? "اكتملت المهمة محليًا." : "Task completed locally."); }} /><span className={`priority-mark priority-${task.priority}`} /><div className="task-copy"><strong>{task.title}</strong><small><Link href={`/clients/${client.id}/`}>{getClientName(client, locale)}</Link><span>·</span>{locale === "ar" ? "مسندة إلى " : "Assigned to "}{getEmployeeName(client.ownerKey, locale)}</small></div><span className={task.due === "أمس" ? "task-due task-overdue" : "task-due"}><Icon name="calendar" size={13} />{locale === "ar" ? task.due : task.due === "اليوم" ? "Today" : "Yesterday"}</span><button className="icon-button compact" aria-label={t("actions")}><Icon name="more" size={16} /></button></div>; })}{openTasks.length === 0 && <EmptyState icon="checkCircle" title={locale === "ar" ? "لا توجد مهام مفتوحة" : "No open tasks"} description={locale === "ar" ? "أنجزت كل المهام التجريبية في هذه القائمة." : "All demo tasks in this list are done."} />}</div></section><aside className="panel task-side"><div className="panel-heading"><div><div className="section-overline">{locale === "ar" ? "توزيع العمل" : "WORKLOAD"}</div><h2>{locale === "ar" ? "حسب المسؤول" : "By owner"}</h2></div></div>{[["employeeOne", "12"], ["employeeTwo", "09"], ["employeeThree", "07"], ["employeeFour", "05"]].map(([key, count], index) => <div className="workload-row" key={key}><Avatar name={getEmployeeName(key as DemoClient["ownerKey"], locale)} small color={index === 1 ? "gold" : index === 2 ? "violet" : "teal"} /><span>{getEmployeeName(key as DemoClient["ownerKey"], locale)}</span><strong>{count}</strong><div className="workload-track"><i style={{ width: `${Number(count) * 5}%` }} /></div></div>)}</aside></div></div>;
}

function ReportsPage() {
  const { locale, t } = useLocale();
  const barHeights = [36, 47, 39, 62, 58, 75, 69, 88, 72, 95, 81, 100];
  return <div className="page-stack"><PageHeading eyebrow={locale === "ar" ? "تحليلات المكتب" : "OFFICE ANALYTICS"} title={t("reportsTitle")} description={t("reportsSubtitle")} actions={<Button kind="secondary" icon="download">{locale === "ar" ? "تصدير التقرير" : "Export report"}</Button>} /><DemoNotice>{t("syntheticRecords")}</DemoNotice><section className="metrics-grid reports-metrics"><Metric title={t("clientsTotal")} value="56" change="+4" trend="up" icon="building" tone="teal" caption={locale === "ar" ? "مقارنة بالشهر السابق" : "vs. last month"} /><Metric title={locale === "ar" ? "إجمالي الفواتير التجريبية" : "Total demo invoices"} value={formatNumber(demoInvoiceTotal, locale)} change="+11.2%" trend="up" icon="receipt" tone="blue" caption={locale === "ar" ? "هذا الشهر" : "this month"} /><Metric title={t("acceptedInvoices")} value={`${((acceptedInvoiceCount / demoInvoiceTotal) * 100).toFixed(1)}%`} change={formatNumber(acceptedInvoiceCount, locale)} trend="up" icon="checkCircle" tone="green" caption={locale === "ar" ? "من الإجمالي" : "of total"} /><Metric title={locale === "ar" ? "تحقق + بانتظار الإرسال" : "Validating + pending"} value={formatNumber(inProgressInvoiceCount, locale)} change={locale === "ar" ? "قيد المتابعة" : "in progress"} trend="flat" icon="clock" tone="gold" caption={locale === "ar" ? "قيد المتابعة" : "under review"} /></section><div className="dashboard-grid report-charts"><section className="panel chart-panel"><div className="panel-heading"><div><div className="section-overline">{locale === "ar" ? "اتجاه شهري" : "MONTHLY TREND"}</div><h2>{t("invoiceOverview")}</h2></div><button className="toolbar-select">{locale === "ar" ? "آخر 12 شهرًا" : "Last 12 months"}<Icon name="chevron" size={14} /></button></div><div className="report-chart-summary"><strong>{formatNumber(demoInvoiceTotal, locale)}</strong><span className="positive-change"><Icon name="trend" size={14} /> 11.2%</span></div><div className="report-bar-chart">{barHeights.map((height, index) => <div key={index}><span style={{ height: `${height}%` }} /><small>{locale === "ar" ? ["ينا", "فبر", "مار", "أبر", "ماي", "يون", "يول", "أغس", "سبت", "أكت", "نوف", "ديس"][index] : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][index]}</small></div>)}</div></section><section className="panel report-breakdown"><div className="panel-heading"><div><div className="section-overline">{locale === "ar" ? "توزيع الحالات" : "STATUS BREAKDOWN"}</div><h2>{t("submissionStatus")}</h2></div></div><div className="donut-wrap"><div className="donut-chart"><div><strong>{((acceptedInvoiceCount / demoInvoiceTotal) * 100).toFixed(1)}%</strong><small>{t("acceptedInvoices")}</small></div></div></div><div className="donut-legend"><span><i className="legend-green" />{t("acceptedInvoices")} <strong>{formatNumber(acceptedInvoiceCount, locale)}</strong></span><span><i className="legend-amber" />{locale === "ar" ? "تحقق + إرسال" : "Validating + pending"} <strong>{formatNumber(inProgressInvoiceCount, locale)}</strong></span><span><i className="legend-red" />{locale === "ar" ? "مرفوضة + فاشلة" : "Rejected + failed"} <strong>{formatNumber(attentionInvoiceCount, locale)}</strong></span><span>{locale === "ar" ? "مسودة" : "Draft"} <strong>{formatNumber(demoInvoiceStatusCounts.draft, locale)}</strong></span></div></section></div><section className="panel report-client-table"><div className="panel-heading"><div><div className="section-overline">{locale === "ar" ? "أعلى نشاط" : "MOST ACTIVE"}</div><h2>{t("clientActivity")}</h2></div><Link href="/clients/" className="text-link">{t("seeAll")}<Icon name="arrow" size={13} /></Link></div><div className="report-client-list">{demoClients.slice(0, 4).map((client, index) => <div className="report-client-row" key={client.id}><span className="rank">{String(index + 1).padStart(2, "0")}</span><Avatar name={getClientName(client, locale)} small /><strong>{getClientName(client, locale)}</strong><div className="report-track"><i style={{ width: `${100 - index * 14}%` }} /></div><span>{[128, 94, 78, 56][index]} {locale === "ar" ? "فاتورة" : "invoices"}</span></div>)}</div></section><div className="wave-grid"><CashflowPanel /><AnomalyPanel /></div><ReportsExplorer /></div>;
}

function TeamPage({ notify }: { notify: (message?: string) => void }) {
  const { locale, t } = useLocale();
  const people = [
    { name: t("employeeOne"), email: "mona@sandi.example", role: t("managerRole"), color: "teal" as const, clients: "16" },
    { name: t("employeeTwo"), email: "omar@sandi.example", role: t("accountantRole"), color: "gold" as const, clients: "12" },
    { name: t("employeeThree"), email: "sara@sandi.example", role: t("accountantRole"), color: "violet" as const, clients: "10" },
    { name: t("employeeFour"), email: "youssef@sandi.example", role: t("viewerRole"), color: "blue" as const, clients: "8" }
  ];
  return <div className="page-stack"><PageHeading eyebrow={locale === "ar" ? "إدارة الوصول" : "ACCESS MANAGEMENT"} title={t("teamTitle")} description={t("teamSubtitle")} actions={<Button icon="plus" onClick={() => notify(locale === "ar" ? "الدعوات غير مفعلة حتى ربط نظام الهوية." : "Invitations are unavailable until identity is connected.")}>{t("inviteMember")}</Button>} /><DemoNotice>{locale === "ar" ? "الأدوار المعروضة للتوضيح فقط ولا تفرض صلاحيات فعلية." : "Roles shown are illustrative and do not enforce authorization."}</DemoNotice><div className="team-summary"><MiniStat label={locale === "ar" ? "أعضاء الفريق" : "Team members"} value="05" icon="users" /><MiniStat label={locale === "ar" ? "المنشآت المسندة" : "Assigned clients"} value="56" icon="building" /><MiniStat label={locale === "ar" ? "دعوات معلقة" : "Pending invites"} value="02" icon="mail" /></div><section className="panel data-panel"><div className="table-meta"><div><strong>{locale === "ar" ? "أعضاء المكتب" : "Office members"}</strong><span className="table-total">5 {locale === "ar" ? "أعضاء" : "members"}</span></div><button className="filter-button"><Icon name="filter" size={15} />{t("filter")}</button></div><TableFrame className="card-table"><thead><tr><th>{t("member")}</th><th>{t("role")}</th><th>{locale === "ar" ? "المنشآت المسندة" : "Assigned clients"}</th><th>{locale === "ar" ? "آخر نشاط" : "Last active"}</th><th>{t("status")}</th><th /></tr></thead><tbody>{people.map((person, index) => <tr key={person.email}><td data-label={t("member")}><div className="client-cell"><Avatar name={person.name} color={person.color} small /><span><strong>{person.name}</strong><small>{person.email}</small></span></div></td><td data-label={t("role")}>{person.role}</td><td data-label={locale === "ar" ? "المنشآت المسندة" : "Assigned clients"}>{person.clients}</td><td data-label={locale === "ar" ? "آخر نشاط" : "Last active"} className="muted-cell">{index === 0 ? (locale === "ar" ? "الآن" : "Now") : locale === "ar" ? "قبل ساعتين" : "2 hours ago"}</td><td data-label={t("status")} className="status-cell"><StatusPill label={t("active")} tone="success" /></td><td className="actions-cell"><button className="icon-button compact" aria-label={t("actions")}><Icon name="more" /></button></td></tr>)}</tbody></TableFrame></section><TeamPermissionsMatrix /><section className="panel permissions-panel"><span className="permission-icon"><Icon name="shield" size={19} /></span><div><h3>{locale === "ar" ? "تحكم دقيق بالصلاحيات" : "Fine-grained access control"}</h3><p>{locale === "ar" ? "سيتطلب الوصول الفعلي إلى بيانات العملاء تفويضًا ونطاقًا مسندًا في الخلفية." : "Real access to client data will require a backend grant and assigned scope."}</p></div><Button kind="secondary" onClick={() => notify(locale === "ar" ? "مصفوفة الأدوار ستكون ضمن إعداد الخادم." : "The role matrix will be configured in the backend.")}>{locale === "ar" ? "عرض مصفوفة الأدوار" : "View role matrix"}</Button></section></div>;
}

function SettingsPage({ notify }: { notify: (message?: string) => void }) {
  const { locale, t } = useLocale();
  const { setLocale } = useLocale();
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); notify(locale === "ar" ? "تم حفظ الإعدادات محليًا." : "Settings saved locally."); };
  return <div className="page-stack"><PageHeading eyebrow={locale === "ar" ? "التفضيلات" : "PREFERENCES"} title={t("settingsTitle")} description={t("settingsSubtitle")} /><div className="settings-layout"><aside className="panel settings-nav"><button className="settings-nav-active"><Icon name="building" size={16} />{locale === "ar" ? "بيانات المكتب" : "Office details"}</button><button><Icon name="users" size={16} />{locale === "ar" ? "أعضاء الفريق" : "Team members"}</button><button><Icon name="shield" size={16} />{locale === "ar" ? "الأمان والوصول" : "Security & access"}</button><button><Icon name="bell" size={16} />{locale === "ar" ? "التنبيهات" : "Notifications"}</button></aside><form className="panel settings-form" onSubmit={submit}><div className="settings-form-head"><span className="settings-workspace-icon">س</span><div><h2>{locale === "ar" ? "معلومات مساحة العمل" : "Workspace information"}</h2><p>{locale === "ar" ? "تظهر هذه المعلومات لأعضاء المكتب." : "This information is visible to office members."}</p></div><Button type="submit" icon="check">{t("saveChanges")}</Button></div><div className="form-grid"><label>{t("officeName")}<input defaultValue={t("workspaceName")} /></label><label>{t("officeEmail")}<input type="email" defaultValue="office@sandi.example" /></label><label>{t("timezone")}<select defaultValue="Africa/Cairo"><option value="Africa/Cairo">Africa/Cairo · UTC+02:00</option><option value="Asia/Riyadh">Asia/Riyadh · UTC+03:00</option></select></label><label>{t("language")}<select value={locale} onChange={(event) => setLocale(event.target.value as "ar" | "en")}><option value="ar">العربية</option><option value="en">English</option></select></label></div><div className="settings-divider" /><div className="settings-option"><span><strong>{locale === "ar" ? "العملة الافتراضية" : "Default currency"}</strong><small>{locale === "ar" ? "تستخدم في ملخصات لوحة المكتب." : "Used in office summaries."}</small></span><select defaultValue="SAR"><option value="SAR">SAR — Saudi Riyal</option><option value="EGP">EGP — Egyptian Pound</option></select></div><div className="settings-option"><span><strong>{locale === "ar" ? "التحقق متعدد العوامل" : "Multi-factor authentication"}</strong><small>{locale === "ar" ? "جاهزية مستقبلية؛ تسجيل الدخول غير متصل." : "Future readiness; sign-in is not connected."}</small></span><StatusPill label={locale === "ar" ? "غير مفعّل" : "Not enabled"} tone="neutral" /></div><div className="settings-security-note"><Icon name="shield" size={16} /><span>{locale === "ar" ? "ستدار بيانات الاعتماد والشهادات من خادم آمن، وليس من هذه الصفحة." : "Credentials and certificates will be managed by a secure backend, not this page."}</span></div></form></div><SettingsExtras /></div>;
}

function AssistantPage() {
  const { locale, t } = useLocale();
  const [question, setQuestion] = useState("");
  const [submitted, setSubmitted] = useState("");
  const questions = [t("questionOne"), t("questionTwo"), t("questionThree")];
  return <div className="page-stack assistant-page"><PageHeading eyebrow={locale === "ar" ? "ذكاء الأعمال" : "BUSINESS INTELLIGENCE"} title={t("assistantTitle")} description={t("assistantSubtitle")} /><AssistantDrafts /><div className="assistant-layout"><section className="panel assistant-chat"><div className="assistant-chat-head"><span className="assistant-orb"><Icon name="spark" size={20} /></span><div><strong>{t("assistantTitle")}</strong><small><span className="offline-dot" />{t("noLiveConnection")}</small></div><span className="preview-chip">{t("demoData")}</span></div><div className="assistant-conversation"><div className="assistant-welcome"><span className="assistant-welcome-icon"><Icon name="spark" size={21} /></span><h2>{locale === "ar" ? "مرحبًا، كيف أساعدك؟" : "Hello, how can I help?"}</h2><p>{locale === "ar" ? "يمكن للمساعد مستقبلًا تلخيص مؤشرات المكتب وشرح الحالات." : "In a future release, the assistant can summarize office metrics and explain statuses."}</p></div>{submitted && <div className="chat-turn"><div className="user-message">{submitted}</div><div className="assistant-disconnected"><Icon name="info" size={16} /><span>{t("assistantNotice")}</span></div></div>}</div><form className="assistant-composer" onSubmit={(event) => { event.preventDefault(); if (question.trim()) { setSubmitted(question.trim()); setQuestion(""); } }}><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder={t("messagePlaceholder")} aria-label={t("messagePlaceholder")} /><button className="send-button" type="submit" disabled={!question.trim()} aria-label={t("send")}><Icon name="send" size={17} /></button></form><div className="assistant-legal"><Icon name="shield" size={14} />{locale === "ar" ? "لن ينفذ المساعد إجراءات مالية أو خارجية دون مراجعة وصلاحية." : "Financial or external actions require authorization and review."}</div></section><aside className="assistant-side"><div className="panel suggested-panel"><div className="section-overline">{t("suggestedQuestions")}</div><div className="suggested-list">{questions.map((item, index) => <button key={item} onClick={() => setQuestion(item)}><span className="suggested-number">0{index + 1}</span><span>{item}</span><Icon name="arrow" size={14} /></button>)}</div></div><div className="panel ai-capabilities"><div className="ai-capabilities-icon"><Icon name="shield" size={17} /></div><h3>{locale === "ar" ? "مصمم للعمل بمسؤولية" : "Designed for responsible work"}</h3><ul><li>{locale === "ar" ? "قراءة ضمن نطاق صلاحيتك" : "Read within your permissions"}</li><li>{locale === "ar" ? "مسودات قابلة للمراجعة" : "Reviewable drafts"}</li><li>{locale === "ar" ? "موافقة قبل الإجراء" : "Approval before action"}</li></ul></div></aside></div></div>;
}
