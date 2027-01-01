import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { environments, bugCategories, priorities, reproducibilities, severities, validChoice, validString } from "@/lib/workspace/validation";
import { isPracticeAppCode } from "@/lib/workspace/practice-apps";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Workspace database is not configured." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to edit this report." }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const id = (await context.params).id;
  if (!body || typeof body !== "object" || !validString(body.title, 5, 160) || !isPracticeAppCode(body.appCode) || !validString(body.appVersion, 1, 32) || !validString(body.module, 1, 100) || !validChoice(body.category, bugCategories) || !validChoice(body.severity, severities) || !validChoice(body.priority, priorities) || !validString(body.stepsToReproduce, 1, 10000) || !validString(body.expectedResult, 1, 5000) || !validString(body.actualResult, 1, 5000) || !validString(body.preconditions ?? "", 0, 5000) || !validString(body.browserDevice ?? "", 0, 300) || !validChoice(body.environment, environments) || !validChoice(body.reproducibility, reproducibilities) || !validString(body.additionalNotes ?? "", 0, 5000)) return NextResponse.json({ error: "Check the required fields and allowed values." }, { status: 400 });
  const { data, error } = await supabase.from("bug_reports").update({
    title: body.title.trim(), app_code: body.appCode, app_version: body.appVersion.trim(), module: body.module.trim(), category: body.category,
    severity: body.severity, priority: body.priority, preconditions: String(body.preconditions ?? "").trim(), steps_to_reproduce: body.stepsToReproduce.trim(),
    expected_result: body.expectedResult.trim(), actual_result: body.actualResult.trim(), browser_device: String(body.browserDevice ?? "").trim(), environment: body.environment,
    reproducibility: body.reproducibility, additional_notes: String(body.additionalNotes ?? "").trim(),
  }).eq("id", id).eq("user_id", user.id).in("status", ["draft", "revision_required"]).select("id").maybeSingle();
  if (error) return NextResponse.json({ error: "Could not update this draft. Only your own drafts can be edited." }, { status: 403 });
  if (!data) return NextResponse.json({ error: "Draft report not found. Submitted reports can’t be edited." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
