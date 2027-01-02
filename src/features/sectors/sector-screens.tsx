"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button, DemoNotice, EmptyState, PageHeading, StatusPill } from "@/components/ui";
import { Icon, type IconName } from "@/components/icon";
import { useLocale } from "@/i18n/locale-context";
import { formatMoney, formatNumber } from "@/i18n/format";
import {
  ONBOARDING_EVENT, ONBOARDING_STORAGE_KEY, countries, parseProfile, sectors,
  type OnboardingProfile
} from "@/features/onboarding/onboarding-logic";
import {
  cartTotals, claimSummary, expiryState, feeBalance, isSectorRouteRelevant, nextStatus,
  projectClaim, relevantSectorRoutes, sectorRoutes, stockState, type SectorRouteId
} from "./sector-logic";

const isAr = (locale: string) => locale === "ar";
const pick = (locale: string, ar: string, en: string) => isAr(locale) ? ar : en;

function useProfile(): OnboardingProfile | null {
  const [profile, setProfile] = useState<OnboardingProfile | null>(null);
  useEffect(() => {
    const load = () => setProfile(parseProfile(window.localStorage.getItem(ONBOARDING_STORAGE_KEY)));
    load();
    window.addEventListener(ONBOARDING_EVENT, load);
    return () => window.removeEventListener(ONBOARDING_EVENT, load);
  }, []);
  return profile;
}

function useStoredState<T>(key: string, initial: T): [T, (next: T) => void] {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = window.localStorage.getItem(key);
        if (raw) setValue(JSON.parse(raw) as T);
      } catch { /* synthetic preview only */ }
    });
  }, [key]);
  const update = (next: T) => {
    setValue(next);
    try { window.localStorage.setItem(key, JSON.stringify(next)); } catch { /* synthetic preview only */ }
  };
  return [value, update];
}

function useCurrency(profile: OnboardingProfile | null): string {
  const country = countries.find((item) => item.id === profile?.country);
  return country && country.currency !== "—" ? country.currency : "SAR";
}

function SectorNotice({ route }: { route: SectorRouteId }) {
  const { locale } = useLocale();
  const profile = useProfile();
  const relevant = isSectorRouteRelevant(profile?.sector, route);
  return <DemoNotice>
    {pick(locale,
      "بيانات اصطناعية محلية للتجربة فقط: لا بيع أو مخزون أو موعد أو مطالبة أو دفعة حقيقية، ولا اتصال بجهة حكومية أو تأمين أو دفع.",
      "Synthetic local data for preview only: no real sale, stock, appointment, claim, or payment, and no government, insurer, or payment connection.")}
    {profile ? ` ${relevant
      ? pick(locale, "هذه الوحدة مفعّلة ضمن قطاع إعدادك.", "This module is active for your onboarding sector.")
      : pick(locale, "هذه معاينة استكشافية خارج قطاع إعدادك الحالي.", "This is an exploratory preview outside your current onboarding sector.")}` : ""}
  </DemoNotice>;
}

const moduleMeta: Record<SectorRouteId, { icon: IconName; title: [string, string]; body: [string, string]; features: [string, string][] }> = {
  pos: { icon: "receipt", title: ["الكاشير POS", "POS cashier"], body: ["بيع سريع بالبحث أو الباركود، سلة وخصم ودفع تجريبي.", "Fast sales by search or barcode, cart, discount, and preview payment."], features: [["باركود", "Barcode"], ["سلة", "Cart"], ["دفع", "Payment"]] },
  restaurant: { icon: "grid", title: ["المطعم والطاولات", "Restaurant & tables"], body: ["حالة الطاولات والطلبات من الاستلام حتى الجاهزية.", "Table status and orders from received to ready."], features: [["طاولات", "Tables"], ["طلبات", "Orders"], ["مطبخ", "Kitchen"]] },
  grocery: { icon: "building", title: ["البقالة والمخزون", "Grocery & inventory"], body: ["أصناف وباركود وكميات وتنبيهات نفاد وإعادة طلب.", "Items, barcodes, quantities, stock-out and reorder alerts."], features: [["باركود", "Barcode"], ["فروع", "Branches"], ["تنبيهات", "Alerts"]] },
  health: { icon: "calendar", title: ["الصحة والمواعيد", "Health & appointments"], body: ["مواعيد وأقسام ومطالبات تأمين إدارية بلا سجل سريري.", "Appointments, departments, and administrative insurance claims — no clinical record."], features: [["مواعيد", "Appointments"], ["أقسام", "Departments"], ["تأمين", "Insurance"]] },
  pharmacy: { icon: "shield", title: ["الصيدلية والصلاحية", "Pharmacy & expiry"], body: ["تشغيلات وتواريخ صلاحية وصرف FEFO وتنبيهات مبكرة.", "Batches, expiry dates, FEFO dispensing, and early alerts."], features: [["تشغيلات", "Batches"], ["صلاحية", "Expiry"], ["FEFO", "FEFO"]] },
  contracting: { icon: "building", title: ["المقاولات والمشاريع", "Contracting & projects"], body: ["تقدم المشاريع والمستخلصات والاستقطاع كمسودات مراجعة.", "Project progress, progress claims, and retention as review drafts."], features: [["مشاريع", "Projects"], ["مستخلصات", "Claims"], ["استقطاع", "Retention"]] },
  education: { icon: "users", title: ["التعليم والرسوم", "Education & fees"], body: ["طلاب وأقساط وتحصيل ومتأخرات في صورة واضحة.", "Students, installments, collection, and overdue balances at a glance."], features: [["طلاب", "Students"], ["أقساط", "Installments"], ["تحصيل", "Collection"]] }
};

export function SectorsHubScreen() {
  const { locale } = useLocale();
  const profile = useProfile();
  const relevant = relevantSectorRoutes(profile?.sector);
  const ordered = [...relevant, ...(Object.keys(moduleMeta) as SectorRouteId[]).filter((id) => !relevant.includes(id))];
  const sector = sectors.find((item) => item.id === profile?.sector);
  const country = countries.find((item) => item.id === profile?.country);
  return <div className="page-stack">
    <PageHeading eyebrow={pick(locale, "حزم قطاعات سندي", "SANDI SECTOR PACKS")} title={pick(locale, "وحدات القطاعات", "Sector modules")}
      description={pick(locale, "قلب واحد للمحاسبة والأعمال، ومساحات تشغيل مصممة لنشاطك. اختر وحدة وجرّبها ببيانات اصطناعية.", "One business/accounting core with operating workspaces designed for your activity. Pick a module and try it with synthetic data.")}
      actions={<Button href="/onboarding/" icon="spark">{pick(locale, "إعداد النشاط", "Activity setup")}</Button>} />
    <DemoNotice>{profile
      ? pick(locale, `مساحتك الحالية: ${country?.ar ?? ""} · ${sector?.ar ?? ""}. الوحدات الموصى بها تظهر أولاً.`, `Your current workspace: ${country?.en ?? ""} · ${sector?.en ?? ""}. Recommended modules appear first.`)
      : pick(locale, "لم تحفظ إعداد نشاط بعد. جرّب أي وحدة، أو ابدأ من معالج الإعداد ليقترح سندي وحدات قطاعك.", "No activity setup saved yet. Try any module, or start onboarding so SANDI recommends your sector modules.")}</DemoNotice>
    <div className="eco-grid eco-grid-3">
      {ordered.map((id) => {
        const meta = moduleMeta[id];
        const active = relevant.includes(id);
        return <article className={`panel eco-card sector-card ${active ? "eco-card-active" : ""}`} key={id}>
          <div className="sector-card-head"><span className="eco-card-icon"><Icon name={meta.icon} size={20} /></span>
            <StatusPill label={active ? pick(locale, "موصى بها لقطاعك", "Recommended for you") : pick(locale, "معاينة", "Preview")} tone={active ? "success" : "neutral"} /></div>
          <h2>{meta.title[isAr(locale) ? 0 : 1]}</h2><p>{meta.body[isAr(locale) ? 0 : 1]}</p>
          <div className="eco-chips">{meta.features.map((feature) => <span key={feature[1]}>{feature[isAr(locale) ? 0 : 1]}</span>)}</div>
          <div className="eco-card-foot"><span className="eco-muted">{pick(locale, "بيانات تجريبية محلية", "Synthetic local data")}</span>
            <Button href={sectorRoutes[id]} kind={active ? "primary" : "secondary"} icon="arrow">{pick(locale, "فتح الوحدة", "Open module")}</Button></div>
        </article>;
      })}
    </div>
  </div>;
}

interface Product { id: string; name: [string, string]; barcode: string; priceMinor: number; stock: number; }
const posProducts: Product[] = [
  { id: "coffee", name: ["قهوة مختصة", "Specialty coffee"], barcode: "6281001001", priceMinor: 1800, stock: 42 },
  { id: "dates", name: ["تمر سكري 1كجم", "Sukkari dates 1kg"], barcode: "6281001002", priceMinor: 4500, stock: 18 },
  { id: "milk", name: ["حليب طازج", "Fresh milk"], barcode: "6281001003", priceMinor: 750, stock: 64 },
  { id: "bread", name: ["خبز بر", "Brown bread"], barcode: "6281001004", priceMinor: 500, stock: 9 },
  { id: "honey", name: ["عسل طبيعي", "Natural honey"], barcode: "6281001005", priceMinor: 8900, stock: 7 },
  { id: "rice", name: ["أرز بسمتي 5كجم", "Basmati rice 5kg"], barcode: "6281001006", priceMinor: 6200, stock: 23 }
];

export function PosScreen() {
  const { locale } = useLocale();
  const profile = useProfile();
  const currency = useCurrency(profile);
  const [query, setQuery] = useState("");
  const [cart, setCart] = useStoredState<Record<string, number>>("sandi-sector-pos-cart", { coffee: 1 });
  const [discount, setDiscount] = useState(0);
  const [payment, setPayment] = useState<"cash" | "card">("card");
  const [sales, setSales] = useStoredState<{ count: number; totalMinor: number }>("sandi-sector-pos-sales", { count: 0, totalMinor: 0 });
  const [message, setMessage] = useState("");
  const visible = posProducts.filter((product) => `${product.name[0]} ${product.name[1]} ${product.barcode}`.toLowerCase().includes(query.trim().toLowerCase()));
  const lines = posProducts.filter((product) => (cart[product.id] ?? 0) > 0).map((product) => ({ id: product.id, quantity: cart[product.id], unitPriceMinor: product.priceMinor }));
  const totals = cartTotals(lines, discount);
  const add = (product: Product) => { setCart({ ...cart, [product.id]: Math.min(product.stock, (cart[product.id] ?? 0) + 1) }); setMessage(""); };
  const setQty = (id: string, quantity: number) => { const next = { ...cart }; if (quantity <= 0) delete next[id]; else next[id] = quantity; setCart(next); };
  const scan = () => {
    const found = posProducts.find((product) => product.barcode === query.trim());
    if (found) { add(found); setQuery(""); setMessage(pick(locale, `أضيف ${found.name[0]} بالباركود.`, `${found.name[1]} added by barcode.`)); }
    else setMessage(pick(locale, "لم يوجد باركود مطابق في البيانات التجريبية.", "No matching barcode in the synthetic data."));
  };
  const checkout = () => {
    if (!lines.length) return;
    setSales({ count: sales.count + 1, totalMinor: sales.totalMinor + totals.totalMinor });
    setCart({});
    setMessage(pick(locale, "سُجلت عملية بيع تجريبية محلياً. لا دفع أو فاتورة حكومية.", "Preview sale saved locally. No payment or government invoice."));
  };
  return <div className="page-stack">
    <PageHeading eyebrow="POS" title={pick(locale, "الكاشير", "POS cashier")} description={pick(locale, "بيع يومي سريع للتاجر والمطعم والبقالة والصيدلية، مع باركود وسلة وخصم.", "Fast daily sales for retail, restaurant, grocery, and pharmacy, with barcode, cart, and discount.")} />
    <SectorNotice route="pos" />
    <div className="sector-layout">
      <section className="panel eco-panel" aria-labelledby="pos-products">
        <div className="sector-toolbar">
          <label className="wave-search"><Icon name="search" size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") scan(); }} placeholder={pick(locale, "ابحث أو اكتب الباركود ثم Enter", "Search or type barcode, then Enter")} aria-label={pick(locale, "بحث المنتجات أو الباركود", "Search products or barcode")} /></label>
          <Button kind="secondary" icon="receipt" onClick={scan}>{pick(locale, "مسح", "Scan")}</Button>
        </div>
        <h2 id="pos-products">{pick(locale, "المنتجات", "Products")}</h2>
        {visible.length === 0 ? <EmptyState title={pick(locale, "لا منتجات مطابقة", "No matching products")} description={pick(locale, "جرّب اسماً أو باركوداً آخر.", "Try another name or barcode.")} /> :
          <div className="sector-product-grid">{visible.map((product) => <button type="button" className="sector-product" key={product.id} onClick={() => add(product)} aria-label={`${pick(locale, "إضافة", "Add")} ${product.name[isAr(locale) ? 0 : 1]}`}>
            <strong>{product.name[isAr(locale) ? 0 : 1]}</strong><small dir="ltr">{product.barcode}</small>
            <span>{formatMoney(product.priceMinor / 100, locale, currency)}</span><small>{pick(locale, "المخزون", "Stock")}: {formatNumber(product.stock, locale)}</small>
          </button>)}</div>}
        {message && <p className="eco-warning" role="status">{message}</p>}
      </section>
      <aside className="panel eco-panel sector-summary" aria-labelledby="pos-cart">
        <h2 id="pos-cart">{pick(locale, "السلة الحالية", "Current cart")}</h2>
        {lines.length === 0 ? <EmptyState title={pick(locale, "السلة فارغة", "Cart is empty")} description={pick(locale, "اختر منتجاً أو امسح باركوداً للبدء.", "Choose a product or scan a barcode to start.")} /> :
          lines.map((line) => { const product = posProducts.find((item) => item.id === line.id)!; return <div className="sector-line" key={line.id}>
            <span><strong>{product.name[isAr(locale) ? 0 : 1]}</strong><small>{formatMoney(product.priceMinor / 100, locale, currency)}</small></span>
            <span className="sector-qty"><button type="button" onClick={() => setQty(line.id, line.quantity - 1)} aria-label={pick(locale, "تقليل الكمية", "Decrease quantity")}>−</button><b>{formatNumber(line.quantity, locale)}</b><button type="button" onClick={() => add(product)} aria-label={pick(locale, "زيادة الكمية", "Increase quantity")}>+</button></span>
          </div>; })}
        <label className="eco-field"><span>{pick(locale, "خصم تجريبي", "Preview discount")}</span>
          <select value={discount} onChange={(e) => setDiscount(Number(e.target.value))}><option value={0}>0%</option><option value={5}>5%</option><option value={10}>10%</option><option value={15}>15%</option></select></label>
        <div className="sector-totals">
          <span>{pick(locale, "العناصر", "Items")}<b>{formatNumber(totals.items, locale)}</b></span>
          <span>{pick(locale, "قبل الخصم", "Subtotal")}<b>{formatMoney(totals.subtotalMinor / 100, locale, currency)}</b></span>
          <span>{pick(locale, "الخصم", "Discount")}<b>−{formatMoney(totals.discountMinor / 100, locale, currency)}</b></span>
          <span className="sector-grand">{pick(locale, "الإجمالي", "Total")}<b>{formatMoney(totals.totalMinor / 100, locale, currency)}</b></span>
        </div>
        <div className="sector-segment" role="group" aria-label={pick(locale, "طريقة الدفع التجريبية", "Preview payment method")}>
          {(["cash", "card"] as const).map((method) => <button type="button" key={method} aria-pressed={payment === method} className={payment === method ? "sector-segment-active" : ""} onClick={() => setPayment(method)}>{method === "cash" ? pick(locale, "نقداً", "Cash") : pick(locale, "بطاقة", "Card")}</button>)}
        </div>
        <Button icon="check" onClick={checkout}>{pick(locale, "إتمام بيع تجريبي", "Complete preview sale")}</Button>
        <p className="eco-muted">{pick(locale, `عمليات محفوظة محلياً: ${sales.count} · ${formatMoney(sales.totalMinor / 100, locale, currency)}`, `Locally saved sales: ${sales.count} · ${formatMoney(sales.totalMinor / 100, locale, currency)}`)}</p>
      </aside>
    </div>
  </div>;
}

type TableStatus = "free" | "seated" | "ordered" | "bill";
type OrderStatus = "new" | "preparing" | "ready" | "served";
interface RestaurantOrder { id: string; table: number; item: [string, string]; quantity: number; totalMinor: number; status: OrderStatus; }

export function RestaurantScreen() {
  const { locale } = useLocale();
  const currency = useCurrency(useProfile());
  const [tables, setTables] = useStoredState<Record<number, TableStatus>>("sandi-sector-restaurant-tables", { 1: "ordered", 2: "seated", 3: "free", 4: "bill", 5: "free", 6: "ordered", 7: "free", 8: "seated" });
  const [orders, setOrders] = useStoredState<RestaurantOrder[]>("sandi-sector-restaurant-orders", [
    { id: "o1", table: 1, item: ["مشويات مشكلة", "Mixed grill"], quantity: 2, totalMinor: 17000, status: "preparing" },
    { id: "o2", table: 6, item: ["باستا ألفريدو", "Alfredo pasta"], quantity: 1, totalMinor: 5400, status: "new" },
    { id: "o3", table: 4, item: ["سلطة وعصير", "Salad and juice"], quantity: 3, totalMinor: 6900, status: "ready" }
  ]);
  const [selectedTable, setSelectedTable] = useState(3);
  const menu: { name: [string, string]; priceMinor: number }[] = [
    { name: ["مشويات مشكلة", "Mixed grill"], priceMinor: 8500 }, { name: ["باستا ألفريدو", "Alfredo pasta"], priceMinor: 5400 },
    { name: ["برجر سندي", "SANDI burger"], priceMinor: 4200 }, { name: ["سلطة وعصير", "Salad and juice"], priceMinor: 2300 }
  ];
  const statusLabel = (status: TableStatus | OrderStatus) => ({
    free: pick(locale, "متاحة", "Free"), seated: pick(locale, "جالسون", "Seated"), ordered: pick(locale, "طلبوا", "Ordered"), bill: pick(locale, "الحساب", "Bill"),
    new: pick(locale, "جديد", "New"), preparing: pick(locale, "قيد التحضير", "Preparing"), ready: pick(locale, "جاهز", "Ready"), served: pick(locale, "قُدّم", "Served")
  }[status]);
  const addOrder = (item: { name: [string, string]; priceMinor: number }) => {
    setOrders([{ id: `o-${orders.length + 1}-${selectedTable}`, table: selectedTable, item: item.name, quantity: 1, totalMinor: item.priceMinor, status: "new" }, ...orders]);
    setTables({ ...tables, [selectedTable]: "ordered" });
  };
  const advance = (order: RestaurantOrder) => setOrders(orders.map((item) => item.id === order.id ? { ...item, status: nextStatus(order.status, ["new", "preparing", "ready", "served"] as const) } : item));
  return <div className="page-stack">
    <PageHeading eyebrow={pick(locale, "حزمة المطاعم", "RESTAURANT PACK")} title={pick(locale, "الطاولات والطلبات", "Tables & orders")} description={pick(locale, "صالة ومطبخ وحساب في شاشة واحدة، بلا تشغيل فعلي.", "Dining room, kitchen, and bill in one screen — preview only.")} />
    <SectorNotice route="restaurant" />
    <div className="sector-layout">
      <section className="panel eco-panel"><h2>{pick(locale, "خريطة الطاولات", "Table map")}</h2>
        <div className="sector-table-grid">{[1, 2, 3, 4, 5, 6, 7, 8].map((table) => <button type="button" key={table} aria-pressed={selectedTable === table} className={`sector-table sector-table-${tables[table]} ${selectedTable === table ? "sector-selected" : ""}`} onClick={() => setSelectedTable(table)}>
          <strong>{pick(locale, "طاولة", "Table")} {formatNumber(table, locale)}</strong><span>{statusLabel(tables[table] ?? "free")}</span></button>)}</div>
        <h3>{pick(locale, `إضافة طلب لطاولة ${selectedTable}`, `Add order to table ${selectedTable}`)}</h3>
        <div className="sector-menu">{menu.map((item) => <button type="button" key={item.name[1]} onClick={() => addOrder(item)}><span>{item.name[isAr(locale) ? 0 : 1]}</span><b>{formatMoney(item.priceMinor / 100, locale, currency)}</b></button>)}</div>
      </section>
      <section className="panel eco-panel"><h2>{pick(locale, "قائمة المطبخ", "Kitchen queue")}</h2>
        {orders.map((order) => <div className="sector-line" key={order.id}>
          <span><strong>{order.item[isAr(locale) ? 0 : 1]} × {formatNumber(order.quantity, locale)}</strong><small>{pick(locale, "طاولة", "Table")} {formatNumber(order.table, locale)} · {formatMoney(order.totalMinor / 100, locale, currency)}</small></span>
          <span className="sector-line-actions"><StatusPill label={statusLabel(order.status)} tone={order.status === "ready" ? "success" : order.status === "served" ? "neutral" : "warning"} />
          {order.status !== "served" && <button type="button" className="wave-small-button" onClick={() => advance(order)}>{pick(locale, "تقديم الحالة", "Advance")}</button>}</span>
        </div>)}
      </section>
    </div>
  </div>;
}

interface GroceryItem { id: string; name: [string, string]; barcode: string; quantity: number; reorder: number; branch: [string, string]; }
const grocerySeed: GroceryItem[] = [
  { id: "g1", name: ["أرز بسمتي 5كجم", "Basmati rice 5kg"], barcode: "6282001001", quantity: 23, reorder: 10, branch: ["الرئيسي", "Main"] },
  { id: "g2", name: ["زيت دوار الشمس", "Sunflower oil"], barcode: "6282001002", quantity: 4, reorder: 12, branch: ["الرئيسي", "Main"] },
  { id: "g3", name: ["سكر 2كجم", "Sugar 2kg"], barcode: "6282001003", quantity: 0, reorder: 8, branch: ["الشمال", "North"] },
  { id: "g4", name: ["قهوة عربية", "Arabic coffee"], barcode: "6282001004", quantity: 31, reorder: 10, branch: ["الشمال", "North"] },
  { id: "g5", name: ["معكرونة", "Pasta"], barcode: "6282001005", quantity: 8, reorder: 8, branch: ["الرئيسي", "Main"] }
];

export function GroceryScreen() {
  const { locale } = useLocale();
  const [items, setItems] = useStoredState<GroceryItem[]>("sandi-sector-grocery", grocerySeed);
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [barcode, setBarcode] = useState("");
  const visible = items.filter((item) => `${item.name[0]} ${item.name[1]} ${item.barcode}`.toLowerCase().includes(query.trim().toLowerCase()));
  const adjust = (id: string, delta: number) => setItems(items.map((item) => item.id === id ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item));
  const addItem = () => {
    if (!name.trim() || !barcode.trim()) return;
    setItems([{ id: `g-${barcode.trim()}`, name: [name.trim(), name.trim()], barcode: barcode.trim(), quantity: 0, reorder: 5, branch: ["الرئيسي", "Main"] }, ...items]);
    setName(""); setBarcode("");
  };
  const alerts = items.filter((item) => stockState(item.quantity, item.reorder) !== "healthy").length;
  return <div className="page-stack">
    <PageHeading eyebrow={pick(locale, "حزمة البقالة", "GROCERY PACK")} title={pick(locale, "المخزون والباركود", "Inventory & barcodes")} description={pick(locale, "كميات الفروع وحدود إعادة الطلب وتنبيهات النفاد.", "Branch quantities, reorder points, and stock-out alerts.")} />
    <SectorNotice route="grocery" />
    <div className="sector-kpis">
      <div><small>{pick(locale, "الأصناف", "Items")}</small><strong>{formatNumber(items.length, locale)}</strong></div>
      <div><small>{pick(locale, "تحتاج إعادة طلب", "Need reorder")}</small><strong>{formatNumber(alerts, locale)}</strong></div>
      <div><small>{pick(locale, "إجمالي الوحدات", "Total units")}</small><strong>{formatNumber(items.reduce((sum, item) => sum + item.quantity, 0), locale)}</strong></div>
    </div>
    <section className="panel eco-panel">
      <label className="wave-search"><Icon name="search" size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={pick(locale, "ابحث بالاسم أو الباركود", "Search by name or barcode")} aria-label={pick(locale, "بحث المخزون", "Search inventory")} /></label>
      {visible.length === 0 ? <EmptyState title={pick(locale, "لا أصناف مطابقة", "No matching items")} description={pick(locale, "غيّر البحث أو أضف صنفاً تجريبياً.", "Change the search or add a preview item.")} /> :
        visible.map((item) => { const state = stockState(item.quantity, item.reorder); return <div className="sector-line" key={item.id}>
          <span><strong>{item.name[isAr(locale) ? 0 : 1]}</strong><small dir="ltr">{item.barcode}</small><small>{pick(locale, "فرع", "Branch")} {item.branch[isAr(locale) ? 0 : 1]} · {pick(locale, "حد الطلب", "Reorder")} {formatNumber(item.reorder, locale)}</small></span>
          <span className="sector-line-actions"><StatusPill label={state === "out" ? pick(locale, "نافد", "Out") : state === "low" ? pick(locale, "منخفض", "Low") : pick(locale, "صحي", "Healthy")} tone={state === "out" ? "danger" : state === "low" ? "warning" : "success"} />
            <span className="sector-qty"><button type="button" onClick={() => adjust(item.id, -1)} aria-label={pick(locale, "إنقاص المخزون", "Decrease stock")}>−</button><b>{formatNumber(item.quantity, locale)}</b><button type="button" onClick={() => adjust(item.id, 1)} aria-label={pick(locale, "زيادة المخزون", "Increase stock")}>+</button></span></span>
        </div>; })}
      <div className="sector-form-grid">
        <label className="eco-field"><span>{pick(locale, "صنف تجريبي جديد", "New preview item")}</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="eco-field"><span>{pick(locale, "الباركود", "Barcode")}</span><input value={barcode} onChange={(e) => setBarcode(e.target.value)} inputMode="numeric" /></label>
        <Button kind="secondary" icon="plus" onClick={addItem}>{pick(locale, "إضافة", "Add")}</Button>
      </div>
    </section>
  </div>;
}

type AppointmentStatus = "booked" | "checked-in" | "in-consultation" | "done";
interface Appointment { id: string; patient: [string, string]; department: [string, string]; time: string; status: AppointmentStatus; }
interface Claim { id: string; reference: string; payer: [string, string]; amountMinor: number; status: "pending" | "approved" | "rejected"; }

export function HealthScreen() {
  const { locale } = useLocale();
  const profile = useProfile();
  const currency = useCurrency(profile);
  const [appointments, setAppointments] = useStoredState<Appointment[]>("sandi-sector-health-appointments", [
    { id: "a1", patient: ["مريض تجريبي ١", "Preview patient 1"], department: ["الباطنية", "Internal medicine"], time: "09:00", status: "checked-in" },
    { id: "a2", patient: ["مريض تجريبي ٢", "Preview patient 2"], department: ["الأسنان", "Dental"], time: "09:30", status: "booked" },
    { id: "a3", patient: ["مريض تجريبي ٣", "Preview patient 3"], department: ["الأشعة", "Radiology"], time: "10:00", status: "in-consultation" },
    { id: "a4", patient: ["مريض تجريبي ٤", "Preview patient 4"], department: ["العيون", "Ophthalmology"], time: "10:30", status: "booked" }
  ]);
  const [claims, setClaims] = useStoredState<Claim[]>("sandi-sector-health-claims", [
    { id: "c1", reference: "CLM-DEMO-101", payer: ["تأمين تجريبي أ", "Preview insurer A"], amountMinor: 125000, status: "pending" },
    { id: "c2", reference: "CLM-DEMO-102", payer: ["تأمين تجريبي ب", "Preview insurer B"], amountMinor: 86000, status: "approved" },
    { id: "c3", reference: "CLM-DEMO-103", payer: ["تأمين تجريبي أ", "Preview insurer A"], amountMinor: 34000, status: "rejected" }
  ]);
  const summary = claimSummary(claims);
  const appointmentLabel = (status: AppointmentStatus) => ({ booked: pick(locale, "محجوز", "Booked"), "checked-in": pick(locale, "وصل", "Checked in"), "in-consultation": pick(locale, "في الكشف", "In consultation"), done: pick(locale, "انتهى", "Done") }[status]);
  const departments: { name: [string, string]; load: number }[] = [
    { name: ["الباطنية", "Internal medicine"], load: 78 }, { name: ["الأسنان", "Dental"], load: 54 },
    { name: ["الأشعة", "Radiology"], load: 86 }, { name: ["العيون", "Ophthalmology"], load: 42 }
  ];
  return <div className="page-stack">
    <PageHeading eyebrow={pick(locale, "حزمة الصحة", "HEALTH PACK")} title={profile?.sector === "clinic" ? pick(locale, "العيادة والمواعيد", "Clinic & appointments") : pick(locale, "المستشفى والمواعيد", "Hospital & appointments")}
      description={pick(locale, "استقبال ومواعيد وأقسام ومطالبات إدارية. لا سجل طبي سريري في هذه المرحلة.", "Reception, appointments, departments, and administrative claims. No clinical record at this stage.")} />
    <SectorNotice route="health" />
    <div className="sector-kpis">
      <div><small>{pick(locale, "مواعيد اليوم", "Today appointments")}</small><strong>{formatNumber(appointments.length, locale)}</strong></div>
      <div><small>{pick(locale, "مطالبات معلقة", "Pending claims")}</small><strong>{formatNumber(summary.pending, locale)}</strong></div>
      <div><small>{pick(locale, "مطالبات معتمدة", "Approved claims")}</small><strong>{formatMoney(summary.approvedMinor / 100, locale, currency)}</strong></div>
    </div>
    <div className="sector-layout">
      <section className="panel eco-panel"><h2>{pick(locale, "مواعيد اليوم", "Today appointments")}</h2>
        {appointments.map((appointment) => <div className="sector-line" key={appointment.id}>
          <span><strong>{appointment.patient[isAr(locale) ? 0 : 1]}</strong><small>{appointment.department[isAr(locale) ? 0 : 1]} · <span dir="ltr">{appointment.time}</span></small></span>
          <span className="sector-line-actions"><StatusPill label={appointmentLabel(appointment.status)} tone={appointment.status === "done" ? "success" : "info"} />
          {appointment.status !== "done" && <button type="button" className="wave-small-button" onClick={() => setAppointments(appointments.map((item) => item.id === appointment.id ? { ...item, status: nextStatus(appointment.status, ["booked", "checked-in", "in-consultation", "done"] as const) } : item))}>{pick(locale, "تقديم", "Advance")}</button>}</span>
        </div>)}
        <h3>{pick(locale, "حمل الأقسام", "Department load")}</h3>
        {departments.map((department) => <div className="sector-progress-row" key={department.name[1]}>
          <span>{department.name[isAr(locale) ? 0 : 1]}</span><div className="wave-progress" role="progressbar" aria-label={department.name[isAr(locale) ? 0 : 1]} aria-valuemin={0} aria-valuemax={100} aria-valuenow={department.load}><span style={{ width: `${department.load}%` }} /></div><b>{formatNumber(department.load, locale)}%</b>
        </div>)}
      </section>
      <section className="panel eco-panel"><h2>{pick(locale, "مطالبات التأمين", "Insurance claims")}</h2>
        {claims.map((claim) => <div className="sector-line" key={claim.id}>
          <span><strong dir="ltr">{claim.reference}</strong><small>{claim.payer[isAr(locale) ? 0 : 1]} · {formatMoney(claim.amountMinor / 100, locale, currency)}</small></span>
          <span className="sector-line-actions"><StatusPill label={claim.status === "pending" ? pick(locale, "معلقة", "Pending") : claim.status === "approved" ? pick(locale, "معتمدة", "Approved") : pick(locale, "مرفوضة", "Rejected")} tone={claim.status === "approved" ? "success" : claim.status === "rejected" ? "danger" : "warning"} />
          {claim.status === "pending" && <><button type="button" className="wave-small-button" onClick={() => setClaims(claims.map((item) => item.id === claim.id ? { ...item, status: "approved" } : item))}>{pick(locale, "اعتماد تجريبي", "Preview approve")}</button>
          <button type="button" className="wave-small-button wave-small-muted" onClick={() => setClaims(claims.map((item) => item.id === claim.id ? { ...item, status: "rejected" } : item))}>{pick(locale, "رفض", "Reject")}</button></>}</span>
        </div>)}
        <p className="eco-warning">{pick(locale, "لا إرسال لشركة تأمين ولا بيانات مرضى حقيقية هنا.", "No insurer submission and no real patient data here.")}</p>
      </section>
    </div>
  </div>;
}

interface MedicineBatch { id: string; medicine: [string, string]; batch: string; quantity: number; daysToExpiry: number; }
const pharmacySeed: MedicineBatch[] = [
  { id: "m1", medicine: ["مسكن تجريبي", "Preview analgesic"], batch: "B-2401", quantity: 18, daysToExpiry: 12 },
  { id: "m2", medicine: ["مضاد تجريبي", "Preview antibiotic"], batch: "B-2402", quantity: 9, daysToExpiry: -3 },
  { id: "m3", medicine: ["فيتامين تجريبي", "Preview vitamin"], batch: "B-2403", quantity: 44, daysToExpiry: 64 },
  { id: "m4", medicine: ["شراب تجريبي", "Preview syrup"], batch: "B-2404", quantity: 27, daysToExpiry: 180 },
  { id: "m5", medicine: ["مسكن تجريبي", "Preview analgesic"], batch: "B-2405", quantity: 35, daysToExpiry: 95 }
];

export function PharmacyScreen() {
  const { locale } = useLocale();
  const [batches, setBatches] = useStoredState<MedicineBatch[]>("sandi-sector-pharmacy", pharmacySeed);
  const [query, setQuery] = useState("");
  const visible = useMemo(() => [...batches].sort((a, b) => a.daysToExpiry - b.daysToExpiry)
    .filter((batch) => `${batch.medicine[0]} ${batch.medicine[1]} ${batch.batch}`.toLowerCase().includes(query.trim().toLowerCase())), [batches, query]);
  const expiryLabel = (days: number) => {
    const state = expiryState(days);
    return state === "expired" ? pick(locale, "منتهية — عزل", "Expired — quarantine") : state === "urgent" ? pick(locale, "عاجلة", "Urgent") : state === "watch" ? pick(locale, "مراقبة", "Watch") : pick(locale, "سليمة", "Healthy");
  };
  const dispense = (batch: MedicineBatch) => {
    if (batch.daysToExpiry < 0 || batch.quantity <= 0) return;
    setBatches(batches.map((item) => item.id === batch.id ? { ...item, quantity: item.quantity - 1 } : item));
  };
  return <div className="page-stack">
    <PageHeading eyebrow={pick(locale, "حزمة الصيدلية", "PHARMACY PACK")} title={pick(locale, "التشغيلات والصلاحية", "Batches & expiry")} description={pick(locale, "صرف الأقرب انتهاءً أولاً FEFO، وعزل المنتهي، وتنبيه قبل الخسارة.", "First-expiry-first-out dispensing, expired quarantine, and alerts before loss.")} />
    <SectorNotice route="pharmacy" />
    <div className="sector-kpis">
      <div><small>{pick(locale, "تشغيلات منتهية", "Expired batches")}</small><strong>{formatNumber(batches.filter((batch) => batch.daysToExpiry < 0).length, locale)}</strong></div>
      <div><small>{pick(locale, "تنتهي خلال 30 يوماً", "Expire within 30 days")}</small><strong>{formatNumber(batches.filter((batch) => batch.daysToExpiry >= 0 && batch.daysToExpiry <= 30).length, locale)}</strong></div>
      <div><small>{pick(locale, "وحدات متاحة", "Available units")}</small><strong>{formatNumber(batches.filter((batch) => batch.daysToExpiry >= 0).reduce((sum, batch) => sum + batch.quantity, 0), locale)}</strong></div>
    </div>
    <section className="panel eco-panel">
      <label className="wave-search"><Icon name="search" size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={pick(locale, "ابحث عن دواء أو تشغيلة", "Search medicine or batch")} aria-label={pick(locale, "بحث الصيدلية", "Search pharmacy")} /></label>
      {visible.length === 0 ? <EmptyState title={pick(locale, "لا تشغيلات مطابقة", "No matching batches")} description={pick(locale, "غيّر كلمة البحث.", "Change the search term.")} /> :
        visible.map((batch) => { const state = expiryState(batch.daysToExpiry); return <div className="sector-line" key={batch.id}>
          <span><strong>{batch.medicine[isAr(locale) ? 0 : 1]}</strong><small dir="ltr">{batch.batch}</small><small>{batch.daysToExpiry < 0 ? pick(locale, `انتهت قبل ${Math.abs(batch.daysToExpiry)} يوم`, `Expired ${Math.abs(batch.daysToExpiry)} days ago`) : pick(locale, `تنتهي بعد ${batch.daysToExpiry} يوم`, `Expires in ${batch.daysToExpiry} days`)}</small></span>
          <span className="sector-line-actions"><StatusPill label={expiryLabel(batch.daysToExpiry)} tone={state === "expired" ? "danger" : state === "urgent" ? "warning" : state === "watch" ? "info" : "success"} />
          <b>{formatNumber(batch.quantity, locale)}</b>
          <button type="button" className="wave-small-button" disabled={batch.daysToExpiry < 0 || batch.quantity <= 0} onClick={() => dispense(batch)}>{pick(locale, "صرف وحدة", "Dispense one")}</button></span>
        </div>; })}
    </section>
  </div>;
}

interface Project { id: string; name: [string, string]; client: [string, string]; contractMinor: number; progress: number; claimed: number; retention: number; }
const projectSeed: Project[] = [
  { id: "p1", name: ["برج تجريبي أ", "Preview tower A"], client: ["مطور تجريبي", "Preview developer"], contractMinor: 125_000_000, progress: 45, claimed: 30, retention: 10 },
  { id: "p2", name: ["مدرسة تجريبية", "Preview school"], client: ["جهة تجريبية", "Preview authority"], contractMinor: 48_000_000, progress: 72, claimed: 60, retention: 5 },
  { id: "p3", name: ["مستودع تجريبي", "Preview warehouse"], client: ["شركة تجريبية", "Preview company"], contractMinor: 26_500_000, progress: 18, claimed: 10, retention: 10 }
];

export function ContractingScreen() {
  const { locale } = useLocale();
  const currency = useCurrency(useProfile());
  const [projects, setProjects] = useStoredState<Project[]>("sandi-sector-contracting", projectSeed);
  const [selectedId, setSelectedId] = useState("p1");
  const [drafts, setDrafts] = useStoredState<string[]>("sandi-sector-contracting-drafts", []);
  const project = projects.find((item) => item.id === selectedId) ?? projects[0];
  const claim = projectClaim(project.contractMinor, project.progress, project.claimed, project.retention);
  const updateProgress = (progress: number) => setProjects(projects.map((item) => item.id === project.id ? { ...item, progress: Math.max(item.claimed, progress) } : item));
  return <div className="page-stack">
    <PageHeading eyebrow={pick(locale, "حزمة المقاولات", "CONTRACTING PACK")} title={pick(locale, "المشاريع والمستخلصات", "Projects & progress claims")} description={pick(locale, "نسبة إنجاز ومستخلص واستقطاع كمسودة مراجعة، بلا اعتماد هندسي أو مالي.", "Progress, claim, and retention as a review draft — no engineering or financial approval.")} />
    <SectorNotice route="contracting" />
    <div className="sector-layout">
      <section className="panel eco-panel"><h2>{pick(locale, "المشاريع", "Projects")}</h2>
        {projects.map((item) => <button type="button" key={item.id} aria-pressed={selectedId === item.id} className={`sector-project ${selectedId === item.id ? "sector-selected" : ""}`} onClick={() => setSelectedId(item.id)}>
          <span><strong>{item.name[isAr(locale) ? 0 : 1]}</strong><small>{item.client[isAr(locale) ? 0 : 1]}</small></span><b>{formatNumber(item.progress, locale)}%</b>
          <span className="wave-progress" role="progressbar" aria-label={item.name[isAr(locale) ? 0 : 1]} aria-valuemin={0} aria-valuemax={100} aria-valuenow={item.progress}><span style={{ width: `${item.progress}%` }} /></span>
        </button>)}
      </section>
      <section className="panel eco-panel"><h2>{project.name[isAr(locale) ? 0 : 1]}</h2>
        <label className="eco-field"><span>{pick(locale, "نسبة الإنجاز الحالية", "Current progress")}: {formatNumber(project.progress, locale)}%</span>
          <input type="range" min={project.claimed} max={100} value={project.progress} onChange={(e) => updateProgress(Number(e.target.value))} /></label>
        <div className="eco-draft">
          <div><small>{pick(locale, "قيمة العقد التجريبية", "Preview contract value")}</small><strong>{formatMoney(project.contractMinor / 100, locale, currency)}</strong></div>
          <div><small>{pick(locale, "سبق مستخلصه", "Previously claimed")}</small><strong>{formatNumber(project.claimed, locale)}%</strong></div>
          <div><small>{pick(locale, "إجمالي المستخلص", "Gross claim")}</small><strong>{formatMoney(claim.grossMinor / 100, locale, currency)}</strong></div>
          <div><small>{pick(locale, `استقطاع ${project.retention}%`, `Retention ${project.retention}%`)}</small><strong>{formatMoney(claim.retentionMinor / 100, locale, currency)}</strong></div>
          <div><small>{pick(locale, "الصافي كمسودة", "Net draft")}</small><strong>{formatMoney(claim.netMinor / 100, locale, currency)}</strong></div>
        </div>
        <div className="eco-actions"><Button icon="document" onClick={() => setDrafts([`${project.id}-${project.progress}-${drafts.length + 1}`, ...drafts])}>{pick(locale, "حفظ المستخلص كمسودة", "Save claim draft")}</Button>
          <StatusPill label={pick(locale, `${drafts.length} مسودة محلية`, `${drafts.length} local drafts`)} tone="info" /></div>
      </section>
    </div>
  </div>;
}

interface StudentFee { id: string; student: [string, string]; grade: [string, string]; totalMinor: number; paidMinor: number; overdue: boolean; }
const feeSeed: StudentFee[] = [
  { id: "s1", student: ["طالب تجريبي ١", "Preview student 1"], grade: ["الصف الخامس", "Grade 5"], totalMinor: 1_200_000, paidMinor: 1_200_000, overdue: false },
  { id: "s2", student: ["طالب تجريبي ٢", "Preview student 2"], grade: ["الصف السابع", "Grade 7"], totalMinor: 1_450_000, paidMinor: 725_000, overdue: true },
  { id: "s3", student: ["طالب تجريبي ٣", "Preview student 3"], grade: ["الصف الثالث", "Grade 3"], totalMinor: 980_000, paidMinor: 490_000, overdue: false },
  { id: "s4", student: ["طالب تجريبي ٤", "Preview student 4"], grade: ["الصف التاسع", "Grade 9"], totalMinor: 1_700_000, paidMinor: 425_000, overdue: true }
];

export function EducationScreen() {
  const { locale } = useLocale();
  const currency = useCurrency(useProfile());
  const [fees, setFees] = useStoredState<StudentFee[]>("sandi-sector-education", feeSeed);
  const [query, setQuery] = useState("");
  const summary = feeBalance(fees);
  const visible = fees.filter((fee) => `${fee.student[0]} ${fee.student[1]} ${fee.grade[0]} ${fee.grade[1]}`.toLowerCase().includes(query.trim().toLowerCase()));
  const collect = (fee: StudentFee) => {
    const installment = Math.ceil(fee.totalMinor / 4);
    setFees(fees.map((item) => item.id === fee.id ? { ...item, paidMinor: Math.min(item.totalMinor, item.paidMinor + installment), overdue: item.paidMinor + installment >= item.totalMinor ? false : item.overdue } : item));
  };
  return <div className="page-stack">
    <PageHeading eyebrow={pick(locale, "حزمة التعليم", "EDUCATION PACK")} title={pick(locale, "الطلاب والرسوم", "Students & fees")} description={pick(locale, "أقساط وتحصيل ومتأخرات ببيانات اصطناعية، بلا دفع فعلي.", "Installments, collection, and overdue balances with synthetic data — no real payment.")} />
    <SectorNotice route="education" />
    <div className="sector-kpis">
      <div><small>{pick(locale, "إجمالي الرسوم", "Total fees")}</small><strong>{formatMoney(summary.totalMinor / 100, locale, currency)}</strong></div>
      <div><small>{pick(locale, "المحصل", "Collected")}</small><strong>{formatMoney(summary.paidMinor / 100, locale, currency)}</strong></div>
      <div><small>{pick(locale, "المتبقي", "Due")}</small><strong>{formatMoney(summary.dueMinor / 100, locale, currency)}</strong></div>
      <div><small>{pick(locale, "متأخرون", "Overdue")}</small><strong>{formatNumber(summary.overdue, locale)}</strong></div>
    </div>
    <section className="panel eco-panel">
      <label className="wave-search"><Icon name="search" size={15} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={pick(locale, "ابحث عن طالب أو صف", "Search student or grade")} aria-label={pick(locale, "بحث الرسوم", "Search fees")} /></label>
      {visible.length === 0 ? <EmptyState title={pick(locale, "لا طلاب مطابقون", "No matching students")} description={pick(locale, "غيّر كلمة البحث.", "Change the search term.")} /> :
        visible.map((fee) => { const percent = Math.round(fee.paidMinor / fee.totalMinor * 100); return <div className="sector-line" key={fee.id}>
          <span><strong>{fee.student[isAr(locale) ? 0 : 1]}</strong><small>{fee.grade[isAr(locale) ? 0 : 1]} · {formatMoney(fee.paidMinor / 100, locale, currency)} / {formatMoney(fee.totalMinor / 100, locale, currency)}</small>
          <span className="wave-progress sector-inline-progress" role="progressbar" aria-label={fee.student[isAr(locale) ? 0 : 1]} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{ width: `${percent}%` }} /></span></span>
          <span className="sector-line-actions"><StatusPill label={fee.paidMinor >= fee.totalMinor ? pick(locale, "مسدد", "Paid") : fee.overdue ? pick(locale, "متأخر", "Overdue") : pick(locale, "جارٍ", "In progress")} tone={fee.paidMinor >= fee.totalMinor ? "success" : fee.overdue ? "danger" : "warning"} />
          {fee.paidMinor < fee.totalMinor && <button type="button" className="wave-small-button" onClick={() => collect(fee)}>{pick(locale, "تحصيل قسط تجريبي", "Collect preview installment")}</button>}</span>
        </div>; })}
    </section>
    <p className="eco-muted"><Link href="/sectors/">{pick(locale, "العودة إلى وحدات القطاعات", "Back to sector modules")} <Icon name="arrow" size={14} /></Link></p>
  </div>;
}
