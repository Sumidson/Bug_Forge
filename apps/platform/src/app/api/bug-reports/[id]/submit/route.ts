import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Workspace database is not configured." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to submit this report." }, { status: 401 });
  const { id } = await params;
  const { data, error } = await supabase.rpc("submit_bug_report", { p_bug_report_id: id });
  if (error) return NextResponse.json({ error: "Could not submit this report. It may have already been reviewed or submitted." }, { status: 409 });
  return NextResponse.json({ ok: true, ...(data as Record<string, unknown>) });
}
