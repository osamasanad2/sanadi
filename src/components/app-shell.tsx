"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icon";
import { useLocale } from "@/i18n/locale-context";
import type { MessageKey } from "@/i18n/messages";
import { Avatar } from "@/components/ui";
import { BrandMark } from "@/components/brand-mark";
import { ONBOARDING_EVENT, ONBOARDING_STORAGE_KEY, parseProfile, visibleHrefs, type OnboardingProfile } from "@/features/onboarding/onboarding-logic";

type NavItem = { href: string; label: MessageKey; icon: IconName; comingSoon?: boolean };
const mainNav: NavItem[] = [
  { href: "/", label: "dashboard", icon: "grid" },
  { href: "/clients/", label: "clients", icon: "building" },
  { href: "/registrations/", label: "registrations", icon: "shield" },
  { href: "/invoices/", label: "invoices", icon: "receipt" },
  { href: "/imports/", label: "imports", icon: "upload" },
  { href: "/integrations/", comingSoon: true, label: "integrations", icon: "plug" }
];
const workNav: NavItem[] = [
  { href: "/tasks/", label: "tasks", icon: "check" },
  { href: "/reports/", label: "reports", icon: "chart" },
  { href: "/sectors/", label: "sectorModules", icon: "grid" },
  { href: "/ai-studio/", label: "aiStudio", icon: "spark" },
  { href: "/marketplace/", comingSoon: true, label: "marketplace", icon: "grid" }
];
const adminNav: NavItem[] = [
  { href: "/partners/", comingSoon: true, label: "partners", icon: "users" },
  { href: "/pricing/", comingSoon: true, label: "pricing", icon: "trend" },
  { href: "/onboarding/", label: "onboardingSetup", icon: "spark" },
  { href: "/team/", label: "team", icon: "users" },
  { href: "/settings/", label: "settings", icon: "settings" }
];

function routeTitle(path: string, t: (key: MessageKey) => string): string {
  const normalized = path.replace(/\/$/, "");
  if (normalized.startsWith("/clients/")) return t("clientProfile");
  if (normalized === "/clients") return t("clientDirectory");
  if (normalized.startsWith("/registrations/new")) return t("addTaxRegistration");
  if (normalized.startsWith("/registrations")) return t("registrationsTitle");
  if (normalized.startsWith("/invoices/new")) return t("createNewInvoice");
  if (normalized.startsWith("/invoices/")) return t("invoiceDetails");
  if (normalized.startsWith("/invoices")) return t("invoicesTitle");
  if (normalized.startsWith("/imports")) return t("importTitle");
  if (normalized.startsWith("/integrations")) return t("integrationsTitle");
  if (normalized.startsWith("/tasks")) return t("tasksTitle");
  if (normalized.startsWith("/reports")) return t("reportsTitle");
  if (normalized.startsWith("/team")) return t("teamTitle");
  if (normalized.startsWith("/settings")) return t("settingsTitle");
  if (normalized.startsWith("/assistant")) return t("assistantTitle");
  if (normalized.startsWith("/ai-studio")) return t("aiStudio");
  if (normalized.startsWith("/marketplace")) return t("marketplace");
  if (normalized.startsWith("/partners")) return t("partners");
  if (normalized.startsWith("/pricing")) return t("pricing");
  if (normalized.startsWith("/onboarding")) return t("onboardingSetup");
  if (["/sectors", "/pos", "/restaurant", "/grocery", "/health", "/pharmacy", "/contracting", "/education"].some((route) => normalized.startsWith(route))) return t("sectorModules");
  return t("dashboard");
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { locale, setLocale, t } = useLocale();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const currentTitle = routeTitle(pathname, t);
  const [profile, setProfile] = useState<OnboardingProfile | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    queueMicrotask(() => setCollapsed(window.localStorage.getItem("sandi-sidebar-collapsed") === "1"));
  }, []);
  const toggleCollapsed = () => {
    setCollapsed((current) => {
      try { window.localStorage.setItem("sandi-sidebar-collapsed", current ? "0" : "1"); } catch { /* storage unavailable */ }
      return !current;
    });
  };
  useEffect(() => {
    const load = () => setProfile(parseProfile(window.localStorage.getItem(ONBOARDING_STORAGE_KEY)));
    load();
    window.addEventListener(ONBOARDING_EVENT, load);
    return () => window.removeEventListener(ONBOARDING_EVENT, load);
  }, []);
  const allowed = visibleHrefs(profile);
  const filterNav = (items: NavItem[]) => allowed ? items.filter((item) => allowed.has(item.href)) : items;
  const allNav = useMemo(() => [...mainNav, ...workNav, ...adminNav, { href: "/assistant/", label: "assistant" as const, icon: "spark" as const }], []);
  const matches = allNav.filter((item) => t(item.label).toLocaleLowerCase(locale).includes(searchText.toLocaleLowerCase(locale)));

  const navGroup = (title: string, items: NavItem[]) => (
    <div className="nav-group" key={title}>
      <div className="nav-group-title">{title}</div>
      {items.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileNavOpen(false)}
            className={`nav-link ${active ? "nav-link-active" : ""}`}
            aria-current={active ? "page" : undefined}
            title={collapsed ? t(item.label) : undefined}
            aria-label={collapsed ? t(item.label) : undefined}
          >
            <Icon name={item.icon} size={18} />
            <span className="nav-label">{t(item.label)}</span>
            {item.comingSoon && <span className="coming-soon-badge">{locale === "ar" ? "قريبًا" : "Soon"}</span>}
            {item.label === "tasks" && <span className="nav-count">4</span>}
          </Link>
        );
      })}
    </div>
  );

  const clearSearch = () => { setSearchText(""); setSearchOpen(false); };
  const searchField = (className: string) => (
    <div className={className}>
      <Icon name="search" size={17} />
      <input
        value={searchText}
        onChange={(event) => { setSearchText(event.target.value); setSearchOpen(true); }}
        onFocus={() => setSearchOpen(Boolean(searchText))}
        onKeyDown={(event) => { if (event.key === "Escape") setSearchOpen(false); }}
        placeholder={t("search")}
        aria-label={t("search")}
        type="search"
      />
      {searchText
        ? <button type="button" className="search-clear" onClick={clearSearch} aria-label={locale === "ar" ? "مسح البحث" : "Clear search"}><Icon name="close" size={14} /></button>
        : <kbd>⌘ K</kbd>}
      {searchOpen && searchText && (
        <div className="search-popover">
          <div className="popover-label">{t("searchResults")}</div>
          {matches.length
            ? matches.slice(0, 5).map((item) => <Link key={item.href} href={item.href} onClick={clearSearch}><Icon name={item.icon} size={15} />{t(item.label)}<Icon name="arrow" size={13} /></Link>)
            : <div className="search-empty" role="status"><strong>{t("noResults")}</strong><span>{locale === "ar" ? "لا توجد صفحة تطابق هذا البحث. جرّب كلمة أخرى." : "No page matches this search. Try another word."}</span><button type="button" onClick={clearSearch}>{locale === "ar" ? "مسح البحث" : "Clear search"}</button></div>}
        </div>
      )}
    </div>
  );

  const bottomNav: { href: string; label: string; icon: IconName; badge?: string }[] = [
    { href: "/", label: locale === "ar" ? "اللوحة" : "Home", icon: "grid" },
    { href: "/clients/", label: locale === "ar" ? "المنشآت" : "Clients", icon: "building" },
    { href: "/invoices/", label: locale === "ar" ? "الفواتير" : "Invoices", icon: "receipt" },
    { href: "/tasks/", label: locale === "ar" ? "المهام" : "Tasks", icon: "check", badge: "4" }
  ];

  return (
    <div className={`app-shell ${collapsed ? "shell-collapsed" : ""}`}>
      <a className="skip-link" href="#main-content">{locale === "ar" ? "تخطَّ إلى المحتوى" : "Skip to content"}</a>
      {mobileNavOpen && <button className="nav-scrim" aria-label={t("closeMenu")} onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar ${mobileNavOpen ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <Link href="/" className="brand-lockup" aria-label="SANDI dashboard">
            <span className="brand-mark"><BrandMark size={38} tone="light" /></span>
            <span className="brand-divider" aria-hidden="true" />
            <span className="brand-name">{locale === "ar"
              ? <><strong className="brand-name-ar">سندي</strong><small>إدارة الأعمال والمحاسبة</small></>
              : <><strong>SANDI</strong><small>Business &amp; accounting platform</small></>}</span>
          </Link>
          <button className="icon-button sidebar-close" onClick={() => setMobileNavOpen(false)} aria-label={t("closeMenu")}><Icon name="close" /></button>
          <button className="icon-button sidebar-collapse" onClick={toggleCollapsed} aria-expanded={!collapsed} aria-label={collapsed ? (locale === "ar" ? "توسيع القائمة الجانبية" : "Expand sidebar") : (locale === "ar" ? "طي القائمة الجانبية" : "Collapse sidebar")}><Icon name="chevron" size={16} className="collapse-chevron" /></button>
        </div>

        <button className="workspace-switcher" onClick={() => setWorkspaceOpen(!workspaceOpen)} aria-expanded={workspaceOpen}>
          <span className="workspace-icon">س</span>
          <span className="workspace-copy"><small>{t("workspace")}</small><strong>{t("workspaceName")}</strong></span>
          <Icon name="chevron" size={15} className={workspaceOpen ? "rotate-icon" : ""} />
        </button>
        {workspaceOpen && <div className="workspace-menu"><button className="workspace-option"><span className="workspace-icon workspace-icon-light">س</span><span>{t("workspaceName")}</span><Icon name="check" size={15} /></button><Link className="workspace-create" href="/onboarding/" onClick={() => setWorkspaceOpen(false)}><Icon name="plus" size={15} />{t("workspaceCreate")}</Link></div>}

        <nav aria-label={t("workspace")}>
          {navGroup(locale === "ar" ? "مساحة العمل" : "WORKSPACE", filterNav(mainNav))}
          {navGroup(locale === "ar" ? "المتابعة" : "MANAGE", filterNav(workNav))}
          {navGroup(locale === "ar" ? "الإدارة" : "ADMINISTRATION", filterNav(adminNav))}
        </nav>

        <div className="sidebar-bottom">
          <Link href="/assistant/" onClick={() => setMobileNavOpen(false)} className={`sidebar-help ${pathname.startsWith("/assistant/") ? "sidebar-help-active" : ""}`} aria-current={pathname.startsWith("/assistant/") ? "page" : undefined}>
            <span className="help-icon"><Icon name="spark" size={16} /></span>
            <span className="sidebar-help-copy"><strong>{t("assistant")}</strong><small>{locale === "ar" ? "مساعد تجريبي — غير متصل" : "Preview assistant — disconnected"}</small></span>
            <Icon name="arrow" size={14} />
          </Link>
          <div className="sidebar-user">
            <Avatar name={locale === "ar" ? "أسامة سند" : "Osama Sanad"} color="teal" small />
            <span className="sidebar-user-copy"><strong>{locale === "ar" ? "أسامة سند" : "Osama Sanad"}</strong><small>{locale === "ar" ? "مسؤول المكتب" : "Office admin"}</small></span>
            <span className="online-dot" aria-hidden="true" />
          </div>
          <div className="sidebar-footnote"><span>{t("demoData")}</span><span className="version-tag">PREVIEW</span></div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-leading">
            <button className="icon-button mobile-menu-button" aria-label={t("openMenu")} onClick={() => setMobileNavOpen(true)}><Icon name="menu" /></button>
            <nav className="breadcrumb" aria-label={locale === "ar" ? "مسار التنقل" : "Breadcrumb"}><span>{t("workspace")}</span><Icon name="chevron" size={13} className="breadcrumb-separator" /><strong aria-current="page">{currentTitle}</strong></nav>
          </div>
          <div className="topbar-actions">
            {searchField("global-search")}
            <button className="locale-button" onClick={() => setLocale(locale === "ar" ? "en" : "ar")} aria-label={locale === "ar" ? "Switch to English" : "التبديل إلى العربية"}>
              <Icon name="globe" size={16} /><span>{locale === "ar" ? "EN" : "عربي"}</span>
            </button>
            <div className="popover-anchor">
              <button className="icon-button notification-button" aria-label={t("notifications")} aria-expanded={noticeOpen} onClick={() => setNoticeOpen(!noticeOpen)}><Icon name="bell" size={19} /><span className="notification-dot" /></button>
              {noticeOpen && <div className="popover notification-popover"><div className="popover-heading"><strong>{t("notifications")}</strong><span className="unread-count">3</span></div><div className="notification-item"><span className="notification-marker marker-red" /><div><strong>{locale === "ar" ? "فاتورة تحتاج مراجعة" : "Invoice needs review"}</strong><small>{locale === "ar" ? "منشأة نجد للتوريدات · قبل 12 دقيقة" : "Najd Supplies · 12 min ago"}</small></div></div><div className="notification-item"><span className="notification-marker marker-amber" /><div><strong>{locale === "ar" ? "تسجيل ينتهي قريبًا" : "Registration expiring soon"}</strong><small>{locale === "ar" ? "مؤسسة السهل للتجارة · اليوم" : "Al-Sahl Trading · Today"}</small></div></div><Link href="/tasks/" onClick={() => setNoticeOpen(false)}>{t("seeAll")}<Icon name="arrow" size={13} /></Link></div>}
            </div>
            <div className="popover-anchor profile-anchor">
              <button className="profile-control" onClick={() => setProfileOpen(!profileOpen)} aria-expanded={profileOpen}>
                <Avatar name={locale === "ar" ? "أسامة سند" : "Osama Sanad"} color="teal" small />
                <span className="profile-copy"><strong>{locale === "ar" ? "أسامة سند" : "Osama Sanad"}</strong><small>{locale === "ar" ? "مسؤول المكتب" : "Office admin"}</small></span>
                <Icon name="chevron" size={14} />
              </button>
              {profileOpen && <div className="popover profile-popover"><div className="profile-menu-head"><Avatar name="Osama Sanad" color="teal" /><div><strong>{locale === "ar" ? "أسامة سند" : "Osama Sanad"}</strong><small>admin@sandi.example</small></div></div><button onClick={() => setProfileOpen(false)}><Icon name="settings" size={15} />{t("settingsTitle")}</button><button className="profile-signout" onClick={() => setProfileOpen(false)}>{t("signOut")}</button></div>}
            </div>
          </div>
        </header>
        <div className="mobile-search-bar">{searchField("global-search mobile-search")}</div>
        <main className="main-content" id="main-content" tabIndex={-1}>{children}</main>
        <footer className="app-footer"><span>© 2027 SANDI</span><span>{t("syntheticRecords")}</span><a href="https://zatca.gov.sa/en/E-Invoicing/SystemsDevelopers/Pages/default.aspx" target="_blank" rel="noreferrer">Compliance research only <Icon name="external" size={12} /></a></footer>

        <nav className="mobile-bottom-nav" aria-label={locale === "ar" ? "التنقل الرئيسي" : "Primary"}>
          {bottomNav.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} className={active ? "bottom-nav-active" : ""} aria-current={active ? "page" : undefined}>
                <span className="bottom-nav-icon"><Icon name={item.icon} size={20} />{item.badge && <span className="bottom-nav-badge">{item.badge}</span>}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button type="button" onClick={() => setMobileNavOpen(true)} aria-label={locale === "ar" ? "المزيد — فتح كل الأقسام" : "More — open all sections"}>
            <span className="bottom-nav-icon"><Icon name="more" size={20} /></span>
            <span>{locale === "ar" ? "المزيد" : "More"}</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
