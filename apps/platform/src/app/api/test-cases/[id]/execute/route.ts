import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { executionStatuses, validChoice, validString } from "@/lib/workspace/validation";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Workspace database is not configured." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to record an execution." }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid execution details." }, { status: 400 }); }
  const { id } = await params;
  if (!body || typeof body !== "object" || !validChoice(body.status, executionStatuses) || !validString(body.actualResult ?? "", 0, 10000) || !validString(body.browserDevice ?? "", 0, 300) || (body.bugReportId !== null && body.bugReportId !== undefined && typeof body.bugReportId !== "string")) return NextResponse.json({ error: "Check the execution status and details." }, { status: 400 });
  if (["passed", "failed"].includes(String(body.status)) && !validString(body.actualResult, 1, 10000)) return NextResponse.json({ error: "Add the observed actual result for a passed or failed run." }, { status: 400 });
  if (body.bugReportId && body.status !== "failed") return NextResponse.json({ error: "A bug report can only be associated with a failed execution." }, { status: 400 });
  const { data, error } = await supabase.from("test_executions").insert({ test_case_id: id, status: body.status, actual_result: body.actualResult ?? "", browser_device: body.browserDevice ?? "", bug_report_id: body.bugReportId || null }).select("id").single();
  if (error || !data) return NextResponse.json({ error: "Could not record execution. A linked bug must be your own report." }, { status: 400 });
  return NextResponse.json({ id: data.id }, { status: 201 });
}
