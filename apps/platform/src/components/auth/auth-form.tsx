"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";

type Mode = "login" | "register";

export function AuthForm({ mode }: { mode: Mode }) {
  const isRegister = mode === "register";
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const strength = [password.length >= 8, /[A-Z]/.test(password) || /[^A-Za-z0-9]/.test(password), /\d/.test(password)].filter(Boolean).length;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next: Record<string, string> = {};
    const cleanEmail = String(data.get("email") ?? "").trim();
    if (isRegister && !String(data.get("name") ?? "").trim()) next.name = "Enter your full name.";
    if (!cleanEmail) next.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) next.email = "Enter a valid email address.";
    const pass = String(data.get("password") ?? "");
    if (!pass) next.password = "Enter your password.";
    else if (isRegister && pass.length < 8) next.password = "Use at least 8 characters.";
    if (isRegister && pass !== String(data.get("confirm") ?? "")) next.confirm = "Passwords do not match.";
    setErrors(next);
    setMessage("");
    if (Object.keys(next).length) return;
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      setMessage("Authentication isn’t connected yet. Account access will be enabled in a future development step.");
    }, 450);
  }

  return <section className="auth-card"><div className="auth-card-head"><span className="eyebrow"><span className="eyebrow-line" /> {isRegister ? "YOUR NEXT CHAPTER" : "GOOD TO SEE YOU"}</span><h1>{isRegister ? "Create your account." : "Welcome back."}</h1><p>{isRegister ? "Make room for more hands-on QA practice." : "Pick up your learning journey when BugForge accounts are ready."}</p></div><form className="auth-form" noValidate onSubmit={submit}>
    {isRegister && <Field label="Full name" name="name" error={errors.name} autoComplete="name" placeholder="Alex Morgan" icon={<UserRound size={17} />} />}
    <Field label="Email address" name="email" type="email" value={email} onChange={setEmail} error={errors.email} autoComplete="email" placeholder="you@example.com" icon={<Mail size={17} />} />
    <div className="field"><label htmlFor="password">Password</label><div className={`input-wrap ${errors.password ? "input-error" : ""}`}><LockKeyhole size={17} /><input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"} placeholder={isRegister ? "At least 8 characters" : "Enter your password"} value={password} onChange={(event) => setPassword(event.target.value)} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? "password-error" : isRegister ? "password-strength" : undefined} /><button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>{errors.password && <span className="field-error" id="password-error">{errors.password}</span>}{isRegister && <div className="strength-wrap" id="password-strength" aria-live="polite"><span className="strength-bars">{[0, 1, 2].map((n) => <i key={n} className={n < strength && password ? `strength-${strength}` : ""} />)}</span><span>{password ? ["Add a number or symbol", "Getting stronger", "Strong password"][Math.max(0, strength - 1)] : "Use 8+ characters and mix character types"}</span></div>}</div>
    {isRegister ? <div className="field"><label htmlFor="confirm">Confirm password</label><div className={`input-wrap ${errors.confirm ? "input-error" : ""}`}><LockKeyhole size={17} /><input id="confirm" name="confirm" type={showConfirm ? "text" : "password"} autoComplete="new-password" placeholder="Enter your password again" aria-invalid={Boolean(errors.confirm)} aria-describedby={errors.confirm ? "confirm-error" : undefined} /><button type="button" className="password-toggle" onClick={() => setShowConfirm(!showConfirm)} aria-label={showConfirm ? "Hide confirmation password" : "Show confirmation password"}>{showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>{errors.confirm && <span className="field-error" id="confirm-error">{errors.confirm}</span>}</div> : <div className="form-options"><label className="remember-option"><input type="checkbox" name="remember" /> <span>Remember me</span></label><a href="#forgot-password" onClick={(event) => { event.preventDefault(); setMessage("Password recovery will be available when authentication is connected."); }}>Forgot password?</a></div>}
    {message && <p className="auth-status" role="status">{message}</p>}
    <button className="button auth-submit" type="submit" disabled={loading}>{loading ? <><span className="button-spinner" /> {isRegister ? "Creating account…" : "Signing in…"}</> : <>{isRegister ? "Create account" : "Log in"} <span aria-hidden="true">→</span></>}</button>
    <p className="auth-switch">{isRegister ? "Already have an account?" : "New to BugForge?"} <Link href={isRegister ? "/login" : "/register"}>{isRegister ? "Log in" : "Create an account"}</Link></p>
    <p className="auth-honesty">Account authentication isn’t configured yet. This form does not send or save your password.</p>
  </form></section>;
}

function Field({ label, name, type = "text", value, onChange, error, autoComplete, placeholder, icon }: { label: string; name: string; type?: string; value?: string; onChange?: (value: string) => void; error?: string; autoComplete: string; placeholder: string; icon: React.ReactNode }) {
  return <div className="field"><label htmlFor={name}>{label}</label><div className={`input-wrap ${error ? "input-error" : ""}`}>{icon}<input id={name} name={name} type={type} value={value} onChange={onChange ? (event) => onChange(event.target.value) : undefined} autoComplete={autoComplete} placeholder={placeholder} aria-invalid={Boolean(error)} aria-describedby={error ? `${name}-error` : undefined} /></div>{error && <span className="field-error" id={`${name}-error`}>{error}</span>}</div>;
}
