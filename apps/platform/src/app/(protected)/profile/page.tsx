import type { Metadata } from "next";
import { ProfileForm } from "@/components/workspace/profile-form";
import { getCurrentProfile, getCurrentUser } from "@/lib/supabase/current-user";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const data = await getCurrentProfile(user.id);
  return <div className="workspace-page"><div className="workspace-page-heading"><div><p className="workspace-eyebrow">YOUR ACCOUNT</p><h1>Profile</h1><p className="workspace-subtitle">Keep your learning profile up to date.</p></div></div>{!data ? <div className="workspace-inline-notice" role="status"><p>Profile fields are unavailable until the latest database migration has been applied.</p></div> : <ProfileForm email={user.email ?? ""} createdAt={data.created_at ?? user.created_at} initial={{ fullName: data.full_name ?? user.user_metadata?.full_name ?? "", experience: data.qa_experience_level ?? "", github: data.github_url ?? "", linkedin: data.linkedin_url ?? "" }} />}</div>;
}
