import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ArrowRight, BookOpenCheck, Bug, ClipboardList, Clock3, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  const { data: profile } = supabase && user ? await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle() : { data: null };
  const metadataName = user?.user_metadata?.full_name;
  const name = profile?.full_name?.trim() || (typeof metadataName === "string" ? metadataName.trim() : "") || user?.email?.split("@")[0] || "there";
  const [bugs, accepted, cases, executions, passed, failed, recentBugs, recentCases, recentExecutions, openAssignments, completedAssignments, recentAssignments, recentFeedback] = supabase ? await Promise.all([
    supabase.from("bug_reports").select("id", { count: "exact", head: true }).neq("status", "draft"),
    supabase.from("bug_reports").select("id", { count: "exact", head: true }).in("status", ["accepted", "ready_for_retest", "closed"]),
    supabase.from("test_cases").select("id", { count: "exact", head: true }),
    supabase.from("test_executions").select("id", { count: "exact", head: true }).neq("status", "not_run"),
    supabase.from("test_executions").select("id", { count: "exact", head: true }).eq("status", "passed"),
    supabase.from("test_executions").select("id", { count: "exact", head: true }).eq("status", "failed"),
    supabase.from("bug_reports").select("id,title,status,updated_at").order("updated_at", { ascending: false }).limit(5),
    supabase.from("test_cases").select("id,case_key,title,updated_at").order("updated_at", { ascending: false }).limit(5),
    supabase.from("test_executions").select("id,status,created_at,test_case_id").order("created_at", { ascending: false }).limit(5),
    supabase.from("assignments").select("id", { count: "exact", head: true }).neq("status", "completed"),
    supabase.from("assignments").select("id", { count: "exact", head: true }).eq("status", "completed"),
    supabase.from("assignments").select("id,title,status,updated_at").order("updated_at", { ascending: false }).limit(3),
    supabase.from("qa_feedback").select("id,kind,provider,created_at").order("created_at", { ascending: false }).limit(1),
  ]) : [];
  const countFailed = [bugs, accepted, cases, executions, passed, failed].some((result) => result?.error);
  const assignmentFailed = Boolean(openAssignments?.error || completedAssignments?.error);
  const latestFeedback = recentFeedback?.data?.[0];
  const assignmentTotal = (openAssignments?.count ?? 0) + (completedAssignments?.count ?? 0);
  const assignmentProgress = assignmentTotal ? Math.round(((completedAssignments?.count ?? 0) / assignmentTotal) * 100) : 0;
  const activity = [
    ...(recentBugs?.data ?? []).map((item) => ({ id: `bug-${item.id}`, title: item.title, detail: `Bug report · ${item.status.replaceAll("_", " ")}`, date: item.updated_at, href: `/bug-reports/${item.id}` })),
    ...(recentCases?.data ?? []).map((item) => ({ id: `case-${item.id}`, title: item.title, detail: `Test case · ${item.case_key}`, date: item.updated_at, href: `/test-cases/${item.id}` })),
    ...(recentExecutions?.data ?? []).map((item) => ({ id: `run-${item.id}`, title: `Test execution ${item.status.replaceAll("_", " ")}`, detail: "Execution recorded", date: item.created_at, href: `/test-cases/${item.test_case_id}` })),
    ...(recentAssignments?.data ?? []).map((item) => ({ id: `assignment-${item.id}`, title: item.title, detail: `Assignment · ${item.status.replaceAll("_", " ")}`, date: item.updated_at, href: `/assignments/${item.id}` })),
  ].sort((a, b) => new Date(b.date).valueOf() - new Date(a.date).valueOf()).slice(0, 6);
  const stats = [
    { label: "Bugs reported", icon: Bug, value: bugs?.count },
    { label: "Verified bugs", icon: Sparkles, value: accepted?.count },
    { label: "Test cases created", icon: BookOpenCheck, value: cases?.count },
    { label: "Executions completed", icon: Activity, value: executions?.count },
    { label: "Passed executions", icon: ClipboardList, value: passed?.count },
    { label: "Failed executions", icon: Bug, value: failed?.count },
  ];
  return <div className="workspace-page">
    <div className="workspace-page-heading"><div><p className="workspace-eyebrow">YOUR QA PRACTICE</p><h1>Welcome back, {name}.</h1><p className="workspace-subtitle">Your learning workspace, ready when you are.</p></div><Link href="/playground" className="button"><Activity size={16} /> Explore practice apps <ArrowRight size={16} /></Link></div>
    <section className="workspace-stats" aria-label="QA activity summary">
      {stats.map(({ label, icon: Icon, value }) => <article className="workspace-stat-card" key={label}><div className="workspace-stat-top"><span>{label}</span><Icon size={17} /></div><strong className={countFailed ? "workspace-stat-unavailable" : "workspace-stat-value"}>{countFailed ? "Unavailable" : value ?? 0}</strong><span className="workspace-stat-note">{countFailed ? "Check workspace database setup" : "From your QA workspace records"}</span></article>)}
      <article className="workspace-stat-card"><div className="workspace-stat-top"><span>Open assignments</span><ClipboardList size={17} /></div><strong className={assignmentFailed ? "workspace-stat-unavailable" : "workspace-stat-value"}>{assignmentFailed ? "Unavailable" : openAssignments?.count ?? 0}</strong><span className="workspace-stat-note">{assignmentFailed ? "Apply the Virtual QA Lead migration" : "Assigned to your learning path"}</span></article>
      <article className="workspace-stat-card"><div className="workspace-stat-top"><span>Assignments completed</span><ClipboardList size={17} /></div><strong className={assignmentFailed ? "workspace-stat-unavailable" : "workspace-stat-value"}>{assignmentFailed ? "Unavailable" : completedAssignments?.count ?? 0}</strong><span className="workspace-stat-note">{assignmentFailed ? "Apply the Virtual QA Lead migration" : "QA review status from your assignments"}</span></article>
      <article className="workspace-stat-card"><div className="workspace-stat-top"><span>Learning progress</span><Sparkles size={17} /></div><strong className={assignmentFailed ? "workspace-stat-unavailable" : "workspace-stat-value"}>{assignmentFailed ? "Unavailable" : assignmentProgress + "%"}</strong><span className="workspace-stat-note">{assignmentFailed ? "Apply the Virtual QA Lead migration" : (completedAssignments?.count ?? 0) + " of " + assignmentTotal + " assignments reviewed complete"}</span></article>
      <article className="workspace-stat-card"><div className="workspace-stat-top"><span>QA score</span><Sparkles size={17} /></div><strong className="workspace-stat-unavailable">Not available yet</strong><span className="workspace-stat-note">Scoring isn’t implemented</span></article>
    </section>
    <section className="workspace-section-grid">
      <article className="workspace-panel workspace-activity-panel"><div className="workspace-panel-heading"><div><p className="workspace-eyebrow">LATEST</p><h2>Recent activity</h2></div><Clock3 size={19} /></div>{countFailed ? <div className="workspace-empty"><span className="workspace-empty-icon"><Activity size={20} /></span><h3>Activity is unavailable</h3><p>Check that the QA workspace migration completed successfully.</p></div> : activity.length ? <div className="workspace-activity-list">{activity.map((item) => <Link href={item.href} className="workspace-activity-row" key={item.id}><span className="workspace-activity-dot" /><span><strong>{item.title}</strong><small>{item.detail}</small></span><time>{new Date(item.date).toLocaleDateString()}</time><ArrowRight size={14} /></Link>)}</div> : <div className="workspace-empty"><span className="workspace-empty-icon"><Activity size={20} /></span><h3>Your activity will show up here</h3><p>Reports, cases, and executions you create will appear here.</p><Link href="/playground">Start with a practice app <ArrowRight size={15} /></Link></div>}</article>
      <article className="workspace-panel workspace-next-panel"><p className="workspace-eyebrow">GET STARTED</p><h2>Build your testing instincts.</h2><p>Explore a fictional application, capture findings, and design repeatable checks.</p><Link className="workspace-text-link" href="/playground">Choose a practice app <ArrowRight size={16} /></Link><div className="workspace-panel-divider" /><div className="workspace-next-row"><span className="workspace-next-icon"><Bug size={17} /></span><span><strong>Keep your QA work connected</strong><small>Reports and test cases show up here.</small></span></div></article>
    </section>
    <section className="workspace-panel qa-dashboard-mentor"><div><p className="workspace-eyebrow">VIRTUAL QA LEAD</p><h2>{latestFeedback ? "Your latest writing feedback is ready" : "Get guidance as you practice"}</h2><p>{latestFeedback ? `Latest review: ${latestFeedback.kind.replaceAll("_", " ")} · ${latestFeedback.provider === "rules" ? "rule-based" : "Gemini"} feedback.` : "Ask a testing question or request writing feedback on your report or test case."}</p></div><Link href="/qa-lead" className="button button-outline"><Sparkles size={15}/>Open QA Lead <ArrowRight size={15}/></Link></section>
    <p className="workspace-data-note">Assignment completion reflects saved QA review status. Feedback quality scores are not leaderboard points.</p>
  </div>;
}
