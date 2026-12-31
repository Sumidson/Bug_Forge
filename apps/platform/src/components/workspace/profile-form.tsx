"use client";

import { useState, type FormEvent } from "react";
import { Save } from "lucide-react";

type Profile = { fullName: string; experience: string; github: string; linkedin: string };

export function ProfileForm({ email, createdAt, initial }: { email: string; createdAt: string; initial: Profile }) {
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setFailed(false);
    try {
      const response = await fetch("/api/profile", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(values) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save your profile.");
      setMessage("Profile saved.");
    } catch (error) { setFailed(true); setMessage(error instanceof Error ? error.message : "Could not save your profile."); }
    finally { setBusy(false); }
  }
  const field = (key: keyof Profile) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setValues((current) => ({ ...current, [key]: event.target.value }));
  const displayName = values.fullName.trim() || email.split("@")[0] || "QA learner";
  const initials = displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const joined = new Date(createdAt);
  const joinedLabel = Number.isNaN(joined.valueOf()) ? "Not available" : new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(joined);
  return <div className="workspace-profile-layout"><aside className="workspace-profile-summary"><div className="workspace-profile-avatar" aria-label={`${initials} avatar`}>{initials}</div><h2>{displayName}</h2><p>{email}</p><dl><div><dt>Member since</dt><dd>{joinedLabel}</dd></div></dl></aside><form className="workspace-form-card" onSubmit={submit}><div className="workspace-form-grid"><label className="workspace-field">Full name<input name="fullName" autoComplete="name" maxLength={100} value={values.fullName} onChange={field("fullName")} required /></label><label className="workspace-field">Email address<input value={email} readOnly aria-readonly="true" /><small>Email is managed by your sign-in account.</small></label><label className="workspace-field">QA experience<select value={values.experience} onChange={field("experience")}><option value="">Choose an option</option><option value="beginner">Just getting started</option><option value="some">Some experience</option><option value="experienced">Experienced</option></select></label><label className="workspace-field">GitHub profile<input type="url" inputMode="url" maxLength={300} placeholder="https://github.com/username" value={values.github} onChange={field("github")} /></label><label className="workspace-field">LinkedIn profile<input type="url" inputMode="url" maxLength={300} placeholder="https://www.linkedin.com/in/username" value={values.linkedin} onChange={field("linkedin")} /></label></div><div className="workspace-form-actions">{message && <p className={`workspace-form-message ${failed ? "is-error" : ""}`} role={failed ? "alert" : "status"}>{message}</p>}<button className="button" type="submit" disabled={busy}><Save size={16} />{busy ? "Saving…" : "Save profile"}</button></div></form></div>;
}
