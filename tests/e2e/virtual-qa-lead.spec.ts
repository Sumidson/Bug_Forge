import { test, expect, requireLearnerSession } from "./fixtures/pages";

test("AI-001 Virtual QA Lead workspace renders educational disclosure and composer", async ({ page }) => {
  await requireLearnerSession(page);
  await page.goto("/qa-lead");
  await expect(page.getByRole("heading", { name: "Virtual QA Lead" })).toBeVisible();
  await expect(page.getByText(/cannot verify defects, award points/i)).toBeVisible();
  await expect(page.getByLabel("Ask the Virtual QA Lead")).toBeVisible();
});

test("AI-002 empty QA Lead question is not submitted", async ({ page }) => {
  await requireLearnerSession(page);
  await page.goto("/qa-lead");
  await expect(page.getByRole("button", { name: "Send" })).toBeDisabled();
});

test("AI-003 a synthetic QA question receives educational guidance", async ({ page }) => {
  await requireLearnerSession(page);
  await page.goto("/qa-lead");
  await page.getByLabel("Ask the Virtual QA Lead").fill("How can I make synthetic test steps easier to reproduce?");
  await page.getByRole("button", { name: "Send" }).click();
  const reply = page.locator(".qa-chat-message.from-lead").last();
  await expect(reply).toBeVisible({ timeout: 45_000 });
  await expect(reply).not.toBeEmpty();
  await expect(page.getByText(/AI-assisted QA learning simulator\. Advice is educational; it does not validate defects or mark tests as passed\./i)).toBeVisible();
});
