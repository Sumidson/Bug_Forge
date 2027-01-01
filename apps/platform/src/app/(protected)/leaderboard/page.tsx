import type { Metadata } from "next";
import Link from "next/link";
import { Award, Medal, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { practiceApps } from "@/lib/workspace/practice-apps";

export const metadata: Metadata = { title: "Leaderboard" };
type Search = { period?: string; app?: string };
type Entry = { user_id: string; full_name: string; avatar_url: string | null; total_points: number; verified_bugs: number; user_rank: number };
const periods = ["all", "weekly", "monthly"] as const;
const periodName: Record<string, string> = { all: "All time", weekly: "This week", monthly: "This month" };

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<Search> }) {
  const filters = await searchParams;
  const period = periods.includes(filters.period as (typeof periods)[number]) ? filters.period! : "all";
  const app = ["shopflow", "tripdesk", "findesk"].includes(filters.app ?? "") ? filters.app! : null;
  const supabase = await createClient();
  const { data: { user } } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  const [leaderboard, personal] = supabase && user ? await Promise.all([
    supabase.rpc("qa_get_leaderboard", { p_period: period, p_app_code: app, p_limit: 100 }),
    supabase.rpc("qa_get_my_stats", { p_period: period, p_app_code: app }),
  ]) : [{ data: null, error: { message: "Sign in to view leaderboard." } }, { data: null, error: null }];
  const rows = (leaderboard.data ?? []) as Entry[];
  const mine = (personal.data?.[0] ?? null) as { total_points: number; verified_bugs: number; user_rank: number } | null;
  const error = leaderboard.error;

  return <div className="workspace-page">
    <div className="workspace-page-heading"><div><p className="workspace-eyebrow">COMMUNITY</p><h1>Leaderboard</h1><p className="workspace-subtitle">Verified findings earn points from the private scoring rules.</p></div><Trophy size={22}/></div>
    <form className="qa-filter-bar" action="/leaderboard">
      <label className="qa-filter-label">Period<select name="period" defaultValue={period}>{periods.map((item) => <option key={item} value={item}>{periodName[item]}</option>)}</select></label>
      <label className="qa-filter-label">Application<select name="app" defaultValue={app ?? ""}><option value="">All applications</option>{practiceApps.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
      <button className="button button-outline button-small" type="submit">Apply</button>
    </form>
    {error ? <div className="qa-empty-state"><Trophy size={22}/><h2>Leaderboard unavailable</h2><p>Apply the Phase 4 migration and private catalogue seed, then reload.</p></div> : <>
      <section className="workspace-stats leaderboard-personal">
        <article className="workspace-stat-card"><div className="workspace-stat-top"><span>Your rank</span><Medal size={17}/></div><strong className="workspace-stat-value">{mine?.user_rank ? `#${mine.user_rank}` : "—"}</strong><span className="workspace-stat-note">{periodName[period]}{app ? ` · ${practiceApps.find((item) => item.code === app)?.name}` : " · all apps"}</span></article>
        <article className="workspace-stat-card"><div className="workspace-stat-top"><span>Your points</span><Award size={17}/></div><strong className="workspace-stat-value">{mine?.total_points ?? 0}</strong><span className="workspace-stat-note">Verified findings only</span></article>
        <article className="workspace-stat-card"><div className="workspace-stat-top"><span>Your verified bugs</span><Trophy size={17}/></div><strong className="workspace-stat-value">{mine?.verified_bugs ?? 0}</strong><span className="workspace-stat-note">{periodName[period]}</span></article>
      </section>
      {rows.length ? <div className="qa-record-list leaderboard-list">
        <div className="leaderboard-head"><span>Rank</span><span>Learner</span><span>Verified bugs</span><span>Points</span></div>
        {rows.map((row) => <div className={`leaderboard-row${row.user_id === user?.id ? " leaderboard-row-you" : ""}`} key={row.user_id}>
          <strong>#{row.user_rank}</strong><span className="leaderboard-person"><span className="leaderboard-avatar">{row.full_name.slice(0, 1).toUpperCase()}</span><span>{row.full_name}{row.user_id === user?.id && <small>You</small>}</span></span><span>{row.verified_bugs}</span><strong>{row.total_points}</strong>
        </div>)}
      </div> : <div className="qa-empty-state"><Trophy size={22}/><h2>No verified findings yet</h2><p>Submit a clear report from a practice app to earn your first points.</p><Link className="button button-outline" href="/playground">Explore practice apps</Link></div>}
    </>}
  </div>;
}
