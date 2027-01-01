import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpenCheck, Bug, ClipboardList, LayoutDashboard, ScrollText, Shield, Users, WalletCards } from "lucide-react";
import { getAdminClient } from "@/lib/admin/auth";

const sections = [
  ["Overview", "/admin", LayoutDashboard],
  ["Learners", "/admin/learners", Users],
  ["Report review", "/admin/reports", Bug],
  ["Defect catalogue", "/admin/catalogue", BookOpenCheck],
  ["Assignments", "/admin/assignments", ClipboardList],
  ["Releases", "/admin/releases", Shield],
  ["Scoring & leaderboard", "/admin/scoring", WalletCards],
  ["Audit history", "/admin/audit", ScrollText],
] as const;

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const auth = await getAdminClient();
  if (auth.status === 401) redirect("/login?next=%2Fadmin");
  if (auth.status !== 200) redirect("/dashboard");
  return <div className="workspace-page admin-page"><div className="workspace-page-heading"><div><p className="workspace-eyebrow">PLATFORM MANAGEMENT</p><h1>Admin panel</h1><p className="workspace-subtitle">Manage BugForge operations and learner support.</p></div><span className="qa-ai-chip"><Shield size={15} />Administrator access</span></div><nav className="admin-nav" aria-label="Admin sections">{sections.map(([label, href, Icon]) => <Link key={href} href={href}><Icon size={15} />{label}</Link>)}</nav>{children}</div>;
}
