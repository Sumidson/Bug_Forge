import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { PublicQaAssistant } from "@/components/layout/public-qa-assistant";
import { getCurrentUser } from "@/lib/supabase/current-user";

export default async function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  const displayName = typeof user?.user_metadata?.full_name === "string"
    ? user.user_metadata.full_name.trim()
    : "";

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <SiteHeader user={user ? { name: displayName || user.email || "Account", email: user.email ?? "" } : null} />
      <main id="main-content">{children}</main>
      <SiteFooter />
      <PublicQaAssistant />
    </>
  );
}
