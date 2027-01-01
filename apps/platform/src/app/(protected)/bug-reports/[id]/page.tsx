import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, Bug, Clock3, FileImage, Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { practiceApps } from "@/lib/workspace/practice-apps";
import { SubmitBugReportButton } from "@/components/workspace/submit-bug-report-button";
import { FeedbackPanel } from "@/components/workspace/feedback-panel";
import { DeveloperWorkflowActions } from "@/components/workspace/workflow-actions";

export const metadata: Metadata = { title: "Bug report details" };
const stateLabel: Record<string, string> = { under_review: "Under review", ready_for_retest: "Ready for retest", revision_required: "Revision required" };

export default async function BugReportDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  if (!supabase) return null;
  const { id } = await params;
  const { data: report, error } = await supabase.from("bug_reports").select("*").eq("id", id).maybeSingle();
  if (error) return <div className="workspace-inline-notice"><p>Bug report data is unavailable. Apply the QA workspace migration and reload.</p></div>;
  if (!report) notFound();
  const [{ data: history }, { data: attachments }, { data: developerActivity }] = await Promise.all([
    supabase.from("bug_status_history").select("id,from_status,to_status,changed_at").eq("bug_report_id", id).order("changed_at", { ascending: true }),
    supabase.from("bug_attachments").select("id,file_name,content_type,byte_size").eq("bug_report_id", id).order("created_at", { ascending: true }),
    supabase.rpc("qa_get_defect_activity", { p_report_id: id }),
  ]);
  const editable = ["draft", "revision_required"].includes(report.status);
  return <div className="workspace-page">
    <div className="workspace-page-heading"><div><Link className="qa-back-link" href="/bug-reports"><ArrowLeft size={15} /> All reports</Link><p className="workspace-eyebrow">BUG REPORT · {report.app_version}</p><h1>{report.title}</h1><p className="workspace-subtitle">{practiceApps.find((app) => app.code === report.app_code)?.name} · {report.module}</p></div><div className="qa-detail-actions">{editable && <><Link href={`/bug-reports/${id}/edit`} className="button button-outline"><Pencil size={15} />{report.status === "draft" ? "Edit draft" : "Revise report"}</Link><SubmitBugReportButton id={id} /></>}</div></div>
    <div className="qa-detail-layout"><section className="qa-detail-card">
      <div className="qa-detail-badges"><span className={`qa-status qa-status-${report.status}`}>{stateLabel[report.status] || report.status.replaceAll("_", " ")}</span><span>{report.severity} severity reported</span><span>{report.priority} priority</span><span>{report.category.replaceAll("_", " ")}</span>{report.validation_outcome === "verified" && <span className="qa-status qa-status-accepted">+{report.points_awarded} points</span>}</div>
      {report.validation_outcome !== "not_submitted" && <div className="qa-validation-note"><strong>Validation: {stateLabel[report.validation_outcome] || report.validation_outcome.replaceAll("_", " ")}</strong>{report.validation_outcome === "duplicate" ? <p>This matches a finding you already submitted for this challenge. No additional points were awarded.</p> : report.validation_outcome === "under_review" ? <p>Your report is in the review queue. Unlisted findings are not automatically rejected.</p> : report.validation_outcome === "revision_required" ? <p>Add clear reproduction steps and distinct expected and actual results, then submit the revision.</p> : report.validation_outcome === "verified" ? <p>Points use catalogue severity; your selected severity does not change the award.</p> : report.validation_outcome === "rejected" ? <p>This report was reviewed and rejected. No points were awarded.</p> : null}</div>}
      <dl className="qa-detail-fields"><div><dt>Preconditions</dt><dd>{report.preconditions || "None provided"}</dd></div><div><dt>Steps to reproduce</dt><dd className="qa-preserve-lines">{report.steps_to_reproduce}</dd></div><div><dt>Expected result</dt><dd>{report.expected_result}</dd></div><div><dt>Actual result</dt><dd>{report.actual_result}</dd></div><div><dt>Browser and device</dt><dd>{report.browser_device || "Not specified"}</dd></div><div><dt>Environment</dt><dd>{report.environment}</dd></div><div><dt>Reproducibility</dt><dd>{report.reproducibility}</dd></div><div><dt>Additional notes</dt><dd>{report.additional_notes || "None provided"}</dd></div></dl>
      <div className="qa-attachment-list"><h2>Evidence</h2>{attachments?.length ? attachments.map((file) => <a key={file.id} href={`/api/bug-reports/${id}/attachments/${file.id}`} target="_blank" rel="noreferrer"><FileImage size={15} />{file.file_name}<span>{(file.byte_size / 1024).toFixed(0)} KB</span><ArrowUpRight size={14} /></a>) : <p>No evidence attached.</p>}</div><FeedbackPanel kind="bug_report" id={id}/>
    </section><aside className="qa-history-card"><div className="workspace-panel-heading"><h2>Status history</h2><Clock3 size={17} /></div>{history?.length ? <ol className="qa-timeline">{history.map((item) => <li key={item.id}><span className="qa-timeline-dot"/><strong>{stateLabel[item.to_status] || item.to_status.replaceAll("_", " ")}</strong><time>{new Date(item.changed_at).toLocaleString()}</time></li>)}</ol> : <p>Status history is not available.</p>}{report.validation_outcome === "verified" && <><div className="workspace-panel-divider"/><h3>Simulated developer</h3><DeveloperWorkflowActions reportId={id} status={report.status} /></>}{developerActivity?.length > 0 && <><div className="workspace-panel-divider"/><h3>Developer activity</h3><ol className="qa-timeline">{developerActivity.map((item: {to_status:string;actor:string;note:string;created_at:string}, index:number) => <li key={`${item.created_at}-${index}`}><span className="qa-timeline-dot"/><strong>{item.to_status.replaceAll("_", " ")}</strong><time>{new Date(item.created_at).toLocaleString()}</time><small>{item.note}</small></li>)}</ol></>}<p className="qa-lifecycle-note">Reports are drafts until submitted. Automated matching verifies catalogued findings or routes uncertain findings for review.</p><Link className="qa-inline-link" href={practiceApps.find((app) => app.code === report.app_code)?.url || "/playground"} target="_blank" rel="noreferrer"><Bug size={14}/> Open practice app <ArrowUpRight size={14}/></Link><Link className="qa-inline-link" href="/retesting"><Clock3 size={14}/> Retesting and regression <ArrowRight size={14}/></Link></aside></div>
  </div>;
}
