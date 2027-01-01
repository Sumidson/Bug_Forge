import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bug, CheckCircle2, Clock3, RotateCcw } from "lucide-react";
import { RegressionActions, RetestActions } from "@/components/workspace/workflow-actions";
import { createClient } from "@/lib/supabase/server";
import { practiceApps } from "@/lib/workspace/practice-apps";

export const metadata: Metadata = { title: "Retesting and regression" };
type Retest = { id: string; report_id: string; title: string; app_code: string; module: string; release_id: string; release_version: string; status: string; updated_at: string };
type Regression = { id: string; report_id: string; title: string; app_code: string; module: string; test_case_id: string | null; test_case_title: string | null; case_key: string | null; status: string; latest_result: string | null; created_at: string };
type Release = { id: string; app_code: string; release_version: string; source_version: string; challenge_id: string; created_at: string; fix_count: number };

export default async function RetestingPage() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const [{ data: retests, error: retestError }, { data: regressions, error: regressionError }, { data: releases, error: releaseError }] = await Promise.all([
    supabase.rpc("qa_get_retest_assignments"),
    supabase.rpc("qa_get_regression_assignments"),
    supabase.rpc("qa_get_release_history"),
  ]);
  const regressionRows = (regressions ?? []) as Regression[];
  const moduleKeys = [...new Set(regressionRows.filter((row) => !row.test_case_id).map((row) => `${row.app_code}:${row.module}`))];
  const caseResults = await Promise.all(moduleKeys.map(async (key) => {
    const [app, ...moduleParts] = key.split(":");
    const moduleName = moduleParts.join(":");
    const { data } = await supabase.from("test_cases").select("id,case_key,title").eq("user_id", user.id).eq("app_code", app).eq("module", moduleName).order("updated_at", { ascending: false }).limit(30);
    return [key, data ?? []] as const;
  }));
  const casesByModule = new Map(caseResults);
  const retestRows = (retests ?? []) as Retest[];
  const releaseRows = (releases ?? []) as Release[];
  const failure = retestError || regressionError || releaseError;

  return <div className="workspace-page">
    <div className="workspace-page-heading"><div><p className="workspace-eyebrow">RELEASE VERIFICATION</p><h1>Retesting & regression</h1><p className="workspace-subtitle">Track simulated fixes, retest your verified finding, and record checks in the affected module.</p></div><Link href="/qa-lead" className="button button-outline"><CheckCircle2 size={16} />Open Virtual QA Lead</Link></div>
    <div className="qa-disclosure"><RotateCcw size={16} />Fix and test outcomes are saved by your account and tied to the original report. AI feedback does not change workflow status.</div>
    {failure ? <div className="workspace-inline-notice"><p>Release workflow data is unavailable. Apply <code>20261231000700_simulated_developer_retesting.sql</code> and <code>20261231000800_release_handoffs.sql</code> in Supabase, then reload.</p></div> : <>
      <section className="workspace-panel"><div className="workspace-panel-heading"><div><p className="workspace-eyebrow">RETEST QUEUE</p><h2>{retestRows.length ? "Fixed reports awaiting a result" : "No retests assigned yet"}</h2></div><Clock3 size={18} /></div>{retestRows.length ? <div className="workflow-list">{retestRows.map((item) => { const app = practiceApps.find((candidate) => candidate.code === item.app_code); return <article className="workflow-card" key={item.id}><div><span className={`qa-status qa-status-${item.status}`}>{item.status.replaceAll("_", " ")}</span><p className="workspace-eyebrow">{app?.name} · {item.module} · Release {item.release_version}</p><h3><Link href={`/bug-reports/${item.report_id}`}>{item.title}</Link></h3><p>Retest the original finding against this learner release. Record Pass, Fail, or Blocked with notes.</p><a className="qa-inline-link" href={`/api/releases/${item.release_id}/launch`} target="_blank" rel="noreferrer">Open authorized {app?.name} release <ArrowRight size={14} /></a></div><RetestActions id={item.id} status={item.status} /></article>; })}</div> : <p className="workspace-data-note">Verified reports enter this queue after the simulated developer marks a fix ready.</p>}</section>
      <section className="workspace-panel"><div className="workspace-panel-heading"><div><p className="workspace-eyebrow">APPLICATION RELEASE HISTORY</p><h2>Current and fixed versions</h2></div><RotateCcw size={18} /></div><div className="workflow-list">{practiceApps.map((app) => { const latest = releaseRows.find((release) => release.app_code === app.code); return <article className="workflow-card" key={app.code}><div><p className="workspace-eyebrow">{app.name}</p><h3>{latest ? `Current assigned release ${latest.release_version}` : `Buggy baseline ${app.version}`}</h3><p>{latest ? `Based on ${latest.source_version}; ${latest.fix_count} deterministic fix${latest.fix_count === 1 ? "" : "es"} recorded. Released ${new Date(latest.created_at).toLocaleDateString("en-US", { timeZone: "UTC" })}.` : "No simulated fix has been issued to your account. The original buggy release remains active."}</p>{latest && <a className="qa-inline-link" href={`/api/releases/${latest.id}/launch`} target="_blank" rel="noreferrer">Launch your authorized release <ArrowRight size={14} /></a>}</div></article>; })}</div>{releaseRows.length > 0 && <div className="workflow-list" aria-label="All assigned application releases">{releaseRows.map((release) => { const app = practiceApps.find((candidate) => candidate.code === release.app_code); return <article className="workflow-card" key={release.id}><div><p className="workspace-eyebrow">{app?.name ?? release.app_code} · {new Date(release.created_at).toLocaleDateString("en-US", { timeZone: "UTC" })}</p><h3>Release {release.release_version}</h3><p>From {release.source_version}; {release.fix_count} deterministic fix{release.fix_count === 1 ? "" : "es"} for this challenge.</p><a className="qa-inline-link" href={`/api/releases/${release.id}/launch`} target="_blank" rel="noreferrer">Launch this authorized release <ArrowRight size={14} /></a></div></article>; })}</div>}</section>
      <section className="workspace-panel"><div className="workspace-panel-heading"><div><p className="workspace-eyebrow">REGRESSION QUEUE</p><h2>Related module checks</h2></div><Bug size={18} /></div>{regressionRows.length ? <div className="workflow-list">{regressionRows.map((item) => { const app = practiceApps.find((candidate) => candidate.code === item.app_code); const cases = casesByModule.get(`${item.app_code}:${item.module}`) ?? []; return <article className="workflow-card" key={item.id}><div><span className={`qa-status qa-status-${item.status}`}>{item.latest_result ? item.latest_result.replaceAll("_", " ") : item.status.replaceAll("_", " ")}</span><p className="workspace-eyebrow">{app?.name} · {item.module}</p><h3>{item.case_key ? `${item.case_key} · ${item.test_case_title}` : item.title}</h3><p>Check your existing case in the affected module. A failed run can link a new report.</p>{!item.test_case_id && <Link className="qa-inline-link" href={`/test-cases/new?app=${item.app_code}&module=${encodeURIComponent(item.module)}&version=2.0.0`}>Create a related test case <ArrowRight size={14} /></Link>}</div><RegressionActions id={item.id} testCaseId={item.test_case_id} cases={cases} latestResult={item.latest_result} /></article>; })}</div> : <p className="workspace-data-note">Regression assignments appear with a ready-for-retest release. They use your test cases in the affected app module.</p>}</section>
      <section className="workspace-panel"><div className="workspace-panel-heading"><div><p className="workspace-eyebrow">REPORT A REGRESSION</p><h2>Found a new issue?</h2></div><Bug size={18} /></div><p className="workspace-subtitle">Report newly discovered behavior against the fixed release. The usual deterministic validator and review queue still apply.</p>{regressionRows.slice(0, 5).map((item) => <Link className="qa-inline-link" key={item.id} href={`/bug-reports/new?app=${item.app_code}&version=2.0.0&module=${encodeURIComponent(item.module)}`}>Report a {item.module} regression in {practiceApps.find((app) => app.code === item.app_code)?.name} <ArrowRight size={14}/></Link>)}</section>
    </>}
  </div>;
}
