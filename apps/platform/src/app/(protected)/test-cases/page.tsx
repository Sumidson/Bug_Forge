import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, Plus, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { practiceApps } from "@/lib/workspace/practice-apps";

export const metadata: Metadata = { title: "Test cases" };

export default async function TestCasesPage({ searchParams }: { searchParams: Promise<{ q?: string; app?: string; module?: string; order?: string }> }) {
  const filters = await searchParams;
  const supabase = await createClient();
  const search = (filters.q ?? "").trim().slice(0, 120);
  let query = supabase!.from("test_cases").select("id,case_key,title,app_code,app_version,module,test_type,priority,status,updated_at");
  if (search) query = query.ilike("title", `%${search}%`);
  if (["shopflow", "tripdesk", "findesk"].includes(filters.app ?? "")) query = query.eq("app_code", filters.app!);
  if (filters.module && filters.module.length <= 100) query = query.eq("module", filters.module);
  query = filters.order === "oldest" ? query.order("updated_at", { ascending: true }) : query.order("updated_at", { ascending: false });
  const [{ data: cases, error }, { data: moduleRows }] = await Promise.all([query.limit(100), supabase!.from("test_cases").select("module").order("module").limit(100)]);
  const modules = [...new Set((moduleRows ?? []).map((row) => row.module))];
  return <div className="workspace-page"><div className="workspace-page-heading"><div><p className="workspace-eyebrow">TEST DESIGN & EXECUTION</p><h1>Test cases</h1><p className="workspace-subtitle">Create repeatable checks, then keep each execution in its history.</p></div><Link href="/test-cases/new" className="button"><Plus size={16} /> New test case</Link></div>
    <form className="qa-filter-bar" action="/test-cases"><label className="qa-search"><Search size={16} /><input type="search" name="q" defaultValue={search} placeholder="Search test case titles" aria-label="Search test case titles" /></label><label className="qa-filter-label">Application<select name="app" defaultValue={filters.app ?? ""}><option value="">All apps</option>{practiceApps.map((app) => <option key={app.code} value={app.code}>{app.name}</option>)}</select></label><label className="qa-filter-label">Module<select name="module" defaultValue={filters.module ?? ""}><option value="">All modules</option>{modules.map((module) => <option value={module} key={module}>{module}</option>)}</select></label><label className="qa-filter-label">Sort<select name="order" defaultValue={filters.order ?? "newest"}><option value="newest">Recently updated</option><option value="oldest">Oldest updated</option></select></label><button className="button button-outline button-small" type="submit">Apply filters</button></form>
    {error ? <div className="qa-empty-state"><BookOpenCheck size={22} /><h2>Test cases aren’t available</h2><p>Check that the QA workspace migration has been applied in Supabase.</p></div> : cases?.length ? <div className="qa-record-list">{cases.map((item) => <Link href={`/test-cases/${item.id}`} className="qa-record-row" key={item.id}><span className="qa-record-icon"><BookOpenCheck size={17} /></span><span className="qa-record-main"><strong>{item.title}</strong><small>{item.case_key} · {practiceApps.find((app) => app.code === item.app_code)?.name} · {item.module} · {item.test_type}</small></span><span className={`qa-status qa-status-${item.status}`}>{item.status}</span><span className="qa-record-date">{item.priority} priority</span><ArrowRight size={15} className="qa-record-arrow" /></Link>)}</div> : <div className="qa-empty-state"><span className="workspace-empty-icon"><BookOpenCheck size={20} /></span><h2>{search || filters.app ? "No matching test cases" : "No test cases yet"}</h2><p>{search || filters.app ? "Try a different search or application." : "Create a clear scenario with ordered actions and expected results."}</p>{!search && !filters.app && <Link className="button button-outline" href="/test-cases/new"><Plus size={15} /> Create a test case</Link>}</div>}
  </div>;
}
