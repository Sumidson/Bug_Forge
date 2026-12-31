"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Play } from "lucide-react";

type BugOption = { id: string; title: string };

export function TestExecutionForm({ testCaseId, bugs }: { testCaseId: string; bugs: BugOption[] }) {
  const router = useRouter();
  const [status, setStatus] = useState("passed");
  const [actual, setActual] = useState("");
  const [device, setDevice] = useState("");
  const [bugId, setBugId] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch(`/api/test-cases/${testCaseId}/execute`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ status, actualResult: actual, browserDevice: device, bugReportId: bugId || null }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not record execution.");
      for (const file of files) {
        const form = new FormData(); form.set("file", file);
        const upload = await fetch(`/api/test-executions/${result.id}/attachments`, { method: "POST", body: form });
        const uploaded = await upload.json();
        if (!upload.ok) throw new Error(uploaded.error || `Could not upload ${file.name}.`);
      }
      setActual(""); setDevice(""); setBugId(""); setFiles([]); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not record execution."); }
    finally { setBusy(false); }
  }
  return <form className="qa-execution-form" onSubmit={submit}><div className="qa-steps-head"><div><p className="workspace-eyebrow">NEW RUN</p><h3>Record an execution</h3></div></div><div className="qa-execution-fields"><label className="qa-field">Result<select value={status} onChange={(event) => { setStatus(event.target.value); if (event.target.value !== "failed") setBugId(""); }}><option value="not_run">Not run</option><option value="passed">Passed</option><option value="failed">Failed</option><option value="blocked">Blocked</option><option value="skipped">Skipped</option></select></label><label className="qa-field">Browser and device<input value={device} onChange={(event) => setDevice(event.target.value)} maxLength={300} placeholder="e.g. Chrome on Windows" /></label>{status === "failed" && bugs.length > 0 && <label className="qa-field qa-field-wide">Associated bug report (optional)<select value={bugId} onChange={(event) => setBugId(event.target.value)}><option value="">No linked report</option>{bugs.map((bug) => <option value={bug.id} key={bug.id}>{bug.title}</option>)}</select></label>}<label className="qa-field qa-field-wide">Actual result or notes<textarea value={actual} onChange={(event) => setActual(event.target.value)} maxLength={10000} rows={3} required={status === "passed" || status === "failed"} /></label><label className="qa-field qa-field-wide">Evidence<input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" multiple onChange={(event) => setFiles(Array.from(event.target.files ?? []))} /><small>PNG, JPEG, WebP, or PDF up to 5 MB each. Evidence is private.</small></label></div>{error && <p className="qa-form-error" role="alert">{error}</p>}<button className="button button-small" type="submit" disabled={busy}><Play size={14} />{busy ? "Recording…" : "Record execution"}</button></form>;
}
