"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseConfigurationMessage } from "@/lib/supabase/config";

export function ForgotPasswordForm({ initialMessage }: { initialMessage?: string }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(initialMessage ?? "");
  const [error, setError] = useState(Boolean(initialMessage));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(true);
      setMessage("Enter a valid email address.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError(true);
      setMessage(getSupabaseConfigurationMessage());
      return;
    }

    setLoading(true);
    setError(false);
    setMessage("");
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      // Supabase intentionally returns the same result whether the address is
      // registered or not, so the UI does too.
      setError(Boolean(resetError));
      setMessage(resetError
        ? "We couldn’t send a reset link right now. Please try again shortly."
        : "If an account uses this address, password reset instructions will arrive shortly.");
    } catch {
      setError(true);
      setMessage("We couldn’t reach the authentication service. Please try again shortly.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-card">
      <div className="auth-card-head">
        <span className="eyebrow"><span className="eyebrow-line" /> ACCOUNT RECOVERY</span>
        <h1>Reset your password.</h1>
        <p>Enter your account email and we’ll send a secure reset link if it matches an account.</p>
      </div>
      <form className="auth-form" noValidate onSubmit={submit}>
        <div className="field">
          <label htmlFor="recovery-email">Email address</label>
          <div className={`input-wrap ${error ? "input-error" : ""}`}>
            <Mail size={17} />
            <input
              id="recovery-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              aria-invalid={error}
              aria-describedby={message ? "recovery-status" : undefined}
              required
            />
          </div>
        </div>
        {message && <p id="recovery-status" className={`auth-status ${error ? "error" : "success"}`} role="status">{message}</p>}
        <button className="button auth-submit" type="submit" disabled={loading}>
          {loading ? <><span className="button-spinner" /> Sending link…</> : <>Send reset link <ArrowRight size={17} /></>}
        </button>
        <p className="auth-switch"><Link href="/login">Back to log in</Link></p>
      </form>
    </section>
  );
}
