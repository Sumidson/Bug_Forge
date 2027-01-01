import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowUpRight, Award, BookOpenCheck, BriefcaseBusiness, Bug, FlaskConical, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { practiceApps } from "@/lib/workspace/practice-apps";

type Portfolio = {
  slug: string; display_name: string; experience: string | null; github_url: string | null; linkedin_url: string | null;
  skills: string[]; stats: Record<string, number | string[]>;
  featured_bug_reports: Array<{ id: string; title: string; app_code: string; module: string; category: string; severity: string; points: number; created_at: string }>;
  featured_test_cases: Array<{ id: string; case_key: string; title: string; app_code: string; module: string; test_type: string; priority: string }>;
};

async function readPortfolio(slug: string) {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("qa_get_public_portfolio", { p_slug: slug });
  return error ? null : data as Portfolio | null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const portfolio = await readPortfolio(slug);
  return { title: portfolio ? `${portfolio.display_name} · QA Portfolio` : "QA Portfolio", description: portfolio ? `QA practice portfolio for ${portfolio.display_name} on BugForge.` : "Shareable BugForge QA portfolio." };
}

export default async function PublicPortfolioPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const portfolio = await readPortfolio(slug);
  if (!portfolio) notFound();
  const apps = Object.fromEntries(practiceApps.map((app) => [app.code, app.name]));
  const tested = (Array.isArray(portfolio.stats.applications_tested) ? portfolio.stats.applications_tested : []).map((code) => apps[String(code)] ?? code);
  const stats = [
    ["Verified defects", portfolio.stats.verified_defects, Bug], ["Test cases written", portfolio.stats.test_cases_written, BookOpenCheck],
    ["Test cases executed", portfolio.stats.test_cases_executed, FlaskConical], ["Completed assignments", portfolio.stats.completed_assignments, BriefcaseBusiness],
    ["Points", portfolio.stats.points, Trophy], ["Leaderboard rank", Number(portfolio.stats.leaderboard_rank) > 0 ? `#${portfolio.stats.leaderboard_rank}` : "Unranked", Award],
  ] as const;
  return <div className="public-portfolio-shell"><section className="public-portfolio-hero"><p className="workspace-eyebrow">BUGFORGE QA PORTFOLIO</p><h1>{portfolio.display_name}</h1><p>A record of demonstrated software testing practice.</p>{portfolio.experience && <span className="qa-ai-chip">{portfolio.experience === "some" ? "Some experience" : portfolio.experience.charAt(0).toUpperCase() + portfolio.experience.slice(1)}</span>}<div className="public-portfolio-links">{portfolio.github_url && <a href={portfolio.github_url} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={14} /></a>}{portfolio.linkedin_url && <a href={portfolio.linkedin_url} target="_blank" rel="noreferrer">LinkedIn <ArrowUpRight size={14} /></a>}</div></section>
    <section className="public-portfolio-stats" aria-label="QA statistics">{stats.map(([label, value, Icon]) => <article className="workspace-stat-card" key={label}><div className="workspace-stat-top"><span>{label}</span><Icon size={17} /></div><strong className="workspace-stat-value">{typeof value === "number" ? value.toLocaleString() : value}</strong></article>)}</section>
    <section className="workspace-panel public-portfolio-panel"><div className="workspace-panel-heading"><div><p className="workspace-eyebrow">DEMONSTRATED SKILLS</p><h2>Skills supported by activity</h2></div></div>{portfolio.skills.length ? <div className="portfolio-skill-list">{portfolio.skills.map((skill) => <span className="qa-ai-chip" key={skill}>{skill}</span>)}</div> : <p className="workspace-data-note">No activity-based skills have been recorded yet.</p>}<div className="portfolio-overview-meta"><span><strong>Applications tested</strong>{tested.length ? tested.join(", ") : "None recorded"}</span><span><strong>Retest results</strong>{portfolio.stats.retests_passed} passed · {portfolio.stats.retests_failed} failed · {portfolio.stats.retests_blocked} blocked</span><span><strong>Regression results</strong>{portfolio.stats.regressions_passed} passed · {portfolio.stats.regressions_failed} failed · {portfolio.stats.regressions_blocked} blocked</span><span><strong>Assignments completed</strong>{portfolio.stats.completed_assignments}</span></div></section>
    <section className="workspace-panel public-portfolio-panel"><div className="workspace-panel-heading"><div><p className="workspace-eyebrow">SELECTED WORK</p><h2>Verified bug reports</h2></div></div>{portfolio.featured_bug_reports.length ? <div className="portfolio-public-list">{portfolio.featured_bug_reports.map((item) => <article className="portfolio-public-item" key={item.id}><span className="qa-status qa-status-verified">Verified</span><h3>{item.title}</h3><p>{apps[item.app_code] ?? item.app_code} · {item.module} · {item.category} · {item.severity} · {item.points} points</p></article>)}</div> : <p className="workspace-data-note">No verified bug reports selected.</p>}</section>
    <section className="workspace-panel public-portfolio-panel"><div className="workspace-panel-heading"><div><p className="workspace-eyebrow">TEST DESIGN</p><h2>Selected test cases</h2></div></div>{portfolio.featured_test_cases.length ? <div className="portfolio-public-list">{portfolio.featured_test_cases.map((item) => <article className="portfolio-public-item" key={item.id}><span className="qa-status qa-status-completed">{item.case_key}</span><h3>{item.title}</h3><p>{apps[item.app_code] ?? item.app_code} · {item.module} · {item.test_type} · {item.priority} priority</p></article>)}</div> : <p className="workspace-data-note">No test cases selected.</p>}</section>
    <p className="workspace-data-note public-portfolio-footnote">Portfolio statistics are generated from BugForge activity. Account email, private report descriptions, attachments, and defect catalogue answers are not displayed.</p></div>;
}
