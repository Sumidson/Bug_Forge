import type { Metadata } from "next";
import { AdminActionForm } from "@/components/workspace/admin-action-form";
import { createClient } from "@/lib/supabase/server";
import { practiceApps } from "@/lib/workspace/practice-apps";

export const metadata: Metadata = { title: "Defect catalogue · Admin" };
type Defect = { defect_id: string; challenge_id: string; app_code: string; app_version: string; module: string; title: string; description: string; expected_behavior: string; actual_behavior: string; reproduction_conditions: string; severity: string; category: string; points: number; match_terms: string[]; min_match_terms: number; active: boolean };
const severities = [{ value: "critical", label: "Critical" }, { value: "high", label: "High" }, { value: "medium", label: "Medium" }, { value: "low", label: "Low" }];

export default async function AdminCataloguePage() {
  const supabase = await createClient();
  const { data, error } = supabase ? await supabase.rpc("qa_admin_catalogue") : { data: null, error: true };
  const defects = (data ?? []) as Defect[];
  const appOptions = practiceApps.map((app) => ({ value: app.code, label: app.name }));
  const makeFields = (defect?: Defect) => [
    { name: "defectId", label: "Defect ID", defaultValue: defect?.defect_id ?? "", required: true },
    { name: "challengeId", label: "Challenge ID", defaultValue: defect?.challenge_id ?? "", required: true },
    { name: "appCode", label: "Application", type: "select" as const, defaultValue: defect?.app_code ?? "shopflow", options: appOptions },
    { name: "appVersion", label: "Application version", defaultValue: defect?.app_version ?? "1.0.0", required: true },
    { name: "module", label: "Module", defaultValue: defect?.module ?? "", required: true },
    { name: "title", label: "Title", defaultValue: defect?.title ?? "", required: true },
    { name: "description", label: "Description", type: "textarea" as const, defaultValue: defect?.description ?? "", required: true },
    { name: "expectedBehavior", label: "Expected behavior", type: "textarea" as const, defaultValue: defect?.expected_behavior ?? "", required: true },
    { name: "actualBehavior", label: "Actual behavior", type: "textarea" as const, defaultValue: defect?.actual_behavior ?? "", required: true },
    { name: "reproductionConditions", label: "Reproduction conditions", type: "textarea" as const, defaultValue: defect?.reproduction_conditions ?? "", required: true },
    { name: "severity", label: "Scoring severity", type: "select" as const, defaultValue: defect?.severity ?? "medium", options: severities },
    { name: "category", label: "Category", defaultValue: defect?.category ?? "functional", required: true },
    { name: "matchTerms", label: "Match terms (comma separated)", defaultValue: defect?.match_terms.join(", ") ?? "", required: true },
    { name: "minMatchTerms", label: "Minimum matching terms", type: "number" as const, defaultValue: defect?.min_match_terms ?? 2, required: true },
    { name: "active", label: "Catalogue entry", type: "select" as const, defaultValue: String(defect?.active ?? true), options: [{ value: "true", label: "Active for validation" }, { value: "false", label: "Inactive" }] },
  ];
  return <><section className="workspace-panel"><div className="workspace-panel-heading"><div><p className="workspace-eyebrow">PRIVATE DEFECT ANSWERS</p><h2>{defects.length} catalogue entries</h2></div></div><details className="admin-edit-details"><summary>Add catalogue entry</summary><AdminActionForm action="save-defect" submitLabel="Create entry" fields={makeFields()} /></details>{error ? <p className="workspace-data-note">Catalogue data is unavailable.</p> : <div className="admin-record-list">{defects.map((defect) => <details className="admin-edit-details" key={`${defect.defect_id}:${defect.challenge_id}`}><summary><strong>{defect.defect_id} · {defect.title}</strong><span>{practiceApps.find((app) => app.code === defect.app_code)?.name} · {defect.severity} · {defect.points} points · {defect.active ? "Active" : "Inactive"}</span></summary><AdminActionForm action="save-defect" submitLabel="Save catalogue changes" fields={makeFields(defect)} /></details>)}</div>}</section><p className="workspace-data-note">Catalogue answers and matching terms are served only after server-side administrator authorization. Scoring rule changes update catalogue point display; existing ledger awards remain unchanged.</p></>;
}
