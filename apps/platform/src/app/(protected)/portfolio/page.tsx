import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Bug, ClipboardCheck, FlaskConical, Trophy } from "lucide-react";
import { PortfolioManager } from "@/components/workspace/portfolio-manager";
import { createClient } from "@/lib/supabase/server";
import { practiceApps } from "@/lib/workspace/practice-apps";

export const metadata: Metadata = { title: "QA portfolio" };
type Portfolio = { display_name: string; skills: string[]; stats: Record<string, number | string[]>; featured_bug_reports: Array<{ id: string }>; featured_test_cases: Array<{ id: string }> };
type Candidate = { id: string; title: string; app_code: string; module: string; severity?: string; test_type?: string };

export default async function PortfolioPage() {
  const supabase = await createClient();
  const { data: { user } } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  if (!supabase || !user) return <div className="workspace-page"><h1>Portfolio unavailable</h1><p>Sign in and confirm the BF-15 migration has been applied.</p></div>;
  const [settingsResult, portfolioResult, reportsResult, casesResult] = await Promise.all([
    supabase.rpc("qa_get_my_portfolio_settings"),
    supabase.rpc("qa_get_my_portfolio"),
    supabase.from("bug_reports").select("id,title,app_code,module,severity").eq("user_id", user.id).eq("validation_outcome", "verified").order("created_at", { ascending: false }).limit(50),
    supabase.from("test_cases").select("id,title,app_code,module,test_type").eq("user_id", user.id).eq("status", "ready").order("updated_at", { ascending: false }).limit(50),
  ]);
  const settings = settingsResult.data as { slug?: string; is_public?: boolean } | null;
  const portfolio = portfolioResult.data as Portfolio | null;
  const reports = (reportsResult.data ?? []) as Candidate[];
  const cases = (casesResult.data ?? []) as Candidate[];
  const apps = Object.fromEntries(practiceApps.map((app) => [app.code, app.name]));
  const appNames = ((portfolio?.stats.applications_tested as string[] | undefined) ?? []).map((code) => apps[code] ?? code);
  const statCards = [
    ["Verified defects", portfolio?.stats.verified_defects ?? 0, Bug],
    ["Test cases written", portfolio?.stats.test_cases_written ?? 0, ClipboardCheck],
    ["Test cases executed", portfolio?.stats.test_cases_executed ?? 0, FlaskConical],
    ["Completed assignments", portfolio?.stats.completed_assignments ?? 0, BriefcaseBusiness],
    ["Points", portfolio?.stats.points ?? 0, Trophy],
  ] as const;

  return <div className="workspace-page"><div className="workspace-page-heading"><div><p className="workspace-eyebrow">YOUR QA STORY</p><h1>QA portfolio</h1><p className="workspace-subtitle">A shareable summary of your real BugForge practice and demonstrated skills.</p></div><Link className="button button-outline" href="/dashboard">Back to dashboard <ArrowRight size={15} /></Link></div>
    {settingsResult.error || portfolioResult.error ? <div className="workspace-inline-notice"><p>Portfolio data is unavailable. Apply <code>20270101000200_shareable_qa_portfolio.sql</code> in Supabase, then reload.</p></div> : <>
      <section className="workspace-stats portfolio-stats" aria-label="Portfolio statistics">{statCards.map(([label, value, Icon]) => <article className="workspace-stat-card" key={label}><div className="workspace-stat-top"><span>{label}</span><Icon size={17} /></div><strong className="workspace-stat-value">{Number(value).toLocaleString()}</strong><span className="workspace-stat-note">From your saved QA activity</span></article>)}</section>
      <section className="workspace-panel portfolio-overview"><div><p className="workspace-eyebrow">DEMONSTRATED SKILLS</p><h2>{portfolio?.skills.length ? portfolio.skills.join(" · ") : "Skills appear as you record QA work"}</h2><p>Skills are derived from verified reports, test cases, executions, retests, regressions, and completed assignments.</p></div><div className="portfolio-overview-meta"><span><strong>Rank</strong>{Number(portfolio?.stats.leaderboard_rank) > 0 ? `#${portfolio?.stats.leaderboard_rank}` : "Not ranked"}</span><span><strong>Applications</strong>{appNames.length ? appNames.join(", ") : "None yet"}</span><span><strong>Retests</strong>{portfolio?.stats.retests_passed ?? 0} passed · {portfolio?.stats.retests_failed ?? 0} failed</span><span><strong>Regression runs</strong>{portfolio?.stats.regressions_passed ?? 0} passed · {portfolio?.stats.regressions_failed ?? 0} failed</span></div></section>
      <PortfolioManager initialSlug={settings?.slug ?? ""} initialPublic={settings?.is_public ?? false} initialFeaturedReports={(portfolio?.featured_bug_reports ?? []).map((item) => item.id)} initialFeaturedCases={(portfolio?.featured_test_cases ?? []).map((item) => item.id)} reports={reports.map((item) => ({ id: item.id, title: item.title, app_code: item.app_code, module: item.module, detail: item.severity ?? "Verified" }))} cases={cases.map((item) => ({ id: item.id, title: item.title, app_code: item.app_code, module: item.module, detail: item.test_type ?? "Test case" }))} applications={apps} />
    </>}
  </div>;
}
