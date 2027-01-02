import { test, expect, authStateConfigured, authStorageStatePath } from "./fixtures/pages";
import { readFile } from "node:fs/promises";

const baseURL = process.env.BUGFORGE_PLATFORM_URL || "http://localhost:3000";
type CookieState = {
  name: string;
  value: string;
  domain: string;
  path: string;
  expires: number;
  httpOnly: boolean;
  secure: boolean;
  sameSite: "Strict" | "Lax" | "None";
};
type LearnerState = {
  cookies: CookieState[];
  origins: Array<{ origin: string; localStorage: Array<{ name: string; value: string }> }>;
};

test("AUTH-009 saved learner state resolves to dashboard or login without a redirect loop", async ({ browser }, testInfo) => {
  test.skip(!authStateConfigured, "BLOCKED: no local learner state exists. Run npm run test:e2e:auth-setup first.");

  const context = await browser.newContext({ baseURL, storageState: authStorageStatePath });
  try {
    const page = await context.newPage();
    await page.goto("/dashboard");

    const resolvedPath = new URL(page.url()).pathname;
    expect(["/dashboard", "/login"]).toContain(resolvedPath);
    if (resolvedPath === "/dashboard") {
      await expect(page.locator("#workspace-main")).toBeVisible();
    } else {
      await expect(page.getByRole("heading", { name: "Welcome back." })).toBeVisible();
    }

    await page.reload();
    expect(new URL(page.url()).pathname).toBe(resolvedPath);
    for (const entryPath of ["/login", "/register", "/forgot-password"]) {
      await page.goto(entryPath);
      expect([entryPath, "/dashboard"]).toContain(new URL(page.url()).pathname);
    }
    await testInfo.attach("learner-session-route.txt", {
      body: Buffer.from(resolvedPath === "/dashboard" ? "authenticated dashboard" : "login form after rejected session"),
      contentType: "text/plain",
    });
  } finally {
    await context.close();
  }
});

test("AUTH-010 expired Supabase cookie is rejected and stays on login", async ({ browser }) => {
  test.skip(!authStateConfigured, "BLOCKED: no local auth-state file is available to derive the cookie shape.");

  const state = JSON.parse(await readFile(authStorageStatePath, "utf8")) as LearnerState;
  let expiredCookieFound = false;
  const expiredState = {
    cookies: state.cookies.map((cookie): CookieState => {
      if (!cookie.name.endsWith("-auth-token")) return cookie;
      expiredCookieFound = true;
      return { ...cookie, expires: Math.floor(Date.now() / 1000) - 60 };
    }),
    origins: [],
  };
  test.skip(!expiredCookieFound, "BLOCKED: the saved browser state has no Supabase auth cookie to expire.");

  const context = await browser.newContext({ baseURL, storageState: expiredState });
  try {
    expect((await context.cookies()).some((cookie) => cookie.name.endsWith("-auth-token"))).toBe(false);
    const page = await context.newPage();
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?next=/);
    await page.reload();
    await expect(page).toHaveURL(/\/login\?next=/);
  } finally {
    await context.close();
  }
});
