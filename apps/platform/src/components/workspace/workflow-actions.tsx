"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, LoaderCircle } from "lucide-react";

type Props = { reportId: string; status: string };
const nextAction: Record<string, { action: string; label: string }> = {
  verified: { action: "start", label: "Assign to simulated developer" },
  accepted: { action: "start", label: "Assign to simulated developer" },
  assigned: { action: "start", label: "Start developer work" },
  in_progress: { action: "fix", label: "Simulate deterministic fix" },
  fixed: { action: "ready_for_retest", label: "Send fix for retest" },
  reopened: { action: "start", label: "Resume developer work" },
};

export function DeveloperWorkflowActions({ reportId, status }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const next = nextAction[status];
  if (!next) return <p className="workspace-data-note">Developer workflow: {status.replaceAll("_", " ")}.</p>;
  async function advance() {
    setBusy(true); setError(""); setNotice("");
    const response = await fetch("/api/workflow", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "developer", reportId, result: next.action }) });
    const result = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) { setError(result.error || "Could not advance the developer workflow."); return; }
    setNotice("Workflow updated. The change is recorded in your activity history.");
    router.refresh();
  }
  return <div className="qa-action-box"><p>The simulated developer progresses only through these deterministic workflow stages.</p><button className="button button-small" type="button" disabled={busy} onClick={advance}>{busy ? <LoaderCircle size={15} className="spin" /> : <ArrowRight size={15} />}{next.label}</button>{error && <p role="alert" className="workspace-form-message is-error">{error}</p>}{notice && <p role="status" className="workspace-form-message"><CheckCircle2 size={15} />{notice}</p>}</div>;
}

type RetestProps = { id: string; status: string };
export function RetestActions({ id, status }: RetestProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [started, setStarted] = useState(status === "in_progress");
  async function start() {
    setBusy(true); setError("");
    const response = await fetch("/api/workflow", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "start_retest", retestId: id }) });
    const data = await response.json().catch(() => ({})); setBusy(false);
    if (!response.ok) { setError(data.error || "Could not start retest."); return; }
    setStarted(true); router.refresh();
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/workflow", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "submit_retest", retestId: id, result: form.get("result"), notes: form.get("notes"), evidenceReference: form.get("evidence") || "" }) });
    const data = await response.json().catch(() => ({})); setBusy(false);
    if (!response.ok) { setError(data.error || "Could not record retest."); return; }
    router.refresh();
  }
  if (status === "passed" || status === "failed") return <div className="qa-action-box"><strong>Retest {status}</strong><p className="workspace-data-note">{status === "passed" ? "The defect is closed." : "The defect is reopened and returned to the simulated developer."}</p></div>;
  if (!started) return <div className="qa-action-box"><button className="button button-small" type="button" disabled={busy} onClick={start}>{busy ? "Starting…" : "Start retest"}</button>{error && <p role="alert" className="workspace-form-message is-error">{error}</p>}</div>;
  return <form className="qa-action-box qa-submit-assignment" onSubmit={submit}><label className="workspace-field">Result<select name="result"><option value="passed">Pass</option><option value="failed">Fail</option><option value="blocked">Blocked</option></select></label><label className="workspace-field">Testing notes<textarea name="notes" rows={3} required maxLength={5000} placeholder="What did you verify in the fixed release?" /></label><label className="workspace-field">Evidence reference<input name="evidence" maxLength={1000} placeholder="Optional URL or evidence filename" /></label><button className="button button-small" disabled={busy}>{busy ? <LoaderCircle size={15} className="spin" /> : <CheckCircle2 size={15} />}Record retest result</button>{error && <p role="alert" className="workspace-form-message is-error">{error}</p>}</form>;
}

type CaseOption = { id: string; case_key: string; title: string };
type RegressionProps = { id: string; testCaseId: string | null; cases: CaseOption[]; latestResult: string | null };
export function RegressionActions({ id, testCaseId, cases, latestResult }: RegressionProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/workflow", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "regression", regressionId: id, testCaseId: form.get("testCaseId") || testCaseId, result: form.get("result"), notes: form.get("notes") || "" }) });
    const data = await response.json().catch(() => ({})); setBusy(false);
    if (!response.ok) { setError(data.error || "Could not record regression result."); return; }
    router.refresh();
  }
  return <form className="qa-action-box qa-submit-assignment" onSubmit={submit}>{!testCaseId && <label className="workspace-field">Related test case<select name="testCaseId" required defaultValue=""><option value="">Choose a case in this module</option>{cases.map((item) => <option key={item.id} value={item.id}>{item.case_key} · {item.title}</option>)}</select></label>}<label className="workspace-field">Result<select name="result" defaultValue="passed"><option value="passed">Pass</option><option value="failed">Fail</option><option value="blocked">Blocked</option><option value="not_run">Not run</option></select></label><label className="workspace-field">Testing notes<textarea name="notes" rows={2} maxLength={5000} placeholder="Optional execution notes" /></label><button className="button button-small" disabled={busy}>{busy ? "Recording…" : "Record regression run"}</button>{latestResult && <p className="workspace-data-note">Latest result: {latestResult.replaceAll("_", " ")}</p>}{error && <p role="alert" className="workspace-form-message is-error">{error}</p>}</form>;
}
