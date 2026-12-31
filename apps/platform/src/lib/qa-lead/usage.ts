import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

export type UsageFeature = "chat" | "bug_report_feedback" | "test_case_feedback";
export async function claimAiRequest(supabase: SupabaseClient, requestId: string, feature: UsageFeature, inputChars: number) {
  const { data, error } = await supabase.rpc("qa_lead_claim_request", {
    p_request_id: requestId, p_feature: feature, p_input_chars: inputChars,
  });
  if (error) throw new Error(error.message);
  return data === true;
}
export async function finishAiRequest(supabase: SupabaseClient, requestId: string, provider: "gemini" | "rules", outputChars: number) {
  await supabase.rpc("qa_lead_finish_request", { p_request_id: requestId, p_provider: provider, p_output_chars: Math.min(6000, outputChars) });
}
export function jsonError(message: string, status: number) { return Response.json({ error: message }, { status }); }
