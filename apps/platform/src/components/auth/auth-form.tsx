"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getSafeRedirectPath } from "@/lib/supabase/config";

type Mode = "login" | "register";
type FieldErrors = Record<string, string>;

export function AuthForm({
  mode,
  nextPath,
  initialMessage,
  initialMessageType = "error",
}: {
  mode: Mode;
  nextPath?: string;
  initialMessage?: string;
  initialMessageType?: "success" | "error";
}) {
  const router = useRouter();
  const isRegister = mode === "register";
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState(initialMessage ?? "");
  const [messageType, setMessageType] = useState<"success" | "error">(initialMessage ? initialMessageType : "success");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [needsVerification, setNeedsVerification] = useState(false);
  const strength = [
    password.length >= 8,
    /[A-Z]/.test(password) || /[^A-Za-z0-9]/.test(password),
    /\d/.test(password),
  ].filter(Boolean).length;

  function goToLoginWithConfirmation() {
    const params = new URLSearchParams({ registration: "pending" });
    if (nextPath) params.set("next", getSafeRedirectPath(nextPath));
    router.replace(`/login?${params.toString()}`);
    router.refresh();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const cleanEmail = String(data.get("email") ?? "").trim();
    const nextErrors: FieldErrors = {};

    if (isRegister && !String(data.get("name") ?? "").trim()) {
      nextErrors.name = "Enter your full name.";
    }
    if (!cleanEmail) nextErrors.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = "Enter a valid email address.";
    }

    const enteredPassword = String(data.get("password") ?? "");
    if (!enteredPassword) nextErrors.password = "Enter your password.";
    else if (isRegister && enteredPassword.length < 8) {
      nextErrors.password = "Use at least 8 characters.";
    }
    if (isRegister && enteredPassword !== String(data.get("confirm") ?? "")) {
      nextErrors.confirm = "Passwords do not match.";
    }

    setErrors(nextErrors);
    setMessage("");
    setNeedsVerification(false);
    setEmail(cleanEmail);
    if (Object.keys(nextErrors).length > 0) return;

    const supabase = createClient();
    if (!supabase) {
      setMessage("Supabase is not configured. Add the project URL and publishable key to apps/platform/.env.local.");
      setMessageType("error");
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        const { data: signUpData, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: enteredPassword,
          options: {
            data: { full_name: String(data.get("name") ?? "").trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
          },
        });

        if (error) {
          const duplicateCodes = new Set(["user_already_exists", "email_exists"]);
          if (duplicateCodes.has(error.code ?? "")) {
            goToLoginWithConfirmation();
          } else {
            setMessage("We couldn’t submit your registration. Check your details and try again.");
            setMessageType("error");
          }
          return;
        }

        if (signUpData.session) {
          router.replace(getSafeRedirectPath(nextPath));
          router.refresh();
          return;
        }

        // Supabase intentionally returns an indistinguishable response for an
        // existing address when email confirmation is enabled.
        goToLoginWithConfirmation();
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: enteredPassword,
      });

      if (error) {
        if (error.code === "email_not_confirmed") {
          setNeedsVerification(true);
          setMessage("Confirm your email address before signing in. You can request a new verification link below.");
        } else {
          setMessage("Email or password is incorrect. Check your details and try again.");
        }
        setMessageType("error");
        return;
      }

      router.replace(getSafeRedirectPath(nextPath));
      router.refresh();
    } catch {
      setMessage("We couldn’t reach the authentication service. Please try again in a moment.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }

  async function resendVerification() {
    const supabase = createClient();
    if (!supabase || !email) return;

    setResending(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard` },
      });
      setMessage(error
        ? "We couldn’t resend the link right now. Please try again shortly."
        : "If a verification link can be sent, it will arrive shortly.");
      setMessageType(error ? "error" : "success");
    } catch {
      setMessage("We couldn’t resend the link right now. Please try again shortly.");
      setMessageType("error");
    } finally {
      setResending(false);
    }
  }

  return (
    <section className="auth-card">
      <div className="auth-card-head">
        <span className="eyebrow">
          <span className="eyebrow-line" /> {isRegister ? "YOUR NEXT CHAPTER" : "GOOD TO SEE YOU"}
        </span>
        <h1>{isRegister ? "Create your account." : "Welcome back."}</h1>
        <p>{isRegister
          ? "Create an account to get ready for hands-on QA practice."
          : "Sign in to continue your BugForge learning journey."}</p>
      </div>

      <form className="auth-form" noValidate onSubmit={submit}>
        {isRegister && (
          <Field
            label="Full name"
            name="name"
            error={errors.name}
            autoComplete="name"
            placeholder="Alex Morgan"
            icon={<UserRound size={17} />}
            required
          />
        )}
        <Field
          label="Email address"
          name="email"
          type="email"
          value={email}
          onChange={setEmail}
          error={errors.email}
          autoComplete="email"
          placeholder="you@example.com"
          icon={<Mail size={17} />}
          required
        />

        <div className="field">
          <label htmlFor="password">Password</label>
          <div className={`input-wrap ${errors.password ? "input-error" : ""}`}>
            <LockKeyhole size={17} />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isRegister ? "new-password" : "current-password"}
              placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : isRegister ? "password-strength" : undefined}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {errors.password && <span className="field-error" id="password-error">{errors.password}</span>}
          {isRegister && (
            <div className="strength-wrap" id="password-strength" aria-live="polite">
              <span className="strength-bars" aria-hidden="true">
                {[0, 1, 2].map((segment) => (
                  <i key={segment} className={segment < strength && password ? `strength-${strength}` : ""} />
                ))}
              </span>
              <span>{password
                ? ["Add a number or symbol", "Getting stronger", "Strong password"][Math.max(0, strength - 1)]
                : "Use 8+ characters and mix character types"}</span>
            </div>
          )}
        </div>

        {isRegister ? (
          <div className="field">
            <label htmlFor="confirm">Confirm password</label>
            <div className={`input-wrap ${errors.confirm ? "input-error" : ""}`}>
              <LockKeyhole size={17} />
              <input
                id="confirm"
                name="confirm"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Enter your password again"
                aria-invalid={Boolean(errors.confirm)}
                aria-describedby={errors.confirm ? "confirm-error" : undefined}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirm((value) => !value)}
                aria-label={showConfirm ? "Hide confirmation password" : "Show confirmation password"}
              >
                {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {errors.confirm && <span className="field-error" id="confirm-error">{errors.confirm}</span>}
          </div>
        ) : (
          <div className="form-options">
            <label className="remember-option">
              <input type="checkbox" name="remember" /> <span>Remember me</span>
            </label>
            <Link href="/forgot-password">Forgot password?</Link>
          </div>
        )}

        {message && <p className={`auth-status ${messageType}`} role="status">{message}</p>}
        {needsVerification && (
          <button className="text-button" type="button" onClick={resendVerification} disabled={resending}>
            {resending ? "Sending verification link…" : "Resend verification email"}
          </button>
        )}
        <button className="button auth-submit" type="submit" disabled={loading || resending}>
          {loading
            ? <><span className="button-spinner" /> {isRegister ? "Creating account…" : "Signing in…"}</>
            : <>{isRegister ? "Create account" : "Log in"} <ArrowRight size={17} /></>}
        </button>
        <p className="auth-switch">
          {isRegister ? "Already have an account?" : "New to BugForge?"}{" "}
          <Link href={isRegister ? "/login" : "/register"}>
            {isRegister ? "Log in" : "Create an account"}
          </Link>
        </p>
        <p className="auth-honesty">Email and password authentication. Your password is sent securely to Supabase and is never saved by BugForge.</p>
      </form>
    </section>
  );
}

function Field({
  label,
  name,
  type = "text",
  value,
  onChange,
  error,
  autoComplete,
  placeholder,
  icon,
  required = false,
}: {
  label: string;
  name: string;
  type?: string;
  value?: string;
  onChange?: (value: string) => void;
  error?: string;
  autoComplete: string;
  placeholder: string;
  icon: ReactNode;
  required?: boolean;
}) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className={`input-wrap ${error ? "input-error" : ""}`}>
        {icon}
        <input
          id={name}
          name={name}
          type={type}
          value={value}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${name}-error` : undefined}
          required={required}
        />
      </div>
      {error && <span className="field-error" id={`${name}-error`}>{error}</span>}
    </div>
  );
}
