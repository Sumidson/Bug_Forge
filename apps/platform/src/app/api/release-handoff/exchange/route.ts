import { createClient } from "@/lib/supabase/server";

const apps = new Set(["shopflow", "tripdesk", "findesk"]);

export async function POST(request: Request) {
  const payload = await request.json().catch(() => null) as { handoff?: unknown; appCode?: unknown } | null;
  if (typeof payload?.handoff !== "string" || !/^[a-f0-9]{64}$/.test(payload.handoff) || typeof payload.appCode !== "string" || !apps.has(payload.appCode)) {
    return Response.json({ error: "Invalid launch authorization." }, { status: 401 });
  }
  const supabase = await createClient();
  if (!supabase) return Response.json({ error: "Workspace database is not configured." }, { status: 503 });
  const { data, error } = await supabase.rpc("qa_consume_release_handoff", { p_handoff: payload.handoff, p_app_code: payload.appCode });
  const release = Array.isArray(data) ? data[0] : data;
  if (error || !release || release.app_code !== payload.appCode) return Response.json({ error: "Launch authorization is expired, used, or out of scope." }, { status: 401 });
  const expectedPrefix = payload.appCode === "shopflow" ? "SF-" : payload.appCode === "tripdesk" ? "TD-" : "FD-";
  const fixes = Array.isArray(release.fixed_defect_ids)
    ? release.fixed_defect_ids.filter((value: unknown) => typeof value === "string" && value.startsWith(expectedPrefix) && /^.{6}$/.test(value))
    : [];
  return Response.json({ releaseId: release.release_id, learnerId: release.user_id, appCode: release.app_code, version: release.release_version, sourceVersion: release.source_version, challengeId: release.challenge_id, fixes }, { headers: { "cache-control": "no-store" } });
}
