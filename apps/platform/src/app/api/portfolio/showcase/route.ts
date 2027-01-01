import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PUT(request: NextRequest) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Portfolio service is unavailable." }, { status: 503 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to manage your portfolio." }, { status: 401 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || !["bug_report", "test_case"].includes(String(body.itemType)) || typeof body.itemId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.itemId) || typeof body.featured !== "boolean") {
    return NextResponse.json({ error: "Invalid portfolio selection." }, { status: 400 });
  }
  const { error } = await supabase.rpc("qa_set_portfolio_showcase", { p_item_type: body.itemType, p_item_id: body.itemId, p_featured: body.featured });
  if (error) return NextResponse.json({ error: error.code === "42501" ? "Only your verified reports and ready test cases can be showcased." : "Portfolio selection could not be saved." }, { status: error.code === "42501" ? 403 : 400 });
  return NextResponse.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
