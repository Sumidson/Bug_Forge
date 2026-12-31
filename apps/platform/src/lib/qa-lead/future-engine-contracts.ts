export type ValidationFinding = { code: string; message: string; field?: string; severity: "info" | "warning" | "error" };
export type ValidationResult = { valid: boolean; findings: ValidationFinding[] };
export type DuplicateMatch = { recordId: string; confidence: number; reason: string };
export type ScoreInput = { completedAssignments: number; difficulty: "beginner" | "intermediate" | "advanced"; reviewedDeliverables: number };
export type ReleaseDecisionInput = { releaseId: string; candidateReportIds: string[]; retestResults: Array<"passed" | "failed" | "blocked" | "not_run"> };

export interface DeterministicBugValidator {
  validate(report: Readonly<Record<string, unknown>>): ValidationResult;
}
export interface DuplicateDetector {
  findMatches(report: Readonly<Record<string, unknown>>): Promise<DuplicateMatch[]>;
}
export interface LearnerScoringEngine {
  score(input: Readonly<ScoreInput>): number;
}
export interface ReleaseManager {
  summarizeReadiness(input: Readonly<ReleaseDecisionInput>): ValidationResult;
}
