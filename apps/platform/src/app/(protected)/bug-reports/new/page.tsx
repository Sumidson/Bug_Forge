import type { Metadata } from "next";
import { BugReportForm } from "@/components/workspace/bug-report-form";
import { isPracticeAppCode } from "@/lib/workspace/practice-apps";

export const metadata: Metadata = { title: "New bug report" };

export default async function NewBugReportPage({ searchParams }: { searchParams: Promise<{ app?: string; version?: string; module?: string }> }) {
  const query = await searchParams;
  const appCode = isPracticeAppCode(query.app) ? query.app : "shopflow";
  const version = query.version && /^\d+\.\d+\.\d+$/.test(query.version) ? query.version : "1.0.0";
  return <div className="workspace-page"><div className="workspace-page-heading"><div><p className="workspace-eyebrow">NEW FINDING</p><h1>Report a bug</h1><p className="workspace-subtitle">Add enough detail for another tester to reproduce what you saw.</p></div></div><BugReportForm heading="Describe the observed behavior" initial={{ title: "", appCode, appVersion: version, module: query.module?.slice(0, 100) ?? "", category: "functional", severity: "medium", priority: "medium", preconditions: "", stepsToReproduce: "", expectedResult: "", actualResult: "", browserDevice: "", environment: "local", reproducibility: "always", additionalNotes: "" }} /></div>;
}
