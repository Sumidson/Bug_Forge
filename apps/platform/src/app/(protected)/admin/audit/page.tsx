import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin audit history" };
type AuditEvent = { id: string; actor_user_id: string; actor_email: string; action: string; target_type: string; target_id: string; details: Record<string, unknown>; created_at: string };

export default async function AdminAuditPage() {
  const supabase = await createClient();
  const { data, error } = supabase ? await supabase.rpc("qa_admin_audit", { p_limit: 200 }) : { data: null, error: true };
  const events = (data ?? []) as AuditEvent[];
  return <section className="workspace-panel"><div className="workspace-panel-heading"><div><p className="workspace-eyebrow">ADMIN AUDIT</p><h2>Recent administrative actions</h2></div></div>{error ? <p className="workspace-data-note">Audit history is unavailable.</p> : events.length ? <div className="admin-record-list">{events.map((event) => <article className="admin-record" key={event.id}><div className="admin-record-main"><h3>{event.action.replaceAll("_", " ")}</h3><p>{event.actor_email} · {event.target_type} · {event.target_id}</p><pre className="admin-audit-details">{JSON.stringify(event.details, null, 2)}</pre><time>{new Date(event.created_at).toLocaleString("en-US", { timeZone: "UTC" })} UTC</time></div></article>)}</div> : <p className="workspace-data-note">No administrative actions have been recorded yet.</p>}</section>;
}
