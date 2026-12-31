import { createClient } from "@/lib/supabase/server";
import { claimAiRequest, finishAiRequest, jsonError } from "@/lib/qa-lead/usage";
import { formatFeedbackLabel, reviewBugReport, reviewTestCase } from "@/lib/qa-lead/feedback-engine";

export const runtime = "nodejs";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return jsonError("Authentication service is unavailable.", 503);
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return jsonError("Sign in to request feedback.", 401);
  let body: { kind?: string; id?: string };
  try { body = await request.json(); } catch { return jsonError("Send valid JSON.", 400); }
  if (!uuidPattern.test(body.id ?? "") || !["bug_report", "test_case"].includes(body.kind ?? "")) return jsonError("Select a saved bug report or test case.", 400);
  const kind = body.kind as "bug_report" | "test_case";
  const requestId = crypto.randomUUID();
  let feedback: Record<string, unknown>;
  let provider: "gemini" | "rules";
  let recordId: string;
  let inputChars = 0;

  if (kind === "bug_report") {
    const { data, error } = await supabase.from("bug_reports").select("id,title,app_code,app_version,module,category,severity,priority,preconditions,steps_to_reproduce,expected_result,actual_result,browser_device,environment,reproducibility,additional_notes").eq("id", body.id).eq("user_id", user.id).maybeSingle();
    if (error || !data) return jsonError("Bug report not found.", 404);
    const { count } = await supabase.from("bug_attachments").select("id", { count: "exact", head: true }).eq("bug_report_id", data.id).eq("user_id", user.id);
    const report = { ...data, evidence_reference_count: count ?? 0 };
    inputChars = Math.min(30_000, JSON.stringify(report).length);
    try { if (!await claimAiRequest(supabase, requestId, "bug_report_feedback", inputChars)) return jsonError("This request was already processed.", 409); }
    catch { return jsonError("Virtual QA Lead limits are not available. Apply the Phase 3.3 database migration.", 503); }
    const result = await reviewBugReport(report); feedback = result.feedback; provider = result.provider; recordId = data.id;
  } else {
    const { data, error } = await supabase.from("test_cases").select("id,title,app_code,app_version,module,scenario,test_type,priority,preconditions,test_data,postconditions").eq("id", body.id).eq("user_id", user.id).maybeSingle();
    if (error || !data) return jsonError("Test case not found.", 404);
    const { data: steps } = await supabase.from("test_case_steps").select("step_order,action,expected_result").eq("test_case_id", data.id).eq("user_id", user.id).order("step_order");
    inputChars = Math.min(30_000, JSON.stringify({ ...data, steps: steps ?? [] }).length);
    try { if (!await claimAiRequest(supabase, requestId, "test_case_feedback", inputChars)) return jsonError("This request was already processed.", 409); }
    catch { return jsonError("Virtual QA Lead limits are not available. Apply the Phase 3.3 database migration.", 503); }
    const result = await reviewTestCase(data, steps ?? []); feedback = result.feedback; provider = result.provider; recordId = data.id;
  }
  const { error: saveError } = await supabase.from("qa_feedback").insert({
    user_id: user.id, kind, provider, quality_score: feedback.qualityScore, feedback,
    ...(kind === "bug_report" ? { bug_report_id: recordId } : { test_case_id: recordId }),
  });
  if (saveError) return jsonError("Could not save feedback. Confirm the Phase 3.3 migration is applied.", 503);
  await finishAiRequest(supabase, requestId, provider, JSON.stringify(feedback).length);
  return Response.json({ kind, provider, label: formatFeedbackLabel(provider), feedback });
}
