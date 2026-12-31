import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BadgeCheck, Bug } from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ password?: string }>;
}) {
  const supabase = await createClient();
  if (!supabase) {
    return (
      <main className="account-layout">
        <section className="account-card">
          <span className="account-icon"><Bug size={22} /></span>
          <p className="eyebrow">ACCOUNT SETUP</p>
          <h1>Supabase needs configuring.</h1>
          <p>Add the project URL and publishable key to <code>apps/platform/.env.local</code>, then restart the platform.</p>
          <Link className="button" href="/login">Back to log in <ArrowRight size={17} /></Link>
        </section>
      </main>
    );
  }

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login?next=/account");

  const params = await searchParams;
  const fullName = user.user_metadata.full_name as string | undefined;

  return (
    <main className="account-layout">
      <section className="account-card">
        <span className="account-icon"><BadgeCheck size={24} /></span>
        <p className="eyebrow">AUTHENTICATION CHECK</p>
        <h1>You’re signed in{fullName ? `, ${fullName}` : ""}.</h1>
        <p className="account-email">{user.email}</p>
        {params.password === "updated" && (
          <p className="auth-status success" role="status">Your password has been updated.</p>
        )}
        <p className="account-copy">Your account and secure session are working. The BugForge workspace will be added in a later phase.</p>
        <div className="account-actions">
          <Link className="button button-outline" href="/">Return to the public site <ArrowRight size={16} /></Link>
          <LogoutButton />
        </div>
      </section>
    </main>
  );
}
