import "server-only";

import { cache } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "./server";

export const getCurrentUser = cache(async (): Promise<User | null> => {
  const supabase = await createClient();
  if (!supabase) return null;

  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    return error ? null : user;
  } catch {
    return null;
  }
});

export const getCurrentProfile = cache(async (userId: string) => {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("full_name, created_at, qa_experience_level, github_url, linkedin_url")
    .eq("id", userId)
    .maybeSingle();
  return error ? null : data;
});
