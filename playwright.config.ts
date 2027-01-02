import { existsSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const repositoryRoot = resolve(".");
const ignoredAuthDirectory = resolve(repositoryRoot, "playwright/.auth");
const statePath = resolve(process.env.BUGFORGE_STORAGE_STATE || "playwright/.auth/learner.json");
const relativeStatePath = relative(repositoryRoot, statePath);
const stateIsInsideRepository = relativeStatePath === "" || (!relativeStatePath.startsWith(`..${sep}`) && !isAbsolute(relativeStatePath));
const relativeIgnoredAuthPath = relative(ignoredAuthDirectory, statePath);
const stateIsGitIgnored = relativeIgnoredAuthPath === "" || (relativeIgnoredAuthPath !== ".." && !relativeIgnoredAuthPath.startsWith(`..${sep}`) && !isAbsolute(relativeIgnoredAuthPath));
if (stateIsInsideRepository && !stateIsGitIgnored) {
  throw new Error("Set BUGFORGE_STORAGE_STATE outside the repository, or use the ignored playwright/.auth directory.");
}
const storageState = statePath && existsSync(statePath) ? statePath : undefined;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
    ["json", { outputFile: "test-results/results.json" }],
  ],
  outputDir: "test-results/artifacts",
  use: {
    baseURL: process.env.BUGFORGE_PLATFORM_URL || "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    ...devices["Desktop Chrome"],
  },
  projects: [
    {
      name: "public-and-signed-out",
      testMatch: [
        "authentication.spec.ts",
        "public-navigation.spec.ts",
        "practice-apps.spec.ts",
      ],
      use: { storageState: { cookies: [], origins: [] } },
    },
    {
      name: "authenticated-learner",
      testMatch: [
        "authentication-session.spec.ts",
        "bug-reports-scoring.spec.ts",
        "leaderboard.spec.ts",
        "portfolio.spec.ts",
        "retesting-regression.spec.ts",
        "test-cases.spec.ts",
        "virtual-qa-lead.spec.ts",
        "workspace-features.spec.ts",
      ],
      fullyParallel: false,
      workers: 1,
      use: { storageState },
    },
  ],
  webServer: [
    { command: "npm run dev:platform", url: "http://localhost:3000/login", reuseExistingServer: !process.env.CI, timeout: 120_000, stdout: "ignore", stderr: "pipe" },
    { command: "npm run dev:shopflow", url: "http://localhost:3001", reuseExistingServer: !process.env.CI, timeout: 120_000, stdout: "ignore", stderr: "pipe" },
    { command: "npm run dev:tripdesk", url: "http://localhost:3002", reuseExistingServer: !process.env.CI, timeout: 120_000, stdout: "ignore", stderr: "pipe" },
    { command: "npm run dev:findesk", url: "http://localhost:3003", reuseExistingServer: !process.env.CI, timeout: 120_000, stdout: "ignore", stderr: "pipe" },
  ],
});
