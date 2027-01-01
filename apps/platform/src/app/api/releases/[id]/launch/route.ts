import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPracticeApp } from "@/lib/workspace/practice-apps";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Release not found." }, { status: 404 });
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Workspace database is not configured." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login?next=%2Fretesting", request.url));
  const { data, error } = await supabase.rpc("qa_issue_release_handoff", { p_release_id: id });
  const issued = Array.isArray(data) ? data[0] : data;
  const app = getPracticeApp(issued?.app_code ?? "");
  if (error || !issued?.handoff || !app) return NextResponse.json({ error: "This release is not assigned to your active retest." }, { status: 403 });
  const appBase = new URL(app.url);
  const target = new URL("/api/bugforge/launch", appBase);
  target.searchParams.set("handoff", issued.handoff);
  return NextResponse.redirect(target, { status: 303 });
}
