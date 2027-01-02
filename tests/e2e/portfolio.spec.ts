import { test, expect, requireLearnerSession } from "./fixtures/pages";

test("PORT-001 learner portfolio settings and export control are available", async ({ page }) => {
  await requireLearnerSession(page);
  await page.goto("/portfolio");
  await expect(page.getByRole("heading", { name: "QA portfolio" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Download PDF summary/i })).toHaveAttribute("href", "/api/portfolio/pdf");
});
