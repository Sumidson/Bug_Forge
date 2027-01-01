import type { Metadata } from "next";
import { AdminActionForm } from "@/components/workspace/admin-action-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Learners · Admin" };
type Learner = { user_id: string; email: string; full_name: string; role: string; created_at: string; last_sign_in_at: string | null; report_count: number; verified_count: number; pending_count: number; points: number; assignment_count: number; open_assignments: number; release_count: number };

export default async function AdminLearnersPage() {
  const supabase = await createClient();
  const { data, error } = supabase ? await supabase.rpc("qa_admin_learners", { p_search: "", p_limit: 200, p_offset: 0 }) : { data: null, error: true };
  const learners = (data ?? []) as Learner[];
  return <section className="workspace-panel"><div className="workspace-panel-heading"><div><p className="workspace-eyebrow">LEARNER MANAGEMENT</p><h2>Progress and access</h2></div></div>{error ? <p className="workspace-data-note">Learner data could not be loaded.</p> : learners.length ? <div className="admin-record-list">{learners.map((learner) => <article className="admin-record" key={learner.user_id}><div className="admin-record-main"><h3>{learner.full_name}</h3><p>{learner.email} · Joined {new Date(learner.created_at).toLocaleDateString("en-US", { timeZone: "UTC" })} · Role: {learner.role}</p><div className="admin-metrics"><span>{learner.report_count} reports</span><span>{learner.verified_count} verified</span><span>{learner.pending_count} in review</span><span>{learner.points} points</span><span>{learner.open_assignments}/{learner.assignment_count} open assignments</span><span>{learner.release_count} releases</span></div></div><AdminActionForm compact action="set-user-role" submitLabel="Update role" fields={[{ name: "userId", label: "Role target", type: "hidden", defaultValue: learner.user_id, required: true }, { name: "role", label: "Role", type: "select", defaultValue: learner.role, options: [{ value: "learner", label: "Learner" }, { value: "qa_reviewer", label: "QA reviewer" }, { value: "admin", label: "Administrator" }] }]} /></article>)}</div> : <p className="workspace-data-note">No learner accounts found.</p>}</section>;
}
