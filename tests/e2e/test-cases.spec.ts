import { test, expect, requireLearnerSession } from "./fixtures/pages";

test("CASE-001 test case creation form is available", async ({ page }) => {
  await requireLearnerSession(page);
  await page.goto("/test-cases/new?app=tripdesk");
  await expect(page.getByRole("heading", { name: "Create test case" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Define the test" })).toBeVisible();
});

test("CASE-003 a synthetic test case can be saved with ordered steps", async ({ page }) => {
  await requireLearnerSession(page);
  const title = `E2E synthetic case ${Date.now()}`;
  await page.goto("/test-cases/new?app=tripdesk");
  await page.getByLabel("Test case title").fill(title);
  await page.getByLabel("Module").fill("Synthetic route search");
  await page.getByLabel("Test scenario").fill("Check the fictional route search empty state.");
  await page.getByLabel("Action", { exact: true }).fill("Submit a synthetic route search.");
  await page.getByLabel("Expected result", { exact: true }).fill("The results area shows a safe empty state.");
  await page.getByRole("button", { name: "Save case" }).click();
  await expect(page).toHaveURL(/\/test-cases\/[0-9a-f-]{36}$/i, { timeout: 20_000 });
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
});

test("CASE-002 test case list and execution details render", async ({ page }) => {
  await requireLearnerSession(page);
  await page.goto("/test-cases");
  await expect(page.locator("main")).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Internal Server Error");
});
