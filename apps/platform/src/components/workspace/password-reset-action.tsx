"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function PasswordResetAction({ email }: { email: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function send() {
    const supabase = createClient();
    if (!supabase || !email) { setMessage("Password reset is unavailable right now."); return; }
    setBusy(true); setMessage("");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth/callback?next=/reset-password` });
      setMessage(error ? "Could not request a reset link. Please try again." : "If a reset link can be sent, it will arrive shortly.");
    } catch { setMessage("Could not request a reset link. Please try again."); }
    finally { setBusy(false); }
  }
  return <div><button className="button button-outline" type="button" onClick={send} disabled={busy}><KeyRound size={15} />{busy ? "Sending…" : "Send password reset link"}</button>{message && <p className="workspace-form-message" role="status">{message}</p>}</div>;
}
