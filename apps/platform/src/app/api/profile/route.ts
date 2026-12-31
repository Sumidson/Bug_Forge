import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const experienceLevels = new Set(["", "beginner", "some", "experienced"]);
function cleanUrl(value: unknown) {
  if (value === "" || value === undefined) return null;
  if (typeof value !== "string" || value.length > 300) return undefined;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" ? parsed.toString() : undefined;
  } catch { return undefined; }
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Profile service is not configured." }, { status: 503 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to update your profile." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid profile details." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const fullName = typeof input.fullName === "string" ? input.fullName.trim() : "";
  if (!fullName || fullName.length > 100) return NextResponse.json({ error: "Enter a name up to 100 characters." }, { status: 400 });
  if (!experienceLevels.has(String(input.experience ?? ""))) return NextResponse.json({ error: "Choose a valid experience level." }, { status: 400 });
  const github = cleanUrl(input.github);
  const linkedin = cleanUrl(input.linkedin);
  if (github === undefined || linkedin === undefined) return NextResponse.json({ error: "Profile links must be valid HTTPS URLs." }, { status: 400 });
  const { error } = await supabase.from("profiles").update({ full_name: fullName, qa_experience_level: input.experience || null, github_url: github, linkedin_url: linkedin }).eq("id", user.id);
  if (error) return NextResponse.json({ error: "Could not save profile. Confirm the latest profile migration is applied." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
