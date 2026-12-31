import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { environments, bugCategories, priorities, reproducibilities, severities, validChoice, validString } from "@/lib/workspace/validation";
import { isPracticeAppCode } from "@/lib/workspace/practice-apps";

function parseReport(body: Record<string, unknown>) {
  if (!validString(body.title, 5, 160) || !isPracticeAppCode(body.appCode) || !validString(body.appVersion, 1, 32) || !validString(body.module, 1, 100)) return null;
  if (!validChoice(body.category, bugCategories) || !validChoice(body.severity, severities) || !validChoice(body.priority, priorities)) return null;
  if (!validString(body.stepsToReproduce, 1, 10000) || !validString(body.expectedResult, 1, 5000) || !validString(body.actualResult, 1, 5000)) return null;
  if (!validString(body.preconditions ?? "", 0, 5000) || !validString(body.browserDevice ?? "", 0, 300) || !validChoice(body.environment, environments) || !validChoice(body.reproducibility, reproducibilities) || !validString(body.additionalNotes ?? "", 0, 5000)) return null;
  return {
    title: body.title.trim(), app_code: body.appCode, app_version: body.appVersion.trim(), module: body.module.trim(),
    category: body.category, severity: body.severity, priority: body.priority,
    preconditions: (body.preconditions as string | undefined)?.trim() ?? "", steps_to_reproduce: body.stepsToReproduce.trim(),
    expected_result: body.expectedResult.trim(), actual_result: body.actualResult.trim(), browser_device: (body.browserDevice as string | undefined)?.trim() ?? "",
    environment: body.environment, reproducibility: body.reproducibility, additional_notes: (body.additionalNotes as string | undefined)?.trim() ?? "",
  };
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Workspace database is not configured." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to save a bug report." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid report details." }, { status: 400 });
  const report = parseReport(body as Record<string, unknown>);
  if (!report) return NextResponse.json({ error: "Check the required fields and allowed values." }, { status: 400 });
  const { data, error } = await supabase.from("bug_reports").insert(report).select("id").single();
  if (error || !data) return NextResponse.json({ error: "Could not save the report. Check the workspace migration and try again." }, { status: 500 });
  return NextResponse.json({ id: data.id }, { status: 201 });
}
