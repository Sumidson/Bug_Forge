"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseConfigurationMessage } from "@/lib/supabase/config";

export function LogoutButton({ className = "button button-outline", onSignedOut }: { className?: string; onSignedOut?: () => void }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function logout() {
    const supabase = createClient();
    if (!supabase) {
      setError(getSupabaseConfigurationMessage());
      return;
    }

    setLoading(true);
    setError("");
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        setError("We couldn’t sign you out. Please try again.");
        setLoading(false);
        return;
      }
      onSignedOut?.();
      router.replace("/login");
      router.refresh();
    } catch {
      setError("We couldn’t sign you out. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="logout-area">
      <button className={className} type="button" onClick={logout} disabled={loading}>
        <LogOut size={16} /> {loading ? "Signing out…" : "Log out"}
      </button>
      {error && <p className="auth-status error" role="alert">{error}</p>}
    </div>
  );
}
