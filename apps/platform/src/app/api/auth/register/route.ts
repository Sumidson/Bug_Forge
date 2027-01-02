import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const genericResponse = {
  message: "If this address can be used for a new BugForge account, check its inbox for a confirmation email. Confirm your email before logging in.",
};

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter valid registration details." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Enter valid registration details." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const fullName = typeof input.fullName === "string" ? input.fullName.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim() : "";
  const password = typeof input.password === "string" ? input.password : "";
  const confirmPassword = typeof input.confirmPassword === "string" ? input.confirmPassword : "";

  if (!fullName || fullName.length > 100) {
    return NextResponse.json({ error: "Enter a name up to 100 characters." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 320) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (password.length < 8 || password.length > 512) {
    return NextResponse.json({ error: "Use a password between 8 and 512 characters." }, { status: 400 });
  }
  if (password !== confirmPassword) {
    return NextResponse.json({ error: "Passwords do not match." }, { status: 400 });
  }

  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Registration is temporarily unavailable." }, { status: 503 });

  try {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: new URL("/auth/callback?next=/dashboard", request.nextUrl.origin).toString(),
      },
    });

    // Keep account existence and provider details private.
    if (error) return NextResponse.json(genericResponse);
    return NextResponse.json(genericResponse);
  } catch {
    return NextResponse.json({ error: "Registration is temporarily unavailable. Please try again." }, { status: 503 });
  }
}
