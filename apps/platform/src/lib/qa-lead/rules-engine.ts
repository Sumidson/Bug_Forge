import "server-only";

export type Difficulty = "beginner" | "intermediate" | "advanced";
export type AssignmentStatus = "assigned" | "in_progress" | "submitted" | "under_review" | "revision_required" | "completed";
export const assignmentTransitions: Record<AssignmentStatus, AssignmentStatus[]> = {
  assigned: ["in_progress"], in_progress: ["submitted"], submitted: ["under_review"],
  under_review: ["revision_required", "completed"], revision_required: ["in_progress"], completed: [],
};
export function canTransition(from: string, to: string) {
  return Object.hasOwn(assignmentTransitions, from) && assignmentTransitions[from as AssignmentStatus].includes(to as AssignmentStatus);
}
export type BugReportFeedback = { qualityScore: number; strengths: string[]; missingFields: string[]; improvements: string[]; severityFeedback: string; priorityFeedback: string; recommendedNextSteps: string[] };
export type TestCaseFeedback = { qualityScore: number; strengths: string[]; missingFields: string[]; improvements: string[]; coverageNotes: string[]; recommendedNextSteps: string[] };
function safeArray(value: unknown, max = 6): string[] { return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(0, max).map((item) => item.slice(0, 500)) : []; }
function safeText(value: unknown, fallback = "Review this detail against the application requirements."): string { return typeof value === "string" && value.trim() ? value.trim().slice(0, 800) : fallback; }
export function validateBugFeedback(value: unknown): BugReportFeedback | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  if (typeof data.qualityScore !== "number" || !Number.isFinite(data.qualityScore)) return null;
  return { qualityScore: Math.max(0, Math.min(100, Math.round(data.qualityScore))), strengths: safeArray(data.strengths), missingFields: safeArray(data.missingFields), improvements: safeArray(data.improvements), severityFeedback: safeText(data.severityFeedback), priorityFeedback: safeText(data.priorityFeedback), recommendedNextSteps: safeArray(data.recommendedNextSteps) };
}
export function validateTestFeedback(value: unknown): TestCaseFeedback | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  if (typeof data.qualityScore !== "number" || !Number.isFinite(data.qualityScore)) return null;
  return { qualityScore: Math.max(0, Math.min(100, Math.round(data.qualityScore))), strengths: safeArray(data.strengths), missingFields: safeArray(data.missingFields), improvements: safeArray(data.improvements), coverageNotes: safeArray(data.coverageNotes), recommendedNextSteps: safeArray(data.recommendedNextSteps) };
}
export function ruleChatReply(message: string, experience: string, assignmentTitle?: string) {
  const normalized = message.toLowerCase();
  const lead = assignmentTitle ? "For “" + assignmentTitle + "”, " : "";
  const level = experience === "beginner" || !experience ? "Start with one clear user goal and test the normal path first." : "Choose a risk, then compare a normal path with a meaningful boundary or failure path.";
  let tip = "Write down the precondition, exact actions, expected result, and what you actually observed.";
  if (/severity|priority/.test(normalized)) tip = "Severity describes impact; priority describes how soon the team should address it. Explain user impact and frequency separately.";
  else if (/boundary|edge/.test(normalized)) tip = "For a numeric field, try just below, at, and just above each documented limit. Include zero and blank only when meaningful.";
  else if (/api|status code|endpoint/.test(normalized)) tip = "Check the request, status code, response shape, validation behavior, and whether a rejected request changed state.";
  else if (/regression|retest/.test(normalized)) tip = "Retesting checks the specific fix; regression checks nearby behavior that could have been affected.";
  else if (/playwright|automation/.test(normalized)) tip = "Automate stable, repeatable user journeys first. Assert user-visible outcomes and keep test data isolated.";
  else if (/accessib/.test(normalized)) tip = "Try keyboard-only navigation, visible focus, meaningful accessible names, and announced error/status messages.";
  else if (/test case|scenario/.test(normalized)) tip = "Keep a test case focused on one outcome. Include test data and a clear expected result for each action.";
  return lead + level + " " + tip + (assignmentTitle ? " Keep the result reproducible, and link your work to the assignment." : " Share the flow and expected behavior for more specific guidance.");
}
export function ruleBugFeedback(report: Record<string, unknown>): BugReportFeedback {
  const fields: Array<[string, string]> = [["Title","title"],["Preconditions","preconditions"],["Reproduction steps","steps_to_reproduce"],["Expected result","expected_result"],["Actual result","actual_result"],["Browser or device","browser_device"]];
  const missingFields = fields.filter(([, key]) => !String(report[key] ?? "").trim()).map(([label]) => label);
  const filled = fields.length - missingFields.length;
  const title = String(report.title ?? ""), steps = String(report.steps_to_reproduce ?? ""), expected = String(report.expected_result ?? ""), actual = String(report.actual_result ?? "");
  const score = Math.round((filled / fields.length) * 65 + (Math.min(steps.length, 240) / 240) * 15 + (Math.min(expected.length + actual.length, 180) / 180) * 20);
  return { qualityScore: Math.max(0,Math.min(100,score)), strengths: [title.length >= 12 ? "The title gives a useful starting point." : "",steps.length >= 40 ? "The reproduction steps include useful detail." : ""].filter(Boolean), missingFields,
    improvements: [steps && !/\\b\\d+[.)]/.test(steps) ? "Number the reproduction steps so another tester can follow them in order." : "",expected && actual && expected.trim().toLowerCase() === actual.trim().toLowerCase() ? "Clarify the difference between expected and observed outcomes." : "","Keep the report focused on one issue and include only evidence needed to reproduce it."].filter(Boolean),
    severityFeedback: "Explain affected user task, scope, and any workaround. Severity remains a learner-proposed value.", priorityFeedback: "Explain urgency, frequency, and release context separately from severity. Priority is not automatically changed.", recommendedNextSteps: ["Recheck behavior once with the same steps.","Add an evidence reference if it helps reproduce the issue."] };
}
export function ruleTestFeedback(testCase: Record<string, unknown>, steps: Array<Record<string, unknown>>): TestCaseFeedback {
  const missingFields: string[] = [];
  if (!String(testCase.scenario ?? "").trim()) missingFields.push("Objective or scenario");
  if (!String(testCase.preconditions ?? "").trim()) missingFields.push("Preconditions");
  if (!String(testCase.test_data ?? "").trim()) missingFields.push("Test data");
  if (!steps.length) missingFields.push("Ordered test steps");
  if (steps.some((step) => !String(step.expected_result ?? "").trim())) missingFields.push("Expected result for each step");
  const hasNegative = /negative|invalid|reject|empty|boundary|limit/i.test(String(testCase.scenario ?? "") + " " + steps.map((s) => s.action).join(" "));
  return { qualityScore: Math.max(0,100 - missingFields.length * 13 - (steps.length < 2 ? 10 : 0)), strengths: steps.length >= 2 ? ["The case has multiple steps that can be reviewed in sequence."] : [], missingFields, improvements: ["Make expected results observable, such as a message, state change, or response value."], coverageNotes: [hasNegative ? "The description appears to include negative or boundary coverage; confirm the actual inputs." : "Add a negative or boundary case where requirements support one.","AI review does not execute the test or verify its outcome."], recommendedNextSteps: ["Run the case in the practice application and record the actual outcome.","Keep test data fictional and repeatable."] };
}
