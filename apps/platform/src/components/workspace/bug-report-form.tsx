"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { ArrowLeft, FilePlus2, Send } from "lucide-react";
import { practiceApps } from "@/lib/workspace/practice-apps";
import { bugCategories, environments, priorities, reproducibilities, severities } from "@/lib/workspace/validation";

export type BugDraft = {
  id?: string; title: string; appCode: string; appVersion: string; module: string; category: string; severity: string; priority: string;
  preconditions: string; stepsToReproduce: string; expectedResult: string; actualResult: string; browserDevice: string;
  environment: string; reproducibility: string; additionalNotes: string;
};

const labels: Record<string, string> = { ui: "UI", functional: "Functional", api: "API", validation: "Validation", performance: "Performance", accessibility: "Accessibility", business_logic: "Business logic" };

export function BugReportForm({ initial, heading }: { initial?: BugDraft; heading: string }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const submitLock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reportId, setReportId] = useState(initial?.id ?? "");
  const [files, setFiles] = useState<File[]>([]);
  const [values, setValues] = useState<BugDraft>({ title: "", appCode: "shopflow", appVersion: "1.0.0", module: "", category: "functional", severity: "medium", priority: "medium", preconditions: "", stepsToReproduce: "", expectedResult: "", actualResult: "", browserDevice: "", environment: "local", reproducibility: "always", additionalNotes: "", ...initial });
  function change(key: keyof BugDraft, value: string) {
    setValues((current) => ({ ...current, [key]: key === "appCode" ? value : value }));
    if (key === "appCode") setValues((current) => ({ ...current, appCode: value, appVersion: "1.0.0" }));
  }
  async function save(submit: boolean, event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (submitLock.current) return;
    submitLock.current = true;
    setBusy(true); setError("");
    try {
      const body = { ...values };
      delete body.id;
      const response = reportId
        ? await fetch(`/api/bug-reports/${reportId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
        : await fetch("/api/bug-reports", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save the report.");
      const id = reportId || result.id;
      setReportId(id);
      for (const file of files) {
        const upload = new FormData(); upload.set("file", file);
        const uploadResponse = await fetch(`/api/bug-reports/${id}/attachments`, { method: "POST", body: upload });
        const uploadResult = await uploadResponse.json();
        if (!uploadResponse.ok) throw new Error(uploadResult.error || `Could not upload ${file.name}.`);
      }
      if (submit) {
        const submitResponse = await fetch(`/api/bug-reports/${id}/submit`, { method: "POST" });
        const submitResult = await submitResponse.json();
        if (!submitResponse.ok) throw new Error(submitResult.error || "Could not submit the report.");
      }
      router.push(`/bug-reports/${id}`); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not save the report."); }
    finally { submitLock.current = false; setBusy(false); }
  }
  const input = (key: keyof BugDraft, label: string, required = false, maxLength?: number) => <label className="qa-field">{label}<input value={String(values[key])} onChange={(event) => change(key, event.target.value)} required={required} maxLength={maxLength} /></label>;
  const text = (key: keyof BugDraft, label: string, required = false, maxLength = 5000) => <label className="qa-field qa-field-wide">{label}<textarea value={String(values[key])} onChange={(event) => change(key, event.target.value)} required={required} maxLength={maxLength} rows={key === "stepsToReproduce" ? 5 : 3} /></label>;
  const select = (key: keyof BugDraft, label: string, choices: readonly string[], names?: Record<string, string>) => <label className="qa-field">{label}<select value={String(values[key])} onChange={(event) => change(key, event.target.value)}>{choices.map((choice) => <option value={choice} key={choice}>{names?.[choice] || choice.replaceAll("_", " ")}</option>)}</select></label>;
  return <form className="qa-form-card" onSubmit={(event) => save(false, event)}>
    <div className="qa-form-intro"><div><p className="workspace-eyebrow">BUG REPORT DETAILS</p><h2>{heading}</h2><p>Describe what you observed. Drafts are private to your account until you submit them.</p></div><Link className="qa-back-link" href="/bug-reports"><ArrowLeft size={15} /> All reports</Link></div>
    <div className="qa-form-grid">
      {input("title", "Bug title", true, 160)}
      <label className="qa-field">Application<select value={values.appCode} onChange={(event) => change("appCode", event.target.value)}>{practiceApps.map((app) => <option value={app.code} key={app.code}>{app.name}</option>)}</select></label>
      {input("appVersion", "Application version", true, 32)}{input("module", "Affected module", true, 100)}
      {select("category", "Bug category", bugCategories, labels)}{select("severity", "Severity", severities)}{select("priority", "Priority", priorities)}
      {text("preconditions", "Preconditions", false)}{text("stepsToReproduce", "Steps to reproduce", true, 10000)}{text("expectedResult", "Expected result", true)}{text("actualResult", "Actual result", true)}
      {input("browserDevice", "Browser and device", false, 300)}{select("environment", "Environment", environments)}{select("reproducibility", "Reproducibility", reproducibilities)}{text("additionalNotes", "Additional notes", false)}
      <div className="qa-field qa-field-wide"><span>Evidence attachment</span><input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,application/pdf" multiple onChange={(event) => setFiles(Array.from(event.target.files ?? []))} /><small>PNG, JPEG, WebP, or PDF. Up to 5 MB per file. Uploads are private to your account.</small>{files.length > 0 && <p className="qa-file-list">{files.map((file) => file.name).join(" · ")}</p>}</div>
    </div>
    {error && <p className="qa-form-error" role="alert">{error}</p>}
    <div className="qa-form-actions"><button className="button button-outline" type="submit" disabled={busy}><FilePlus2 size={16} />{busy ? "Saving…" : "Save draft"}</button><button className="button" type="button" disabled={busy} onClick={() => save(true)}><Send size={15} />{busy ? "Submitting…" : "Submit report"}</button></div>
  </form>;
}
