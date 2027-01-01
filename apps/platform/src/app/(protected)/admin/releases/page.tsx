import type { Metadata } from "next";
import { AdminActionForm } from "@/components/workspace/admin-action-form";
import { createClient } from "@/lib/supabase/server";
import { practiceApps } from "@/lib/workspace/practice-apps";

export const metadata: Metadata = { title: "Application releases · Admin" };
type Release = { id: string; user_id: string; email: string; full_name: string; app_code: string; source_version: string; release_version: string; fix_count: number; report_title: string | null; workflow_status: string | null; retest_status: string | null; created_at: string; revoked_at: string | null };

export default async function AdminReleasesPage() {
  const supabase = await createClient();
  const { data, error } = supabase ? await supabase.rpc("qa_admin_releases") : { data: null, error: true };
  const releases = (data ?? []) as Release[];
  return <section className="workspace-panel"><div className="workspace-panel-heading"><div><p className="workspace-eyebrow">APPLICATION VERSIONS</p><h2>Fixed releases and retests</h2></div></div><p className="workspace-data-note">Revoking a release blocks future handoffs. Existing signed app sessions expire within four hours.</p>{error ? <p className="workspace-data-note">Release data is unavailable.</p> : releases.length ? <div className="admin-record-list">{releases.map((release) => <article className="admin-record" key={release.id}><div className="admin-record-main"><span className={`qa-status qa-status-${release.revoked_at ? "rejected" : release.retest_status ?? release.workflow_status ?? "assigned"}`}>{release.revoked_at ? "revoked" : (release.retest_status ?? release.workflow_status ?? "active").replaceAll("_", " ")}</span><h3>{practiceApps.find((app) => app.code === release.app_code)?.name ?? release.app_code} · {release.source_version} → {release.release_version}</h3><p>{release.full_name} · {release.email} · {release.fix_count} deterministic fixes</p><p>Report: {release.report_title ?? "No title"} · Issued {new Date(release.created_at).toLocaleDateString("en-US", { timeZone: "UTC" })}</p></div>{!release.revoked_at && <AdminActionForm compact action="revoke-release" submitLabel="Revoke future launches" fields={[{ name: "releaseId", label: "Release ID", type: "hidden", defaultValue: release.id }, { name: "reason", label: "Reason", placeholder: "Reason for revocation", required: true }]} />}</article>)}</div> : <p className="workspace-data-note">No learner releases exist yet.</p>}</section>;
}
