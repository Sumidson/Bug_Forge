import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Bug, Clock3, FileImage, Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { practiceApps } from "@/lib/workspace/practice-apps";
import { SubmitBugReportButton } from "@/components/workspace/submit-bug-report-button";
import { FeedbackPanel } from "@/components/workspace/feedback-panel";

export const metadata: Metadata = { title: "Bug report details" };
const stateLabel: Record<string, string> = { under_review: "Under review", ready_for_retest: "Ready for retest" };

export default async function BugReportDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  if (!supabase) return null;
  const { id } = await params;
  const { data: report, error } = await supabase.from("bug_reports").select("*").eq("id", id).maybeSingle();
  if (error) return <div className="workspace-inline-notice"><p>Bug report data is unavailable. Apply the QA workspace migration and reload.</p></div>;
  if (!report) notFound();
  const [{ data: history }, { data: attachments }] = await Promise.all([
    supabase.from("bug_status_history").select("id,from_status,to_status,changed_at").eq("bug_report_id", id).order("changed_at", { ascending: true }),
    supabase.from("bug_attachments").select("id,file_name,content_type,byte_size").eq("bug_report_id", id).order("created_at", { ascending: true }),
  ]);
  return <div className="workspace-page"><div className="workspace-page-heading"><div><Link className="qa-back-link" href="/bug-reports"><ArrowLeft size={15} /> All reports</Link><p className="workspace-eyebrow">BUG REPORT · {report.app_version}</p><h1>{report.title}</h1><p className="workspace-subtitle">{practiceApps.find((app) => app.code === report.app_code)?.name} · {report.module}</p></div><div className="qa-detail-actions">{report.status === "draft" && <><Link href={`/bug-reports/${id}/edit`} className="button button-outline"><Pencil size={15} /> Edit draft</Link><SubmitBugReportButton id={id} /></>}</div></div>
    <div className="qa-detail-layout"><section className="qa-detail-card"><div className="qa-detail-badges"><span className={`qa-status qa-status-${report.status}`}>{stateLabel[report.status] || report.status.replaceAll("_", " ")}</span><span>{report.severity} severity</span><span>{report.priority} priority</span><span>{report.category.replaceAll("_", " ")}</span></div><dl className="qa-detail-fields"><div><dt>Preconditions</dt><dd>{report.preconditions || "None provided"}</dd></div><div><dt>Steps to reproduce</dt><dd className="qa-preserve-lines">{report.steps_to_reproduce}</dd></div><div><dt>Expected result</dt><dd>{report.expected_result}</dd></div><div><dt>Actual result</dt><dd>{report.actual_result}</dd></div><div><dt>Browser and device</dt><dd>{report.browser_device || "Not specified"}</dd></div><div><dt>Environment</dt><dd>{report.environment}</dd></div><div><dt>Reproducibility</dt><dd>{report.reproducibility}</dd></div><div><dt>Additional notes</dt><dd>{report.additional_notes || "None provided"}</dd></div></dl><div className="qa-attachment-list"><h2>Evidence</h2>{attachments?.length ? attachments.map((file) => <a key={file.id} href={`/api/bug-reports/${id}/attachments/${file.id}`} target="_blank" rel="noreferrer"><FileImage size={15} />{file.file_name}<span>{(file.byte_size / 1024).toFixed(0)} KB</span><ArrowUpRight size={14} /></a>) : <p>No evidence attached.</p>}</div><FeedbackPanel kind="bug_report" id={id}/></section>
      <aside className="qa-history-card"><div className="workspace-panel-heading"><h2>Status history</h2><Clock3 size={17} /></div>{history?.length ? <ol className="qa-timeline">{history.map((item) => <li key={item.id}><span className="qa-timeline-dot" /><strong>{stateLabel[item.to_status] || item.to_status.replaceAll("_", " ")}</strong><time>{new Date(item.changed_at).toLocaleString()}</time></li>)}</ol> : <p>Status history isn’t available.</p>}<p className="qa-lifecycle-note">Reports are drafts until you submit them. Review outcomes are controlled outside the learner account.</p><Link className="qa-inline-link" href={practiceApps.find((app) => app.code === report.app_code)?.url || "/playground"} target="_blank" rel="noreferrer"><Bug size={14} /> Open practice app <ArrowUpRight size={14} /></Link></aside></div>
  </div>;
}
