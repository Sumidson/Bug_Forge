import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createPortfolioPdf } from "@/lib/portfolio/pdf";
import { practiceApps } from "@/lib/workspace/practice-apps";

export async function GET() {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Portfolio export is unavailable." }, { status: 503 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to download your portfolio." }, { status: 401 });
  const { data, error } = await supabase.rpc("qa_get_my_portfolio");
  if (error || !data) return NextResponse.json({ error: "Portfolio data could not be loaded." }, { status: 503 });
  const bytes = createPortfolioPdf(data, Object.fromEntries(practiceApps.map((app) => [app.code, app.name])));
  const fileName = `${String(data.slug || "bugforge-qa-portfolio").replace(/[^a-z0-9-]/gi, "-")}-qa-portfolio.pdf`;
  return new Response(bytes, { headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="${fileName}"`, "cache-control": "private, no-store" } });
}
