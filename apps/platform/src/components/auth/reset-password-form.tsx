"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseConfigurationMessage } from "@/lib/supabase/config";

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.length < 8) {
      setError(true);
      setMessage("Use at least 8 characters for your password.");
      return;
    }
    if (password !== confirmation) {
      setError(true);
      setMessage("Passwords do not match.");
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
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(true);
        setMessage("That reset link may have expired. Request a new password reset link and try again.");
        return;
      }
      router.replace("/dashboard?password=updated");
      router.refresh();
    } catch {
      setError(true);
      setMessage("We couldn’t update your password. Request a new reset link and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-card">
      <div className="auth-card-head">
        <span className="eyebrow"><span className="eyebrow-line" /> SECURE YOUR ACCOUNT</span>
        <h1>Choose a new password.</h1>
        <p>Use at least 8 characters. You’ll be signed in after the password is updated.</p>
      </div>
      <form className="auth-form" noValidate onSubmit={submit}>
        <div className="field">
          <label htmlFor="new-password">New password</label>
          <div className={`input-wrap ${error ? "input-error" : ""}`}>
            <LockKeyhole size={17} />
            <input
              id="new-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              required
            />
            <button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>
        <div className="field">
          <label htmlFor="confirm-password">Confirm new password</label>
          <div className={`input-wrap ${error ? "input-error" : ""}`}>
            <LockKeyhole size={17} />
            <input
              id="confirm-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder="Enter your new password again"
              required
            />
          </div>
        </div>
        {message && <p className={`auth-status ${error ? "error" : "success"}`} role="alert">{message}</p>}
        <button className="button auth-submit" type="submit" disabled={loading}>
          {loading ? <><span className="button-spinner" /> Updating password…</> : <>Update password <ArrowRight size={17} /></>}
        </button>
      </form>
    </section>
  );
}
