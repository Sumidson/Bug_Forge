import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentProfile, getCurrentUser } from "@/lib/supabase/current-user";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { isPlatformAdmin } from "@/lib/admin/auth";

export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");
  const profile = await getCurrentProfile(user.id);
  const metadataName = user.user_metadata?.full_name;
  const name = profile?.full_name?.trim() || (typeof metadataName === "string" ? metadataName.trim() : "") || user.email?.split("@")[0] || "QA learner";

  return <WorkspaceShell user={{ name, email: user.email ?? "" }} isAdmin={isPlatformAdmin(user)}>{children}</WorkspaceShell>;
}
