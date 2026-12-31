import "server-only";

import { createHash } from "node:crypto";
import Groq from "groq-sdk";

export type ProviderResult = { text: string; provider: "groq" | "rules" };
const cooldowns = new Map<string, number>();
const timeoutMs = Math.min(30000, Math.max(3000, Number(process.env.GROQ_TIMEOUT_MS) || 12000));
const model = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-20b";
const MAX_KEYS = 10;

function configuredKeys() {
  if ((process.env.LLM_PROVIDER || "groq").toLowerCase() !== "groq") return [];
  const backups = Object.entries(process.env)
    .map(([name, value]) => ({ name, value: value?.trim() }))
    .filter((item): item is { name: string; value: string } => /^GROQ_BACKUP_API_KEY_\d+$/.test(item.name) && Boolean(item.value))
    .sort((a, b) => Number(a.name.split("_").at(-1)) - Number(b.name.split("_").at(-1)));
  return [{ name: "GROQ_API_KEY", value: process.env.GROQ_API_KEY?.trim() || "" }, ...backups].filter((item) => item.value).slice(0, MAX_KEYS);
}
function keyId(value: string) { return createHash("sha256").update(value).digest("hex").slice(0, 16); }
function statusOf(error: unknown) {
  if (!error || typeof error !== "object") return 0;
  const record = error as Record<string, unknown>;
  return Number(record.status ?? record.statusCode ?? (typeof record.error === "object" && record.error ? (record.error as Record<string, unknown>).code : 0) ?? 0);
}
function eligible(error: unknown) {
  const status = statusOf(error);
  if (status === 400 || status === 404 || status === 429) return false;
  if (status === 401 || status === 403 || status >= 500) return true;
  return error instanceof TypeError || (error instanceof Error && /timeout|fetch|network|socket|connect/i.test(error.message));
}
function cooldownFor(error: unknown) {
  const status = statusOf(error);
  return status === 401 || status === 403 ? 300_000 : 20_000;
}
function createClient(key: string) {
  return new Groq({ apiKey: key, timeout: timeoutMs, maxRetries: 0 });
}
function messages(input: string, systemInstruction: string) {
  return [{ role: "system" as const, content: systemInstruction }, { role: "user" as const, content: input }];
}
async function runWithKey(key: string, input: string, systemInstruction: string, jsonSchema?: Record<string, unknown>) {
  const response = await createClient(key).chat.completions.create({
    model,
    messages: messages(input, systemInstruction),
    max_completion_tokens: jsonSchema ? 900 : 500,
    ...(jsonSchema ? { response_format: { type: "json_object" as const } } : {}),
  });
  return response.choices[0]?.message?.content?.trim() || "";
}
export async function askGroq(input: string, systemInstruction: string, jsonSchema?: Record<string, unknown>): Promise<ProviderResult> {
  const keys = configuredKeys();
  for (const entry of keys) {
    const id = keyId(entry.value);
    if ((cooldowns.get(id) ?? 0) > Date.now()) continue;
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const text = await runWithKey(entry.value, input, systemInstruction, jsonSchema);
        cooldowns.delete(id);
        return { text, provider: "groq" };
      } catch (error) {
        lastError = error;
        if (!eligible(error)) throw error;
        if (attempt < 2 && (statusOf(error) >= 500 || statusOf(error) === 0)) await new Promise((resolve) => setTimeout(resolve, Math.min(1000, 250 * 2 ** attempt)));
        else break;
      }
    }
    cooldowns.set(id, Date.now() + cooldownFor(lastError));
  }
  return { text: "", provider: "rules" };
}
export async function* streamGroq(input: string, systemInstruction: string): AsyncGenerator<string> {
  for (const entry of configuredKeys()) {
    const id = keyId(entry.value);
    if ((cooldowns.get(id) ?? 0) > Date.now()) continue;
    let lastError: unknown;
    let emitted = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const stream = await createClient(entry.value).chat.completions.create({
          model,
          messages: messages(input, systemInstruction),
          max_completion_tokens: 500,
          stream: true,
        });
        for await (const chunk of stream) {
          const delta = chunk.choices[0]?.delta?.content;
          if (typeof delta === "string" && delta) {
            emitted = true;
            yield delta;
          }
        }
        cooldowns.delete(id);
        return;
      } catch (error) {
        lastError = error;
        if (emitted) throw new Error("Groq stream interrupted.");
        if (!eligible(error)) throw error;
        if (attempt < 2 && (statusOf(error) >= 500 || statusOf(error) === 0)) await new Promise((resolve) => setTimeout(resolve, Math.min(1000, 250 * 2 ** attempt)));
        else break;
      }
    }
    cooldowns.set(id, Date.now() + cooldownFor(lastError));
  }
}
export function fallbackNotice() { return "Rule-based guidance (Groq unavailable)."; }
export function selectedModel() { return model; }
export function configuredProvider() { return (process.env.LLM_PROVIDER || "groq").toLowerCase(); }
