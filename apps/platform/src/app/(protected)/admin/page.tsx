import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ArrowRight, BookOpenCheck, Bug, ClipboardList, Layers3, Users, WalletCards } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin panel" };

export default async function AdminHomePage() {
  const supabase = await createClient();
  const { data, error } = supabase ? await supabase.rpc("qa_admin_overview") : { data: null, error: true };
  const stats = (data ?? {}) as Record<string, number>;
  const cards = [
    ["Learners", stats.learners, Users, "/admin/learners"],
    ["Bug reports", stats.reports, Bug, "/admin/reports"],
    ["Reports needing review", stats.reports_pending, Activity, "/admin/reports"],
    ["Verified findings", stats.verified_reports, BookOpenCheck, "/admin/reports"],
    ["Ledger points", stats.points_awarded, WalletCards, "/admin/scoring"],
    ["Active catalogue defects", stats.active_defects, Layers3, "/admin/catalogue"],
    ["Open assignments", stats.assignments_open, ClipboardList, "/admin/assignments"],
    ["Active learner releases", stats.releases, Layers3, "/admin/releases"],
  ] as const;
  return <>
    {error ? <div className="workspace-inline-notice"><p>Admin statistics are unavailable. Confirm the BF-29 migration is applied and the signed-in user has the admin role.</p></div> : <section className="admin-stat-grid">{cards.map(([label, value, Icon, href]) => <Link className="admin-stat-card" href={href} key={label}><span><Icon size={17} />{label}</span><strong>{Number(value ?? 0).toLocaleString()}</strong></Link>)}</section>}
    <section className="workspace-panel"><div className="workspace-panel-heading"><div><p className="workspace-eyebrow">ADMIN TOOLS</p><h2>Platform operations</h2></div><ShieldIcon /></div><div className="workflow-list">{[["Review reports", "Resolve unmatched reports using an explicit catalogue match, or request changes / reject." ,"/admin/reports"],["Manage assignments", "Assign existing QA templates to learners and activate or pause templates.","/admin/assignments"],["Review releases", "Inspect fixed releases and their retest progress; revoke future launch handoffs.","/admin/releases"],["Scoring and moderation", "Edit future scoring values and moderate leaderboard visibility without editing earned ledger points.","/admin/scoring"]].map(([title, text, href]) => <article className="workflow-card" key={href}><div><h3>{title}</h3><p>{text}</p><Link className="qa-inline-link" href={href}>Open tool <ArrowRight size={14} /></Link></div></article>)}</div></section>
    <p className="workspace-data-note">Administrative changes are checked again inside Supabase and written to the private audit history.</p>
  </>;
}

function ShieldIcon() { return <Layers3 size={18} />; }
