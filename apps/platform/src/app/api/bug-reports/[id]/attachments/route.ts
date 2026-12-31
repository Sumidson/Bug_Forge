import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { validEvidenceFile } from "@/lib/workspace/validation";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Workspace storage is not configured." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to attach evidence." }, { status: 401 });
  const { id } = await params;
  let form: FormData;
  try { form = await request.formData(); } catch { return NextResponse.json({ error: "Invalid upload." }, { status: 400 }); }
  const file = form.get("file");
  if (!(file instanceof File) || !(await validEvidenceFile(file))) return NextResponse.json({ error: "Use a valid PNG, JPEG, WebP, or PDF evidence file up to 5 MB." }, { status: 400 });
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-180) || "evidence";
  const storagePath = `${user.id}/${id}/${crypto.randomUUID()}-${safeName}`;
  const { error: uploadError } = await supabase.storage.from("qa-evidence").upload(storagePath, file, { contentType: file.type, upsert: false });
  if (uploadError) return NextResponse.json({ error: "Upload failed. Confirm the private QA evidence bucket migration is applied." }, { status: 500 });
  const { data, error } = await supabase.from("bug_attachments").insert({ bug_report_id: id, storage_path: storagePath, file_name: file.name.slice(0, 255), content_type: file.type, byte_size: file.size }).select("id, file_name").single();
  if (error || !data) {
    await supabase.storage.from("qa-evidence").remove([storagePath]);
    return NextResponse.json({ error: "Could not save evidence metadata. Attachments are allowed on your drafts." }, { status: 403 });
  }
  return NextResponse.json(data, { status: 201 });
}
