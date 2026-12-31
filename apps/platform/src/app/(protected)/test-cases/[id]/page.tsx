import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, BookOpenCheck, FileImage, Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { practiceApps } from "@/lib/workspace/practice-apps";
import { TestExecutionForm } from "@/components/workspace/test-execution-form";
import { FeedbackPanel } from "@/components/workspace/feedback-panel";

export const metadata: Metadata = { title: "Test case details" };

export default async function TestCaseDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  if (!supabase) return null;
  const { id } = await params;
  const [{ data: item, error }, { data: steps }, { data: executions }, { data: bugs }] = await Promise.all([
    supabase.from("test_cases").select("id,case_key,title,app_code,app_version,module,scenario,test_type,priority,preconditions,test_data,postconditions,status,created_at,updated_at").eq("id", id).maybeSingle(),
    supabase.from("test_case_steps").select("id,step_order,action,expected_result").eq("test_case_id", id).order("step_order"),
    supabase.from("test_executions").select("id,status,actual_result,browser_device,bug_report_id,created_at").eq("test_case_id", id).order("created_at", { ascending: false }).limit(50),
    supabase.from("bug_reports").select("id,title").neq("status", "closed").order("updated_at", { ascending: false }).limit(50),
  ]);
  if (error) return <div className="workspace-inline-notice"><p>Test case data is unavailable. Apply the QA workspace migration and reload.</p></div>;
  if (!item) notFound();
  const executionIds = (executions ?? []).map((execution) => execution.id);
  const { data: attachments } = executionIds.length ? await supabase.from("test_execution_attachments").select("id,test_execution_id,file_name,byte_size").in("test_execution_id", executionIds) : { data: [] };
  const app = practiceApps.find((candidate) => candidate.code === item.app_code);
  return <div className="workspace-page"><div className="workspace-page-heading"><div><Link className="qa-back-link" href="/test-cases"><ArrowLeft size={15} /> All test cases</Link><p className="workspace-eyebrow">{item.case_key} · {app?.name} v{item.app_version}</p><h1>{item.title}</h1><p className="workspace-subtitle">{item.module} · {item.test_type} · {item.priority} priority</p></div><div className="qa-detail-actions"><Link className="button button-outline" href={`/test-cases/${id}/edit`}><Pencil size={15} /> Edit case</Link><Link className="button button-outline" href={`/bug-reports/new?app=${item.app_code}&version=${item.app_version}`}><ArrowUpRight size={15} /> Report a bug</Link></div></div>
    <div className="qa-detail-layout"><section className="qa-detail-card"><div className="qa-detail-badges"><span className={`qa-status qa-status-${item.status}`}>{item.status}</span><span>{item.test_type}</span><span>{item.priority} priority</span></div><dl className="qa-detail-fields"><div><dt>Scenario</dt><dd>{item.scenario}</dd></div><div><dt>Preconditions</dt><dd>{item.preconditions || "None provided"}</dd></div><div><dt>Test data</dt><dd>{item.test_data || "None provided"}</dd></div></dl><div className="qa-steps-view"><h2>Ordered test steps</h2>{steps?.length ? <ol>{steps.map((step) => <li key={step.id}><span className="qa-step-number">{step.step_order}</span><div><strong>Action</strong><p>{step.action}</p><strong>Expected result</strong><p>{step.expected_result}</p></div></li>)}</ol> : <p>No steps are recorded.</p>}</div>{item.postconditions && <div className="qa-detail-extra"><strong>Postconditions</strong><p>{item.postconditions}</p></div>}<FeedbackPanel kind="test_case" id={id}/></section><aside className="qa-history-card"><div className="workspace-panel-heading"><h2>Execution history</h2><BookOpenCheck size={18} /></div>{executions?.length ? <ol className="qa-execution-history">{executions.map((execution) => <li key={execution.id}><span className={`qa-status qa-status-${execution.status}`}>{execution.status.replaceAll("_", " ")}</span><time>{new Date(execution.created_at).toLocaleString()}</time>{execution.browser_device && <small>{execution.browser_device}</small>}{execution.actual_result && <p>{execution.actual_result}</p>}{attachments?.filter((file) => file.test_execution_id === execution.id).map((file) => <a className="qa-evidence-link" href={`/api/test-executions/${execution.id}/attachments/${file.id}`} target="_blank" rel="noreferrer" key={file.id}><FileImage size={14} />{file.file_name} · {(file.byte_size / 1024).toFixed(0)} KB</a>)}</li>)}</ol> : <p className="qa-no-history">No executions yet. Recording an execution keeps it in this history.</p>}<TestExecutionForm testCaseId={id} bugs={bugs ?? []} /></aside></div>
  </div>;
}
