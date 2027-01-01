"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export type AdminField = { name: string; label: string; type?: "text" | "number" | "email" | "date" | "select" | "textarea" | "hidden"; required?: boolean; defaultValue?: string | number; placeholder?: string; options?: Array<{ value: string; label: string }>; rows?: number };

export function AdminActionForm({ action, fields, submitLabel, compact = false }: { action: string; fields: AdminField[]; submitLabel: string; compact?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const payload = Object.fromEntries(new FormData(event.currentTarget).entries());
      const response = await fetch("/api/admin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, ...payload }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) { setError(result.error || "Admin action failed."); return; }
      setMessage("Saved."); router.refresh();
    } catch {
      setError("The admin action could not reach the platform. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return <form className={`admin-action-form ${compact ? "is-compact" : ""}`} onSubmit={submit}>{fields.map((field) => field.type === "hidden" ? <input key={field.name} name={field.name} type="hidden" value={field.defaultValue ?? ""} /> : <label className="workspace-field" key={field.name}>{field.label}{field.type === "textarea" ? <textarea name={field.name} defaultValue={field.defaultValue} placeholder={field.placeholder} rows={field.rows ?? 3} required={field.required} /> : field.type === "select" ? <select name={field.name} defaultValue={String(field.defaultValue ?? "")} required={field.required}>{field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : <input name={field.name} type={field.type ?? "text"} defaultValue={field.defaultValue} placeholder={field.placeholder} required={field.required} />}</label>)}<button className="button button-small" disabled={busy}>{busy ? "Saving…" : submitLabel}</button>{error && <p className="workspace-form-message is-error" role="alert">{error}</p>}{message && <p className="workspace-form-message" role="status">{message}</p>}</form>;
}
