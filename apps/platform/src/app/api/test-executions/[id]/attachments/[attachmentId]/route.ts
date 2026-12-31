import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; attachmentId: string }> }) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Workspace storage is not configured." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to view this evidence." }, { status: 401 });
  const { id, attachmentId } = await params;
  const { data } = await supabase.from("test_execution_attachments").select("storage_path").eq("id", attachmentId).eq("test_execution_id", id).eq("user_id", user.id).maybeSingle();
  if (!data) return NextResponse.json({ error: "Evidence not found." }, { status: 404 });
  const { data: signed, error } = await supabase.storage.from("qa-evidence").createSignedUrl(data.storage_path, 60);
  if (error || !signed) return NextResponse.json({ error: "Could not open evidence." }, { status: 500 });
  return NextResponse.redirect(signed.signedUrl);
}
