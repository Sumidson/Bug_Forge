import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test as base } from "@playwright/test";
import type { Page } from "@playwright/test";
import { AuthPage } from "../pages/auth.page";
import { PublicPage } from "../pages/public.page";

export const test = base.extend<{ authPage: AuthPage; publicPage: PublicPage }>({
  page: async ({ page }, use, testInfo) => {
    const diagnostics: string[] = [];
    page.on("pageerror", (error) => diagnostics.push(`pageerror: ${error.message}`));
    page.on("console", (message) => {
      if (message.type() === "error") diagnostics.push(`console: ${message.text()}`);
    });
    await use(page);
    if (testInfo.status !== testInfo.expectedStatus && diagnostics.length) {
      const safeDiagnostics = diagnostics.join("\n")
        .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
        .replace(/\beyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}(?:\.[A-Za-z0-9_-]{12,})?/g, "[token-redacted]")
        .replace(/((?:access_token|refresh_token|api[_-]?key|code)=)[^&\s]+/gi, "$1[redacted]")
        .replace(/(cookie:\s*)[^\r\n]+/gi, "$1[redacted]");
      await testInfo.attach("browser-diagnostics.txt", {
        body: Buffer.from(safeDiagnostics),
        contentType: "text/plain",
      });
    }
  },
  authPage: async ({ page }, use) => use(new AuthPage(page)),
  publicPage: async ({ page }, use) => use(new PublicPage(page)),
});

export { expect };

export const authStorageStatePath = resolve(
  process.env.BUGFORGE_STORAGE_STATE || "playwright/.auth/learner.json",
);
export const authStateConfigured = existsSync(authStorageStatePath);

export async function requireLearnerSession(page: Page) {
  test.skip(!authStateConfigured, "BLOCKED: no local learner state exists. Run npm run test:e2e:auth-setup and sign in with an approved synthetic learner.");
  try {
    await page.goto("/dashboard");
  } catch (error) {
    if (/ERR_TOO_MANY_REDIRECTS|too many redirects/i.test(String(error))) {
      test.skip(true, "BLOCKED: the saved learner state could not establish a stable session (redirect loop). Recreate it with npm run test:e2e:auth-setup.");
    }
    throw error;
  }
  if (!new URL(page.url()).pathname.startsWith("/dashboard")) {
    test.skip(true, "BLOCKED: the saved learner session is expired or no longer authorized. Recreate it with npm run test:e2e:auth-setup.");
  }
}
