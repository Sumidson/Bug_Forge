import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TestCaseForm, type CaseValues } from "@/components/workspace/test-case-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Edit test case" };

export default async function EditTestCasePage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  if (!supabase) return null;
  const { id } = await params;
  const [{ data: item, error }, { data: steps }] = await Promise.all([
    supabase.from("test_cases").select("id,case_key,title,app_code,app_version,module,scenario,test_type,priority,preconditions,test_data,postconditions,status").eq("id", id).maybeSingle(),
    supabase.from("test_case_steps").select("action,expected_result,step_order").eq("test_case_id", id).order("step_order"),
  ]);
  if (error) return <div className="workspace-inline-notice"><p>Test case data is unavailable. Apply the QA workspace migration.</p></div>;
  if (!item) notFound();
  const initial: CaseValues = { id: item.id, title: item.title, appCode: item.app_code, appVersion: item.app_version, module: item.module, scenario: item.scenario, testType: item.test_type, priority: item.priority, preconditions: item.preconditions, testData: item.test_data, postconditions: item.postconditions, status: item.status, steps: (steps ?? []).map((step) => ({ action: step.action, expectedResult: step.expected_result })) };
  return <div className="workspace-page"><div className="workspace-page-heading"><div><p className="workspace-eyebrow">{item.case_key}</p><h1>Edit test case</h1><p className="workspace-subtitle">Update the case while preserving previous execution records.</p></div></div><TestCaseForm heading="Update the test design" initial={initial} /></div>;
}
