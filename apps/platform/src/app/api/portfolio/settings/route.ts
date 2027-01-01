import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Portfolio settings are unavailable." }, { status: 503 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to update your portfolio." }, { status: 401 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body.slug !== "string" || typeof body.isPublic !== "boolean") return NextResponse.json({ error: "Choose a portfolio address and visibility." }, { status: 400 });
  const slug = body.slug.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(slug)) return NextResponse.json({ error: "Use 3–40 lowercase letters, numbers, or hyphens." }, { status: 400 });
  const { data, error } = await supabase.rpc("qa_update_portfolio_settings", { p_slug: slug, p_is_public: body.isPublic });
  if (error) return NextResponse.json({ error: error.code === "23505" ? "That portfolio address is already in use." : "Portfolio settings could not be saved." }, { status: error.code === "42501" ? 403 : 400 });
  return NextResponse.json({ data }, { headers: { "cache-control": "no-store" } });
}
