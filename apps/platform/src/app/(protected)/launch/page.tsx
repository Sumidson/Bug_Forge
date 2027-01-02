import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPracticeApp, isPracticeAppCode } from "@/lib/workspace/practice-apps";

type ReleaseHistoryRow = { id: string; app_code: string };
type HandoffRow = { handoff: string; app_code: string };

/**
 * Authenticated, app-specific entry point. Learners without a release go to
 * that app's original buggy baseline. If they have a learner-scoped fixed
 * release, issue a short-lived handoff using the existing RLS-backed RPC.
 */
export default async function PracticeLaunchPage({
  searchParams,
}: {
  searchParams: Promise<{ app?: string }>;
}) {
  const { app: appCode } = await searchParams;
  if (!isPracticeAppCode(appCode)) redirect("/playground");

  const app = getPracticeApp(appCode);
  if (!app) redirect("/playground");

  const supabase = await createClient();
  if (supabase) {
    const { data, error } = await supabase.rpc("qa_get_release_history");
    const release = error
      ? undefined
      : ((data ?? []) as ReleaseHistoryRow[]).find((item) => item.app_code === appCode);

    if (release) {
      const { data: handoffData, error: handoffError } = await supabase.rpc(
        "qa_issue_release_handoff",
        { p_release_id: release.id },
      );
      const issued = (Array.isArray(handoffData) ? handoffData[0] : handoffData) as HandoffRow | null;

      if (!handoffError && issued?.handoff && issued.app_code === appCode) {
        const target = new URL("/api/bugforge/launch", app.url);
        target.searchParams.set("handoff", issued.handoff);
        redirect(target.toString());
      }
    }
  }

  redirect(app.url);
}
