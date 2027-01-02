import { test, expect, requireLearnerSession } from "./fixtures/pages";

const pages = [
  ["DASH-001", "/dashboard"],
] as const;

for (const [caseId, path] of pages) {
  test(`${caseId} authenticated workspace page loads`, async ({ page }) => {
    await requireLearnerSession(page);
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`${path.replaceAll("/", "\\/")}$`));
    await expect(page.locator("main")).toBeVisible();
  });
}

test("BF-32 dashboard BugForge brand navigates home without logging out", async ({ page }) => {
  await requireLearnerSession(page);
  await page.goto("/dashboard");
  const brand = page.getByRole("link", { name: "BugForge" }).first();
  await expect(brand).toHaveAttribute("href", "/");
  await brand.click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator(".account-menu-trigger")).toBeVisible();
});

test("BF-26 selected playground links show only the matching application", async ({ page }) => {
  await requireLearnerSession(page);
  for (const app of ["shopflow", "tripdesk", "findesk"]) {
    await page.goto(`/playground?app=${app}`);
    await expect(page.getByRole("heading", { name: new RegExp(`${app === "shopflow" ? "ShopFlow" : app === "tripdesk" ? "TripDesk" : "FinDesk"} practice`) })).toBeVisible();
    await expect(page.locator(".qa-practice-card")).toHaveCount(1);
  }
});

test("Signed-in primary navigation opens dashboard, reports, and test cases", async ({ page }) => {
  await requireLearnerSession(page);
  await page.goto("/dashboard");
  for (const [label, path] of [["Bug reports", "/bug-reports"], ["Test cases", "/test-cases"]]) {
    await page.getByRole("link", { name: label }).first().click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
  }
});

test("AUTH-008 account menu logs out and denies protected navigation", async ({ page }) => {
  await requireLearnerSession(page);
  await page.goto("/dashboard");
  const account = page.locator(".account-menu-trigger");
  await account.click();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=/);
});
