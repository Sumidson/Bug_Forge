import { chmod, mkdir, rename, rm } from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const configuredUrl = process.env.BUGFORGE_PLATFORM_URL || "http://localhost:3000";
const platformUrl = new URL(configuredUrl);
if (!new Set(["localhost", "127.0.0.1", "::1"]).has(platformUrl.hostname)) {
  console.error("Authentication setup is restricted to a local BugForge development server.");
  process.exit(1);
}

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const statePath = resolve(process.env.BUGFORGE_STORAGE_STATE || resolve(repositoryRoot, "playwright/.auth/learner.json"));
const temporaryStatePath = `${statePath}.tmp`;
const ignoredAuthDirectory = resolve(repositoryRoot, "playwright/.auth");
const authDirectoryRelative = relative(ignoredAuthDirectory, statePath);
const stateIsInIgnoredAuthDirectory = authDirectoryRelative === "" || (authDirectoryRelative !== ".." && !authDirectoryRelative.startsWith(`..${sep}`));
const stateIsInsideRepository = !relative(repositoryRoot, statePath).startsWith(`..${sep}`) && relative(repositoryRoot, statePath) !== "..";
if (stateIsInsideRepository && !stateIsInIgnoredAuthDirectory) {
  console.error("Keep a custom browser-state path outside the repository, or use the ignored playwright/.auth directory.");
  process.exit(1);
}
const loginUrl = new URL("/login", platformUrl);
const dashboardUrl = new URL("/dashboard", platformUrl);
let browser;

try {
  const browserChannel = process.env.BUGFORGE_AUTH_BROWSER || (process.platform === "win32" ? "chrome" : undefined);
  browser = await chromium.launch({
    headless: false,
    ...(browserChannel ? { channel: browserChannel } : {}),
  });
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(loginUrl.toString(), { waitUntil: "domcontentloaded" });
  console.log("Sign in in the opened browser using an approved synthetic learner account.");
  console.log("Complete email verification if the test account requires it. This script does not capture your password; browser session state is saved locally.");
  await page.waitForURL((url) => url.origin === dashboardUrl.origin && url.pathname === dashboardUrl.pathname, { timeout: 5 * 60 * 1000 });
  await page.locator("#workspace-main").waitFor({ state: "visible", timeout: 15_000 });

  await mkdir(dirname(statePath), { recursive: true });
  await context.storageState({ path: temporaryStatePath });
  try { await chmod(temporaryStatePath, 0o600); } catch { /* Windows ACLs inherit from the local directory. */ }
  await context.close();

  const validationContext = await browser.newContext({ storageState: temporaryStatePath });
  const validationPage = await validationContext.newPage();
  await validationPage.goto(dashboardUrl.toString(), { waitUntil: "domcontentloaded" });
  if (new URL(validationPage.url()).pathname !== dashboardUrl.pathname) {
    await validationContext.close();
    await rm(temporaryStatePath, { force: true });
    throw new Error("The saved state did not restore an authenticated dashboard session.");
  }
  await validationContext.close();
  await rename(temporaryStatePath, statePath);
  console.log("Local authenticated state saved and verified. Keep it private; it is excluded from Git.");
} catch (error) {
  if (error instanceof Error && error.message === "The saved state did not restore an authenticated dashboard session.") {
    console.error(error.message);
  } else if (error?.name === "TimeoutError") {
    console.error("Login was not completed within five minutes. No usable state was saved.");
  } else {
    console.error("Could not complete local authentication setup. Check that the platform is running at the configured local URL.");
  }
  process.exitCode = 1;
} finally {
  await rm(temporaryStatePath, { force: true }).catch(() => {});
  await browser?.close();
}
