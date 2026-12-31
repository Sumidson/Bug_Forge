import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Settings2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PasswordResetAction } from "@/components/workspace/password-reset-action";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  return <div className="workspace-page"><div className="workspace-page-heading"><div><p className="workspace-eyebrow">PREFERENCES & SECURITY</p><h1>Settings</h1><p className="workspace-subtitle">Manage your account and sign-in security.</p></div></div><div className="workspace-settings-grid"><section className="workspace-panel"><div className="workspace-panel-heading"><div><p className="workspace-eyebrow">ACCOUNT</p><h2>Account details</h2></div><Settings2 size={19} /></div><dl className="settings-details"><div><dt>Email address</dt><dd>{user.email || "Not available"}</dd></div><div><dt>Appearance</dt><dd>System theme · customization planned</dd></div></dl><Link className="workspace-text-link" href="/profile">Edit profile <ArrowRight size={15} /></Link></section><section className="workspace-panel"><p className="workspace-eyebrow">SIGN-IN SECURITY</p><h2>Password</h2><p className="workspace-settings-copy">Request a secure password reset link at your account email address.</p><PasswordResetAction email={user.email ?? ""} /></section></div></div>;
}
