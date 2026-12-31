import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Settings2 } from "lucide-react";
import { getCurrentUser } from "@/lib/supabase/current-user";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/settings");
  const metadataName = user.user_metadata?.full_name;
  const name = typeof metadataName === "string" && metadataName.trim() ? metadataName.trim() : "Account";

  return (
    <main className="account-layout">
      <section className="account-card">
        <span className="account-icon"><Settings2 size={23} /></span>
        <p className="eyebrow">ACCOUNT SETTINGS</p>
        <h1>Your account</h1>
        <p className="account-copy">Your profile details are shown below. Profile editing will be available in a later phase.</p>
        <dl className="settings-details">
          <div><dt>Name</dt><dd>{name}</dd></div>
          <div><dt>Email</dt><dd>{user.email || "Not available"}</dd></div>
        </dl>
        <Link className="button button-outline" href="/account">Go to dashboard <ArrowRight size={16} /></Link>
      </section>
    </main>
  );
}
