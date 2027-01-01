import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { isPlatformAdmin } from "@/lib/admin/auth";

export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  if (!supabase) redirect("/login?auth_error=configuration");
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login?next=/dashboard");

  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
  const metadataName = user.user_metadata?.full_name;
  const name = profile?.full_name?.trim() || (typeof metadataName === "string" ? metadataName.trim() : "") || user.email?.split("@")[0] || "QA learner";

  return <WorkspaceShell user={{ name, email: user.email ?? "" }} isAdmin={isPlatformAdmin(user)}>{children}</WorkspaceShell>;
}
