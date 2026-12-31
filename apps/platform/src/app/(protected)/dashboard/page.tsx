import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ArrowRight, BookOpenCheck, Bug, ClipboardList, Clock3, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

const stats = [
  { label: "Bugs reported", icon: Bug },
  { label: "Verified bugs", icon: Sparkles },
  { label: "Test cases created", icon: BookOpenCheck },
  { label: "Test cases executed", icon: Activity },
  { label: "Assignments", icon: ClipboardList },
  { label: "QA score", icon: Sparkles },
];

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  const { data: profile } = supabase && user ? await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle() : { data: null };
  const metadataName = user?.user_metadata?.full_name;
  const name = profile?.full_name?.trim() || (typeof metadataName === "string" ? metadataName.trim() : "") || user?.email?.split("@")[0] || "there";
  return <div className="workspace-page">
    <div className="workspace-page-heading"><div><p className="workspace-eyebrow">YOUR QA PRACTICE</p><h1>Welcome back, {name}.</h1><p className="workspace-subtitle">Your learning workspace, ready when you are.</p></div><Link href="/playground" className="button"><Activity size={16} /> Explore practice apps <ArrowRight size={16} /></Link></div>
    <section className="workspace-stats" aria-label="QA activity summary">
      {stats.map(({ label, icon: Icon }) => <article className="workspace-stat-card" key={label}><div className="workspace-stat-top"><span>{label}</span><Icon size={17} /></div><strong className="workspace-stat-unavailable">Not tracked yet</strong><span className="workspace-stat-note">Available when QA activity is connected</span></article>)}
    </section>
    <section className="workspace-section-grid">
      <article className="workspace-panel workspace-activity-panel"><div className="workspace-panel-heading"><div><p className="workspace-eyebrow">LATEST</p><h2>Recent activity</h2></div><Clock3 size={19} /></div><div className="workspace-empty"><span className="workspace-empty-icon"><Activity size={20} /></span><h3>Your activity will show up here</h3><p>When practice sessions and QA tasks are connected, this space will give you a clear view of your progress.</p><Link href="/playground">Start with a practice app <ArrowRight size={15} /></Link></div></article>
      <article className="workspace-panel workspace-next-panel"><p className="workspace-eyebrow">GET STARTED</p><h2>Build your testing instincts.</h2><p>Explore a fictional application and practice noticing how real product flows behave.</p><Link className="workspace-text-link" href="/playground">Choose a practice app <ArrowRight size={16} /></Link><div className="workspace-panel-divider" /><div className="workspace-next-row"><span className="workspace-next-icon"><Bug size={17} /></span><span><strong>Report and organize findings</strong><small>QA workspace tools are planned next.</small></span></div></article>
    </section>
    <p className="workspace-data-note">Dashboard metrics appear once QA activity is connected. No activity or progress is being simulated.</p>
  </div>;
}
