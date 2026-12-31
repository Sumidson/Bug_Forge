import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  if (!supabase) {
    return (
      <section className="auth-card">
        <div className="auth-card-head">
          <span className="eyebrow"><span className="eyebrow-line" /> ACCOUNT RECOVERY</span>
          <h1>Supabase needs configuring.</h1>
          <p>Add your project URL and publishable key to apps/platform/.env.local, then request a new reset link.</p>
        </div>
        <Link className="button auth-submit" href="/forgot-password">Back to recovery <ArrowRight size={17} /></Link>
      </section>
    );
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/forgot-password?auth_error=reset_session");

  return <ResetPasswordForm />;
}
