import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSafeRedirectPath } from "@/lib/supabase/config";

const allowedOtpTypes = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const destination = getSafeRedirectPath(url.searchParams.get("next"));
  const supabase = await createClient();

  if (!supabase) return redirectToLogin(url.origin, "configuration");

  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const otpType = url.searchParams.get("type");

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(destination, url.origin));
  } else if (tokenHash && otpType && allowedOtpTypes.has(otpType as EmailOtpType)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType as EmailOtpType,
    });
    if (!error) return NextResponse.redirect(new URL(destination, url.origin));
  }

  return redirectToLogin(url.origin, "callback");
}

function redirectToLogin(origin: string, reason: string) {
  const loginUrl = new URL("/login", origin);
  loginUrl.searchParams.set("auth_error", reason);
  return NextResponse.redirect(loginUrl);
}
