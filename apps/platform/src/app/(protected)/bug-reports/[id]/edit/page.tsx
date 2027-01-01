import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BugReportForm, type BugDraft } from "@/components/workspace/bug-report-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Edit draft report" };

export default async function EditBugReportPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  if (!supabase) redirect("/login");
  const { id } = await params;
  const { data: report, error } = await supabase.from("bug_reports").select("id,title,app_code,app_version,module,category,severity,priority,preconditions,steps_to_reproduce,expected_result,actual_result,browser_device,environment,reproducibility,additional_notes,status").eq("id", id).maybeSingle();
  if (error) return <div className="workspace-inline-notice"><p>Bug reports are unavailable. Apply the QA workspace migration and reload.</p></div>;
  if (!report) notFound();
  if (report.status !== "draft" && report.status !== "revision_required") redirect(`/bug-reports/${id}`);
  const initial: BugDraft = { id: report.id, title: report.title, appCode: report.app_code, appVersion: report.app_version, module: report.module, category: report.category, severity: report.severity, priority: report.priority, preconditions: report.preconditions, stepsToReproduce: report.steps_to_reproduce, expectedResult: report.expected_result, actualResult: report.actual_result, browserDevice: report.browser_device, environment: report.environment, reproducibility: report.reproducibility, additionalNotes: report.additional_notes };
  return <div className="workspace-page"><div className="workspace-page-heading"><div><p className="workspace-eyebrow">{report.status === "revision_required" ? "REVISION REQUESTED" : "DRAFT"}</p><h1>Edit bug report</h1><p className="workspace-subtitle">Update your report before you submit it for review.</p></div></div><BugReportForm heading="Edit the finding" initial={initial} /></div>;
}
