import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/admin/auth";

const readViews: Record<string, string> = {
  overview: "qa_admin_overview",
  learners: "qa_admin_learners",
  reports: "qa_admin_review_queue",
  catalogue: "qa_admin_catalogue",
  assignments: "qa_admin_assignments",
  templates: "qa_admin_templates",
  releases: "qa_admin_releases",
  scoring: "qa_admin_scoring_rules",
  leaderboard: "qa_admin_leaderboard",
  audit: "qa_admin_audit",
};

export async function GET(request: Request) {
  const auth = await getAdminClient();
  if (!auth.supabase) return NextResponse.json({ error: auth.status === 401 ? "Sign in to continue." : auth.status === 403 ? "Administrator access is required." : "Workspace database is unavailable." }, { status: auth.status });
  const url = new URL(request.url);
  const view = url.searchParams.get("view") ?? "";
  const rpc = readViews[view];
  if (!rpc) return NextResponse.json({ error: "Unknown admin view." }, { status: 400 });
  const result = view === "learners"
    ? await auth.supabase.rpc(rpc, { p_search: (url.searchParams.get("q") ?? "").slice(0, 160), p_limit: 200, p_offset: 0 })
    : view === "reports"
      ? await auth.supabase.rpc(rpc, { p_outcome: url.searchParams.get("outcome") || null, p_limit: 200 })
      : view === "leaderboard" || view === "audit"
        ? await auth.supabase.rpc(rpc, { p_limit: 200 })
        : view === "assignments"
          ? await auth.supabase.rpc(rpc)
          : view === "templates"
            ? await auth.supabase.rpc(rpc)
            : await auth.supabase.rpc(rpc);
  if (result.error) return NextResponse.json({ error: "Admin data could not be loaded." }, { status: 400 });
  return NextResponse.json({ data: result.data }, { headers: { "cache-control": "no-store" } });
}

export async function POST(request: Request) {
  const auth = await getAdminClient();
  if (!auth.supabase) return NextResponse.json({ error: auth.status === 401 ? "Sign in to continue." : auth.status === 403 ? "Administrator access is required." : "Workspace database is unavailable." }, { status: auth.status });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body.action !== "string") return NextResponse.json({ error: "Invalid admin action." }, { status: 400 });
  let result;
  switch (body.action) {
    case "review-report":
      result = await auth.supabase.rpc("qa_admin_review_report", { p_report_id: body.reportId, p_outcome: body.outcome, p_defect_id: body.defectId || null, p_note: typeof body.note === "string" ? body.note.slice(0, 1000) : "" });
      break;
    case "save-defect":
      result = await auth.supabase.rpc("qa_admin_save_defect", {
        p_defect_id: body.defectId, p_challenge_id: body.challengeId, p_app_code: body.appCode, p_app_version: body.appVersion,
        p_module: body.module, p_title: body.title, p_description: body.description, p_expected: body.expectedBehavior,
        p_actual: body.actualBehavior, p_reproduction: body.reproductionConditions, p_severity: body.severity, p_category: body.category,
        p_match_terms: typeof body.matchTerms === "string" ? body.matchTerms.split(",").map((term) => term.trim()).filter(Boolean) : [],
        p_min_match_terms: Number(body.minMatchTerms), p_active: body.active !== "false",
      });
      break;
    case "assign-template":
      result = await auth.supabase.rpc("qa_admin_assign_template", { p_user_id: body.userId, p_template_id: body.templateId, p_target_at: body.targetAt || null });
      break;
    case "set-template-active":
      result = await auth.supabase.rpc("qa_admin_set_template_active", { p_template_id: body.templateId, p_active: body.active === "true" });
      break;
    case "revoke-release":
      result = await auth.supabase.rpc("qa_admin_revoke_release", { p_release_id: body.releaseId, p_reason: body.reason });
      break;
    case "set-scoring-rule":
      result = await auth.supabase.rpc("qa_admin_set_scoring_rule", { p_severity: body.severity, p_points: Number(body.points) });
      break;
    case "moderate-leaderboard":
      result = await auth.supabase.rpc("qa_admin_moderate_leaderboard", { p_user_id: body.userId, p_excluded: body.excluded === "true", p_reason: body.reason });
      break;
    case "set-user-role":
      result = await auth.supabase.rpc("qa_admin_set_user_role", { p_user_id: body.userId, p_role: body.role });
      break;
    default:
      return NextResponse.json({ error: "Unknown admin action." }, { status: 400 });
  }
  if (result.error) return NextResponse.json({ error: result.error.message.includes("Administrator access required") ? "Administrator access is required." : result.error.message }, { status: result.error.code === "42501" ? 403 : 400 });
  return NextResponse.json({ data: result.data }, { headers: { "cache-control": "no-store" } });
}
