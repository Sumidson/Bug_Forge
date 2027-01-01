import "server-only";

import { createClient } from "@/lib/supabase/server";

export async function getAdminClient() {
  const supabase = await createClient();
  if (!supabase) return { supabase: null, user: null, status: 503 as const };
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { supabase: null, user: null, status: 401 as const };
  if (user.app_metadata?.role !== "admin") return { supabase: null, user, status: 403 as const };
  return { supabase, user, status: 200 as const };
}

export function isPlatformAdmin(user: { app_metadata?: Record<string, unknown> } | null | undefined) {
  return user?.app_metadata?.role === "admin";
}
