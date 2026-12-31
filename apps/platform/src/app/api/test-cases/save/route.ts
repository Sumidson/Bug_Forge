import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isPracticeAppCode } from "@/lib/workspace/practice-apps";
import { testPriorities, testTypes, validChoice, validString } from "@/lib/workspace/validation";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Workspace database is not configured." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to save a test case." }, { status: 401 });
  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  if (!raw || typeof raw !== "object") return NextResponse.json({ error: "Invalid test case details." }, { status: 400 });
  const body = raw as Record<string, unknown>;
  const steps = body.steps;
  if ((body.id !== null && body.id !== undefined && (typeof body.id !== "string" || !/^[0-9a-f-]{36}$/i.test(body.id))) || !validString(body.title, 5, 160) || !isPracticeAppCode(body.appCode) || !validString(body.appVersion, 1, 32) || !validString(body.module, 1, 100) || !validString(body.scenario, 1, 5000) || !validChoice(body.testType, testTypes) || !validChoice(body.priority, testPriorities) || !validString(body.preconditions ?? "", 0, 5000) || !validString(body.testData ?? "", 0, 5000) || !validString(body.postconditions ?? "", 0, 5000) || !["draft", "ready"].includes(String(body.status)) || !Array.isArray(steps) || steps.length < 1 || steps.length > 30 || !steps.every((step) => step && validString(step.action, 1, 2000) && validString(step.expectedResult, 1, 2000))) return NextResponse.json({ error: "Check required fields and provide between 1 and 30 valid steps." }, { status: 400 });
  const { data, error } = await supabase.rpc("save_test_case_with_steps", {
    p_test_case_id: body.id || null, p_title: body.title.trim(), p_app_code: body.appCode, p_app_version: body.appVersion.trim(),
    p_module: body.module.trim(), p_scenario: body.scenario.trim(), p_test_type: body.testType, p_priority: body.priority,
    p_preconditions: String(body.preconditions ?? "").trim(), p_test_data: String(body.testData ?? "").trim(),
    p_postconditions: String(body.postconditions ?? "").trim(), p_status: body.status, p_steps: steps,
  });
  if (error || !data) return NextResponse.json({ error: "Could not save the test case. Check the QA workspace migration and try again." }, { status: 500 });
  const { data: saved } = await supabase.from("test_cases").select("id,case_key").eq("id", data).maybeSingle();
  return NextResponse.json({ id: data, caseKey: saved?.case_key }, { status: body.id ? 200 : 201 });
}
