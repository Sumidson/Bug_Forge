"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Activity, BookOpenCheck, BriefcaseBusiness, Bug, ChevronLeft, CircleHelp, ClipboardList, LayoutDashboard, Menu, RotateCcw, Settings2, ShieldCheck, UserRound, X, Shield } from "lucide-react";
import { AccountMenu } from "@/components/layout/account-menu";

const navigation = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Testing playground", href: "/playground", icon: Activity },
  { label: "Assignments", href: "/assignments", icon: ClipboardList },
  { label: "Bug reports", href: "/bug-reports", icon: Bug },
  { label: "Test cases", href: "/test-cases", icon: BookOpenCheck },
  { label: "Retesting & regression", href: "/retesting", icon: RotateCcw },
  { label: "Virtual QA Lead", href: "/qa-lead", icon: CircleHelp },
  { label: "Leaderboard", href: "/leaderboard", icon: ShieldCheck },
  { label: "QA Portfolio", href: "/portfolio", icon: BriefcaseBusiness },
];

export function WorkspaceShell({ user, isAdmin = false, children }: { user: { name: string; email: string }; isAdmin?: boolean; children: ReactNode }) {
  const pathname = usePathname();
  const currentTitle = navigation.find((item) => item.href === pathname)?.label
    ?? (pathname.startsWith("/admin") ? "Administration" : undefined)
    ?? (pathname === "/profile" ? "Profile" : pathname === "/settings" ? "Settings" : pathname.startsWith("/releases/") ? "Application release" : "Workspace");
  const visibleNavigation = isAdmin ? [...navigation, { label: "Admin panel", href: "/admin", icon: Shield }] : navigation;
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) { if (event.key === "Escape") setMobileOpen(false); }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return <div className={`workspace ${collapsed ? "workspace-collapsed" : ""}`}>
    <a className="skip-link" href="#workspace-main">Skip to content</a>
    {mobileOpen && <button aria-label="Close navigation" className="workspace-backdrop" onClick={() => setMobileOpen(false)} />}
    <aside className={`workspace-sidebar ${mobileOpen ? "workspace-sidebar-open" : ""}`} aria-label="Workspace navigation">
      <Link className="workspace-brand" href="/"><span className="workspace-brand-mark">B</span><span>BugForge<span className="brand-period">.</span></span></Link>
      <div className="workspace-nav-label">WORKSPACE</div>
      <nav className="workspace-nav">
        {visibleNavigation.map(({ label, href, icon: Icon }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(`${href}/`));
          return <Link key={href} href={href} onClick={() => setMobileOpen(false)} className={`workspace-nav-link ${active ? "is-active" : ""}`} aria-current={active ? "page" : undefined} title={collapsed ? label : undefined}>
            <Icon size={17} aria-hidden="true" /><span>{label}</span>
          </Link>;
        })}
      </nav>
      <div className="workspace-sidebar-bottom">
        <Link href="/profile" onClick={() => setMobileOpen(false)} className={`workspace-nav-link ${pathname === "/profile" ? "is-active" : ""}`} aria-current={pathname === "/profile" ? "page" : undefined}><UserRound size={17} /><span>Profile</span></Link>
        <Link href="/settings" onClick={() => setMobileOpen(false)} className={`workspace-nav-link ${pathname === "/settings" ? "is-active" : ""}`} aria-current={pathname === "/settings" ? "page" : undefined}><Settings2 size={17} /><span>Settings</span></Link>
        <div className="workspace-safe-note"><span className="workspace-safe-dot" />Practice data is fictional</div>
      </div>
      <button className="workspace-collapse" type="button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}><ChevronLeft size={16} /></button>
    </aside>
    <div className="workspace-main-column">
      <header className="workspace-topbar">
        <button className="workspace-mobile-toggle" type="button" onClick={() => setMobileOpen(true)} aria-label="Open navigation" aria-expanded={mobileOpen}><Menu size={20} /></button>
        <span className="workspace-topbar-label">QA LEARNING WORKSPACE <span aria-hidden="true">/</span> {currentTitle}</span>
        <span className="workspace-topbar-current">{currentTitle}</span>
        <AccountMenu user={user} />
      </header>
      <main id="workspace-main" className="workspace-content">{children}</main>
    </div>
    <button className="workspace-mobile-close" type="button" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X size={18} /></button>
  </div>;
}
