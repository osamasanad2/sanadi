"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icon";
import { useLocale } from "@/i18n/locale-context";
import type { MessageKey } from "@/i18n/messages";
import { Avatar } from "@/components/ui";

type NavItem = { href: string; label: MessageKey; icon: IconName };
const mainNav: NavItem[] = [
  { href: "/", label: "dashboard", icon: "grid" },
  { href: "/clients/", label: "clients", icon: "building" },
  { href: "/registrations/", label: "registrations", icon: "shield" },
  { href: "/invoices/", label: "invoices", icon: "receipt" },
  { href: "/imports/", label: "imports", icon: "upload" },
  { href: "/integrations/", label: "integrations", icon: "plug" }
];
const workNav: NavItem[] = [
  { href: "/tasks/", label: "tasks", icon: "check" },
  { href: "/reports/", label: "reports", icon: "chart" }
];
const adminNav: NavItem[] = [
  { href: "/team/", label: "team", icon: "users" },
  { href: "/settings/", label: "settings", icon: "settings" },
  { href: "/assistant/", label: "assistant", icon: "spark" }
];

function routeTitle(path: string, t: (key: MessageKey) => string): string {
  const normalized = path.replace(/\/$/, "");
  if (normalized.startsWith("/clients/")) return t("clientProfile");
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
  const allNav = useMemo(() => [...mainNav, ...workNav, ...adminNav], []);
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
          >
            <Icon name={item.icon} size={18} />
            <span>{t(item.label)}</span>
            {item.label === "tasks" && <span className="nav-count">4</span>}
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="app-shell">
      {mobileNavOpen && <button className="nav-scrim" aria-label={t("closeMenu")} onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar ${mobileNavOpen ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <Link href="/" className="brand-lockup" aria-label="SANDI dashboard">
            <span className="brand-mark"><span>S</span></span>
            <span className="brand-name"><strong>SANDI</strong><small>سندي للأعمال</small></span>
          </Link>
          <button className="icon-button sidebar-close" onClick={() => setMobileNavOpen(false)} aria-label={t("closeMenu")}><Icon name="close" /></button>
        </div>

        <button className="workspace-switcher" onClick={() => setWorkspaceOpen(!workspaceOpen)} aria-expanded={workspaceOpen}>
          <span className="workspace-icon">س</span>
          <span className="workspace-copy"><small>{t("workspace")}</small><strong>{t("workspaceName")}</strong></span>
          <Icon name="chevron" size={15} className={workspaceOpen ? "rotate-icon" : ""} />
        </button>
        {workspaceOpen && <div className="workspace-menu"><button className="workspace-option"><span className="workspace-icon workspace-icon-light">س</span><span>{t("workspaceName")}</span><Icon name="check" size={15} /></button><button className="workspace-create" onClick={() => setWorkspaceOpen(false)}><Icon name="plus" size={15} />{t("workspaceCreate")}</button></div>}

        <nav aria-label={t("workspace")}>
          {navGroup(locale === "ar" ? "مساحة العمل" : "WORKSPACE", mainNav)}
          {navGroup(locale === "ar" ? "المتابعة" : "MANAGE", workNav)}
          {navGroup(locale === "ar" ? "الإدارة" : "ADMINISTRATION", adminNav)}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <span className="help-icon"><Icon name="spark" size={16} /></span>
            <div><strong>{locale === "ar" ? "سندي يساعدك" : "SANDI is here"}</strong><small>{locale === "ar" ? "مساحة عمل أكثر وضوحًا" : "A clearer workspace"}</small></div>
            <Icon name="arrow" size={14} />
          </div>
          <div className="sidebar-footnote"><span className="online-dot" />{t("demoData")} <span className="version-tag">PREVIEW</span></div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-leading">
            <button className="icon-button mobile-menu-button" aria-label={t("openMenu")} onClick={() => setMobileNavOpen(true)}><Icon name="menu" /></button>
            <div className="breadcrumb"><span>{t("workspace")}</span><Icon name="chevron" size={13} className="breadcrumb-separator" /><strong>{currentTitle}</strong></div>
          </div>
          <div className="topbar-actions">
            <div className="global-search">
              <Icon name="search" size={17} />
              <input
                value={searchText}
                onChange={(event) => { setSearchText(event.target.value); setSearchOpen(true); }}
                onFocus={() => setSearchOpen(Boolean(searchText))}
                onKeyDown={(event) => { if (event.key === "Escape") setSearchOpen(false); }}
                placeholder={t("search")}
                aria-label={t("search")}
              />
              <kbd>⌘ K</kbd>
              {searchOpen && searchText && <div className="search-popover"><div className="popover-label">{t("searchResults")}</div>{matches.length ? matches.slice(0, 5).map((item) => <Link key={item.href} href={item.href} onClick={() => { setSearchOpen(false); setSearchText(""); }}><Icon name={item.icon} size={15} />{t(item.label)}<Icon name="arrow" size={13} /></Link>) : <p>{t("noResults")}</p>}</div>}
            </div>
            <button className="locale-button" onClick={() => setLocale(locale === "ar" ? "en" : "ar")} aria-label={locale === "ar" ? "Switch to English" : "التبديل إلى العربية"}>
              <Icon name="globe" size={16} /><span>{locale === "ar" ? "EN" : "عربي"}</span>
            </button>
            <div className="popover-anchor">
              <button className="icon-button notification-button" aria-label={t("notifications")} aria-expanded={noticeOpen} onClick={() => setNoticeOpen(!noticeOpen)}><Icon name="bell" size={19} /><span className="notification-dot" /></button>
              {noticeOpen && <div className="popover notification-popover"><div className="popover-heading"><strong>{t("notifications")}</strong><span className="unread-count">3</span></div><div className="notification-item"><span className="notification-marker marker-red" /><div><strong>{locale === "ar" ? "فاتورة تحتاج مراجعة" : "Invoice needs review"}</strong><small>{locale === "ar" ? "منشأة نجد للتوريدات · قبل ١٢ دقيقة" : "Najd Supplies · 12 min ago"}</small></div></div><div className="notification-item"><span className="notification-marker marker-amber" /><div><strong>{locale === "ar" ? "تسجيل ينتهي قريبًا" : "Registration expiring soon"}</strong><small>{locale === "ar" ? "مؤسسة السهل للتجارة · اليوم" : "Al-Sahl Trading · Today"}</small></div></div><Link href="/tasks/" onClick={() => setNoticeOpen(false)}>{t("seeAll")}<Icon name="arrow" size={13} /></Link></div>}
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
        <main className="main-content">{children}</main>
        <footer className="app-footer"><span>© 2027 SANDI</span><span>{t("syntheticRecords")}</span><a href="https://zatca.gov.sa/en/E-Invoicing/SystemsDevelopers/Pages/default.aspx" target="_blank" rel="noreferrer">Compliance research only <Icon name="external" size={12} /></a></footer>
      </div>
    </div>
  );
}
