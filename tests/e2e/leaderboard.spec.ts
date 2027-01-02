import { test, expect, requireLearnerSession } from "./fixtures/pages";

test("SCORE-002 leaderboard period and application filters are selectable", async ({ page }) => {
  await requireLearnerSession(page);
  await page.goto("/leaderboard");
  await expect(page.getByRole("heading", { name: "Leaderboard" })).toBeVisible();
  await expect(page.getByLabel("Period")).toHaveValue("all");
  await expect(page.getByLabel("Application")).toHaveValue("");
  await page.getByLabel("Period").selectOption("monthly");
  await page.getByLabel("Application").selectOption("findesk");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/period=monthly/);
  await expect(page).toHaveURL(/app=findesk/);
});
