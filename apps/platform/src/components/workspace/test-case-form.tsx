"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import { practiceApps } from "@/lib/workspace/practice-apps";
import { testPriorities, testTypes } from "@/lib/workspace/validation";

export type CaseStep = { action: string; expectedResult: string };
export type CaseValues = { id?: string; title: string; appCode: string; appVersion: string; module: string; scenario: string; testType: string; priority: string; preconditions: string; testData: string; postconditions: string; status: string; steps: CaseStep[] };

export function TestCaseForm({ initial, heading }: { initial?: CaseValues; heading: string }) {
  const router = useRouter();
  const submitLock = useRef(false);
  const [values, setValues] = useState<CaseValues>({ title: "", appCode: "shopflow", appVersion: "1.0.0", module: "", scenario: "", testType: "functional", priority: "medium", preconditions: "", testData: "", postconditions: "", status: "draft", steps: [{ action: "", expectedResult: "" }], ...initial });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function set(key: keyof CaseValues, value: string) { setValues((old) => ({ ...old, [key]: value })); }
  function step(index: number, key: keyof CaseStep, value: string) { setValues((old) => ({ ...old, steps: old.steps.map((item, i) => i === index ? { ...item, [key]: value } : item) })); }
  async function save(status: "draft" | "ready", event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (submitLock.current) return;
    submitLock.current = true;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/test-cases/save", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...values, status }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save this test case.");
      router.push(`/test-cases/${result.id}`); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not save this test case."); }
    finally { submitLock.current = false; setBusy(false); }
  }
  return <form className="qa-form-card" onSubmit={(event) => save("draft", event)}><div className="qa-form-intro"><div><p className="workspace-eyebrow">TEST DESIGN</p><h2>{heading}</h2><p>Write steps with a clear action and an observable expected result.</p></div><Link className="qa-back-link" href="/test-cases"><ArrowLeft size={15} /> All cases</Link></div>
    <div className="qa-form-grid"><label className="qa-field qa-field-wide">Test case title<input value={values.title} onChange={(event) => set("title", event.target.value)} minLength={5} maxLength={160} required /></label><label className="qa-field">Application<select value={values.appCode} onChange={(event) => setValues((old) => ({ ...old, appCode: event.target.value, appVersion: "1.0.0" }))}>{practiceApps.map((app) => <option key={app.code} value={app.code}>{app.name}</option>)}</select></label><label className="qa-field">Version<input value={values.appVersion} onChange={(event) => set("appVersion", event.target.value)} maxLength={32} required /></label><label className="qa-field">Module<input value={values.module} onChange={(event) => set("module", event.target.value)} maxLength={100} required /></label><label className="qa-field">Test type<select value={values.testType} onChange={(event) => set("testType", event.target.value)}>{testTypes.map((item) => <option value={item} key={item}>{item.replaceAll("_", " ")}</option>)}</select></label><label className="qa-field">Priority<select value={values.priority} onChange={(event) => set("priority", event.target.value)}>{testPriorities.map((item) => <option value={item} key={item}>{item}</option>)}</select></label><label className="qa-field qa-field-wide">Test scenario<textarea value={values.scenario} onChange={(event) => set("scenario", event.target.value)} maxLength={5000} rows={3} required /></label><label className="qa-field qa-field-wide">Preconditions<textarea value={values.preconditions} onChange={(event) => set("preconditions", event.target.value)} maxLength={5000} rows={2} /></label><label className="qa-field qa-field-wide">Test data<textarea value={values.testData} onChange={(event) => set("testData", event.target.value)} maxLength={5000} rows={2} /></label><label className="qa-field qa-field-wide">Postconditions<textarea value={values.postconditions} onChange={(event) => set("postconditions", event.target.value)} maxLength={5000} rows={2} /></label></div>
    <div className="qa-steps-editor"><div className="qa-steps-head"><div><p className="workspace-eyebrow">ORDERED ACTIONS</p><h3>Test steps</h3></div><button className="button button-outline button-small" type="button" disabled={values.steps.length >= 30} onClick={() => setValues((old) => ({ ...old, steps: [...old.steps, { action: "", expectedResult: "" }] }))}><Plus size={14} /> Add step</button></div>{values.steps.map((item, index) => <div className="qa-step-edit-row" key={index}><span className="qa-step-number">{index + 1}</span><label className="qa-field">Action<input value={item.action} onChange={(event) => step(index, "action", event.target.value)} maxLength={2000} required /></label><label className="qa-field">Expected result<input value={item.expectedResult} onChange={(event) => step(index, "expectedResult", event.target.value)} maxLength={2000} required /></label><button className="qa-remove-step" type="button" disabled={values.steps.length <= 1} aria-label={`Remove step ${index + 1}`} onClick={() => setValues((old) => ({ ...old, steps: old.steps.filter((_, i) => i !== index) }))}><Trash2 size={15} /></button></div>)}</div>
    {error && <p className="qa-form-error" role="alert">{error}</p>}<div className="qa-form-actions"><button className="button button-outline" type="submit" disabled={busy}><Save size={15} />{busy ? "Saving…" : "Save draft"}</button><button className="button" type="button" disabled={busy} onClick={() => save("ready")}><Save size={15} />{busy ? "Saving…" : "Save case"}</button></div>
  </form>;
}
