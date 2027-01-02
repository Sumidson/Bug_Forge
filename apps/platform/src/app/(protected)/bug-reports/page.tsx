import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownUp, ArrowRight, Bug, Plus, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { practiceApps } from "@/lib/workspace/practice-apps";

export const metadata: Metadata = { title: "Bug reports" };
const states = ["draft", "submitted", "under_review", "accepted", "duplicate", "revision_required", "rejected", "ready_for_retest", "closed", "reopened"];
const stateLabel: Record<string, string> = { under_review: "Under review", ready_for_retest: "Ready for retest", revision_required: "Revision required" };

export default async function BugReportsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; app?: string; order?: string }> }) {
  const filters = await searchParams;
  const supabase = await createClient();
  const queryText = (filters.q ?? "").trim().slice(0, 120);
  let query = supabase!.from("bug_reports").select("id,title,app_code,app_version,module,severity,priority,status,created_at,updated_at");
  if (queryText) query = query.ilike("title", `%${queryText}%`);
  if (states.includes(filters.status ?? "")) query = query.eq("status", filters.status!);
  if (["shopflow", "tripdesk", "findesk"].includes(filters.app ?? "")) query = query.eq("app_code", filters.app!);
  query = filters.order === "oldest" ? query.order("updated_at", { ascending: true }) : query.order("updated_at", { ascending: false });
  const { data: reports, error } = await query.limit(100);
  return <div className="workspace-page"><div className="workspace-page-heading"><div><p className="workspace-eyebrow">DEFECT MANAGEMENT</p><h1>Bug reports</h1><p className="workspace-subtitle">Write clear, reproducible findings from your practice.</p></div><Link href="/bug-reports/new" className="button"><Plus size={16} /> New report</Link></div>
    <form className="qa-filter-bar" action="/bug-reports"><label className="qa-search"><Search size={16} /><input name="q" type="search" placeholder="Search report titles" defaultValue={queryText} aria-label="Search report titles" /></label><label className="qa-filter-label">Status<select name="status" defaultValue={filters.status ?? ""}><option value="">All statuses</option>{states.map((status) => <option key={status} value={status}>{stateLabel[status] || status.replaceAll("_", " ")}</option>)}</select></label><label className="qa-filter-label">Application<select name="app" defaultValue={filters.app ?? ""}><option value="">All apps</option>{practiceApps.map((app) => <option key={app.code} value={app.code}>{app.name}</option>)}</select></label><label className="qa-filter-label">Sort<select name="order" defaultValue={filters.order ?? "newest"}><option value="newest">Recently updated</option><option value="oldest">Oldest updated</option></select></label><button className="button button-outline button-small" type="submit"><ArrowDownUp size={14} /> Apply</button></form>
    {error ? <div className="qa-empty-state"><Bug size={22} /><h2>Reports aren’t available</h2><p>Check that the QA workspace migration has been applied in Supabase.</p></div> : reports?.length ? <div className="qa-record-list">{reports.map((report) => <Link href={`/bug-reports/${report.id}`} className="qa-record-row" key={report.id}><span className="qa-record-icon"><Bug size={17} /></span><span className="qa-record-main"><strong>{report.title}</strong><small>{practiceApps.find((app) => app.code === report.app_code)?.name} · {report.module} · v{report.app_version}</small></span><span className={`qa-severity qa-record-severity qa-severity-${report.severity.toLowerCase()}`}>{report.severity}</span><span className={`qa-status qa-status-${report.status}`}>{stateLabel[report.status] || report.status.replaceAll("_", " ")}</span><span className="qa-record-date">{new Date(report.updated_at).toLocaleDateString()}</span><ArrowRight size={15} className="qa-record-arrow" /></Link>)}</div> : <div className="qa-empty-state"><span className="workspace-empty-icon"><Bug size={20} /></span><h2>{queryText || filters.status || filters.app ? "No matching reports" : "No bug reports yet"}</h2><p>{queryText || filters.status || filters.app ? "Adjust your filters or search phrase." : "Capture a reproducible observation from one of the practice apps."}</p>{!queryText && !filters.status && !filters.app && <Link className="button button-outline" href="/bug-reports/new"><Plus size={15} /> Create a report</Link>}</div>}
  </div>;
}
