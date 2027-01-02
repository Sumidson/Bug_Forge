import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { createClient } from "@/lib/supabase/server";
import { getSafeRedirectPath } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; auth_error?: string; registration?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  if (supabase) {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) redirect(getSafeRedirectPath(params.next));
  }

  const initialMessage = params.auth_error
    ? "We couldn’t complete that authentication link. Request a fresh link and try again."
    : params.registration === "pending"
      ? "If this address can be used for a new BugForge account, check its inbox for a confirmation email. Confirm your email before logging in."
      : undefined;

  return (
    <AuthForm
      mode="login"
      nextPath={params.next}
      initialMessage={initialMessage}
      initialMessageType={params.registration === "pending" && !params.auth_error ? "success" : "error"}
    />
  );
}
