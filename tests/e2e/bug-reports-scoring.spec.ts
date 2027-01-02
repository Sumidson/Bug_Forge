import { test, expect, requireLearnerSession } from "./fixtures/pages";

test("BUG-001 report form is available to an authenticated learner", async ({ page }) => {
  await requireLearnerSession(page);
  await page.goto("/bug-reports/new?app=shopflow&version=1.0.0");
  await expect(page.getByRole("heading", { name: "Report a bug" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Describe the observed behavior" })).toBeVisible();
});

test("BUG-002 and BUG-003 submit a synthetic unmatched report to review without awarding points", async ({ page }) => {
  await requireLearnerSession(page);
  const title = `E2E synthetic observation ${Date.now()}`;
  await page.goto("/bug-reports/new?app=shopflow&version=1.0.0");
  await page.getByLabel("Bug title").fill(title);
  await page.getByLabel("Affected module").fill("Synthetic automation scenario");
  await page.getByLabel("Steps to reproduce").fill("1. Open the fictional page. 2. Observe the synthetic result. 3. Repeat once.");
  await page.getByLabel("Expected result").fill("The synthetic scenario should show its documented placeholder state.");
  await page.getByLabel("Actual result").fill("The synthetic scenario displays a unique automation-only observation.");
  await page.getByRole("button", { name: "Submit report" }).click();
  await expect(page).toHaveURL(/\/bug-reports\/[0-9a-f-]{36}$/i, { timeout: 20_000 });
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText(/Validation: Under review/i)).toBeVisible();
  await expect(page.locator(".qa-detail-badges")).not.toContainText(/\+\d+ points/);
});

test("BUG-004 and SCORE-001 reports list and leaderboard render real-data states", async ({ page }) => {
  await requireLearnerSession(page);
  await page.goto("/bug-reports");
  await expect(page.locator("main")).toBeVisible();
  await page.goto("/leaderboard?period=weekly&app=shopflow");
  await expect(page.getByRole("heading", { name: "Leaderboard" })).toBeVisible();
  await expect(page.getByLabel("Period")).toHaveValue("weekly");
  await expect(page.getByLabel("Application")).toHaveValue("shopflow");
});
