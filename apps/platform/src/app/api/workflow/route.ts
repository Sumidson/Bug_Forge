import { createClient } from "@/lib/supabase/server";

type Body = {
  action?: unknown;
  reportId?: unknown;
  retestId?: unknown;
  regressionId?: unknown;
  testCaseId?: unknown;
  result?: unknown;
  notes?: unknown;
  evidenceReference?: unknown;
  bugReportId?: unknown;
};

const uuid = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f-]{36}$/i.test(value);
const responseError = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return responseError("Workspace database is not configured.", 503);
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return responseError("Sign in to manage workflow assignments.", 401);
  let body: Body;
  try { body = await request.json(); } catch { return responseError("Send valid JSON."); }

  if (body.action === "developer") {
    if (!uuid(body.reportId) || !["start", "fix", "ready_for_retest"].includes(String(body.result))) return responseError("Choose a valid report and developer action.");
    const { data, error } = await supabase.rpc("qa_simulate_developer", { p_report_id: body.reportId, p_action: body.result });
    if (error) return responseError("This verified report cannot move to that developer stage.", 409);
    return Response.json(data);
  }
  if (body.action === "start_retest") {
    if (!uuid(body.retestId)) return responseError("Choose a retest assignment.");
    const { data, error } = await supabase.rpc("qa_start_retest", { p_retest_id: body.retestId });
    if (error) return responseError("This retest cannot be started from its current state.", 409);
    return Response.json({ status: data });
  }
  if (body.action === "submit_retest") {
    if (!uuid(body.retestId) || !["passed", "failed", "blocked"].includes(String(body.result)) || typeof body.notes !== "string" || body.notes.trim().length < 1 || body.notes.length > 5000 || typeof body.evidenceReference !== "string" || body.evidenceReference.length > 1000) return responseError("Provide a result, testing notes, and a valid evidence reference.");
    const { data, error } = await supabase.rpc("qa_submit_retest", { p_retest_id: body.retestId, p_result: body.result, p_notes: body.notes.trim(), p_evidence_reference: body.evidenceReference });
    if (error) return responseError("The retest result could not be recorded.", 409);
    return Response.json({ status: data });
  }
  if (body.action === "regression") {
    if (!uuid(body.regressionId) || (body.testCaseId !== null && body.testCaseId !== undefined && !uuid(body.testCaseId)) || !["passed", "failed", "blocked", "not_run"].includes(String(body.result)) || typeof body.notes !== "string" || body.notes.length > 5000 || (body.bugReportId !== null && body.bugReportId !== undefined && !uuid(body.bugReportId))) return responseError("Provide a valid regression result.");
    const { data, error } = await supabase.rpc("qa_record_regression", { p_assignment_id: body.regressionId, p_test_case_id: body.testCaseId ?? null, p_result: body.result, p_notes: body.notes, p_bug_report_id: body.bugReportId ?? null });
    if (error) return responseError("This regression execution could not be recorded. Check that the selected case belongs to the affected app module.", 409);
    return Response.json({ id: data });
  }
  return responseError("Choose a supported workflow action.");
}
