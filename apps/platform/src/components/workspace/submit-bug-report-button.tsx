"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";

export function SubmitBugReportButton({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit() {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/bug-reports/${id}/submit`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not submit report.");
      router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not submit report."); }
    finally { setBusy(false); }
  }
  return <div><button className="button" type="button" onClick={submit} disabled={busy}><Send size={15} />{busy ? "Submitting…" : "Submit"}</button>{error && <p className="qa-inline-error" role="alert">{error}</p>}</div>;
}
