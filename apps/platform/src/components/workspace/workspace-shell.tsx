"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  BookOpenCheck,
  BriefcaseBusiness,
  Bug,
  ChevronLeft,
  CircleHelp,
  ClipboardList,
  LayoutDashboard,
  Menu,
  Plus,
  Plane,
  RotateCcw,
  ShoppingBag,
  Settings2,
  Shield,
  ShieldCheck,
  UserRound,
  WalletCards,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AccountMenu } from "@/components/layout/account-menu";

const workspaceNavigation = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Testing playground", href: "/playground", icon: Activity },
  { label: "Bug reports", href: "/bug-reports", icon: Bug },
  { label: "Test cases", href: "/test-cases", icon: BookOpenCheck },
  { label: "Assignments", href: "/assignments", icon: ClipboardList },
];

const progressNavigation = [
  { label: "Retesting & regression", href: "/retesting", icon: RotateCcw },
  { label: "Virtual QA Lead", href: "/qa-lead", icon: CircleHelp },
  { label: "Leaderboard", href: "/leaderboard", icon: ShieldCheck },
  { label: "QA Portfolio", href: "/portfolio", icon: BriefcaseBusiness },
];

const applicationNavigation = [
  { label: "ShopFlow", href: "/playground?app=shopflow", icon: ShoppingBag, appCode: "shopflow", detail: "E-commerce" },
  { label: "TripDesk", href: "/playground?app=tripdesk", icon: Plane, appCode: "tripdesk", detail: "Travel" },
  { label: "FinDesk", href: "/playground?app=findesk", icon: WalletCards, appCode: "findesk", detail: "Finance" },
];
const navigation = [...workspaceNavigation, ...progressNavigation];

export function WorkspaceShell({ user, isAdmin = false, children }: { user: { name: string; email: string }; isAdmin?: boolean; children: ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTitle = navigation.find((item) => item.href === pathname)?.label
    ?? (pathname.startsWith("/admin") ? "Administration" : undefined)
    ?? (pathname === "/profile" ? "Profile" : pathname === "/settings" ? "Settings" : pathname.startsWith("/releases/") ? "Application release" : "Workspace");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function renderLinks(items: ReadonlyArray<{ label: string; href: string; icon: LucideIcon; appCode?: string; detail?: string }>) {
    return items.map(({ label, href, icon: Icon, appCode, detail }) => {
      const route = href.split("?")[0];
      const active = (pathname === route && (!appCode || searchParams.get("app") === appCode))
        || (route !== "/dashboard" && !appCode && pathname.startsWith(`${route}/`));
      return (
        <Link
          key={href}
          href={href}
          onClick={() => setMobileOpen(false)}
          className={`workspace-nav-link ${active ? "is-active" : ""}`}
          aria-label={label}
          aria-current={active ? "page" : undefined}
          title={collapsed ? label : undefined}
        >
          <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
          <span>{label}{detail && <small className="workspace-app-detail">{detail}</small>}</span>
        </Link>
      );
    });
  }

  const profileActive = pathname === "/profile";
  const settingsActive = pathname === "/settings";

  return (
    <div className={`workspace ${collapsed ? "workspace-collapsed" : ""}`}>
      <a className="skip-link" href="#workspace-main">Skip to content</a>
      {mobileOpen && <button aria-label="Close navigation" className="workspace-backdrop" onClick={() => setMobileOpen(false)} />}
      <aside id="workspace-sidebar" className={`workspace-sidebar ${mobileOpen ? "workspace-sidebar-open" : ""}`} aria-label="Workspace navigation">
        <Link className="workspace-brand" href="/" aria-label="BugForge home">
          <span className="workspace-brand-mark">B</span>
          <span>BugForge<span className="brand-period">.</span></span>
        </Link>

        <Link
          className="workspace-new-report"
          href="/bug-reports/new"
          onClick={() => setMobileOpen(false)}
          aria-label="New bug report"
          title={collapsed ? "New bug report" : undefined}
        >
          <Plus size={16} strokeWidth={2} aria-hidden="true" />
          <span>New bug report</span>
        </Link>

        <div className="workspace-nav-group">
          <div className="workspace-nav-label">Workspace</div>
          <nav className="workspace-nav" aria-label="Workspace">
            {renderLinks(workspaceNavigation)}
          </nav>
        </div>

        <div className="workspace-nav-group">
          <div className="workspace-nav-label">Progress</div>
          <nav className="workspace-nav" aria-label="Progress">
            {renderLinks(progressNavigation)}
          </nav>
        </div>

        <div className="workspace-nav-group workspace-applications-group">
          <div className="workspace-nav-label">Your applications</div>
          <nav className="workspace-nav" aria-label="Practice applications">
            {renderLinks(applicationNavigation)}
          </nav>
        </div>

        {isAdmin && (
          <div className="workspace-nav-group workspace-admin-group">
            <div className="workspace-nav-label">Administration</div>
            <nav className="workspace-nav" aria-label="Administration">
              {renderLinks([{ label: "Admin panel", href: "/admin", icon: Shield }])}
            </nav>
          </div>
        )}

        <div className="workspace-sidebar-bottom">
          <Link href="/profile" onClick={() => setMobileOpen(false)} className={`workspace-nav-link ${profileActive ? "is-active" : ""}`} aria-label="Profile" aria-current={profileActive ? "page" : undefined} title={collapsed ? "Profile" : undefined}>
            <UserRound size={16} strokeWidth={1.8} aria-hidden="true" /><span>Profile</span>
          </Link>
          <Link href="/settings" onClick={() => setMobileOpen(false)} className={`workspace-nav-link ${settingsActive ? "is-active" : ""}`} aria-label="Settings" aria-current={settingsActive ? "page" : undefined} title={collapsed ? "Settings" : undefined}>
            <Settings2 size={16} strokeWidth={1.8} aria-hidden="true" /><span>Settings</span>
          </Link>
          <div className="workspace-safe-note"><span className="workspace-safe-dot" />Practice data is fictional</div>
          <button className="workspace-collapse" type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            <ChevronLeft size={16} aria-hidden="true" /><span>{collapsed ? "Expand" : "Collapse"}</span>
          </button>
        </div>
      </aside>
      <div className="workspace-main-column">
        <header className="workspace-topbar">
          <button className="workspace-mobile-toggle" type="button" onClick={() => setMobileOpen(true)} aria-label="Open navigation" aria-expanded={mobileOpen} aria-controls="workspace-sidebar"><Menu size={19} /></button>
          <span className="workspace-topbar-label">QA LEARNING WORKSPACE <span aria-hidden="true">/</span> {currentTitle}</span>
          <span className="workspace-topbar-current">{currentTitle}</span>
          <AccountMenu user={user} />
        </header>
        <main id="workspace-main" className="workspace-content">{children}</main>
      </div>
      <button className={`workspace-mobile-close ${mobileOpen ? "is-open" : ""}`} type="button" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X size={18} /></button>
    </div>
  );
}
