export const bugCategories = ["ui", "functional", "api", "validation", "performance", "accessibility", "business_logic"] as const;
export const severities = ["critical", "high", "medium", "low", "trivial"] as const;
export const priorities = ["urgent", "high", "medium", "low"] as const;
export const environments = ["local", "staging", "production", "other"] as const;
export const reproducibilities = ["always", "often", "intermittent", "once"] as const;
export const testTypes = ["functional", "ui", "api", "validation", "accessibility", "regression", "smoke", "negative"] as const;
export const testPriorities = ["high", "medium", "low"] as const;
export const executionStatuses = ["not_run", "passed", "failed", "blocked", "skipped"] as const;

export function validString(value: unknown, min: number, max: number): value is string {
  return typeof value === "string" && value.trim().length >= min && value.length <= max;
}

export function validChoice<T extends readonly string[]>(value: unknown, choices: T): value is T[number] {
  return typeof value === "string" && choices.includes(value);
}

export async function validEvidenceFile(file: File) {
  if (file.size <= 0 || file.size > 5 * 1024 * 1024) return false;
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const starts = (...signature: number[]) => signature.every((byte, index) => bytes[index] === byte);
  const textAt = (offset: number, text: string) => text.split("").every((char, index) => bytes[offset + index] === char.charCodeAt(0));
  const validType =
    (file.type === "image/png" && starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) ||
    (file.type === "image/jpeg" && starts(0xff, 0xd8, 0xff)) ||
    (file.type === "image/webp" && textAt(0, "RIFF") && textAt(8, "WEBP")) ||
    (file.type === "application/pdf" && textAt(0, "%PDF-"));
  return validType;
}
