import type { Metadata } from "next";
import { TestCaseForm } from "@/components/workspace/test-case-form";
import { isPracticeAppCode } from "@/lib/workspace/practice-apps";

export const metadata: Metadata = { title: "New test case" };

export default async function NewTestCasePage({ searchParams }: { searchParams: Promise<{ app?: string; module?: string }> }) {
  const query = await searchParams;
  const appCode = isPracticeAppCode(query.app) ? query.app : "shopflow";
  return <div className="workspace-page"><div className="workspace-page-heading"><div><p className="workspace-eyebrow">NEW TEST DESIGN</p><h1>Create test case</h1><p className="workspace-subtitle">Build an ordered scenario that can be run more than once.</p></div></div><TestCaseForm heading="Define the test" initial={{ title: "", appCode, appVersion: "1.0.0", module: query.module?.slice(0, 100) ?? "", scenario: "", testType: "functional", priority: "medium", preconditions: "", testData: "", postconditions: "", status: "draft", steps: [{ action: "", expectedResult: "" }] }} /></div>;
}
