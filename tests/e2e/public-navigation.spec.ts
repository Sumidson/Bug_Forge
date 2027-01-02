import { test, expect } from "./fixtures/pages";

test("PUB-001 landing page shows BugForge practice content", async ({ page, publicPage }) => {
  const response = await publicPage.openHome();
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Master QA.");
  await expect(page.getByRole("link", { name: /Start testing/i })).toHaveAttribute("href", "/register");
  await expect(page.getByRole("link", { name: /Explore features/i })).toHaveAttribute("href", "/features");
});

test("BF-26 homepage practice cards route to the matching protected playground", async ({ page, publicPage }) => {
  await publicPage.openHome();
  for (const app of ["shopflow", "tripdesk", "findesk"]) {
    const cardLink = page.getByRole("link", { name: `Open ${app === "shopflow" ? "ShopFlow" : app === "tripdesk" ? "TripDesk" : "FinDesk"}` });
    await expect(cardLink).toHaveAttribute("href", `/playground?app=${app}`);
    await cardLink.click();
    await expect(page).toHaveURL(new RegExp(`/login\\?next=.*playground.*app%3D${app}`));
    await page.goto("/");
  }
});

test("BF-22 desktop Home navigation is centered and the header has no horizontal overflow", async ({ page, publicPage }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await publicPage.openHome();
  const shell = page.locator(".site-header .nav-shell");
  const navigation = page.getByRole("navigation", { name: "Main navigation" });
  const [shellBox, navBox] = await Promise.all([shell.boundingBox(), navigation.boundingBox()]);
  expect(shellBox).not.toBeNull();
  expect(navBox).not.toBeNull();
  expect(Math.abs((navBox!.x + navBox!.width / 2) - (shellBox!.x + shellBox!.width / 2))).toBeLessThanOrEqual(1);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("button", { name: "Open navigation menu" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("PUB-002 public navigation reaches About, Features, Login, and Register", async ({ page, publicPage }) => {
  await publicPage.openHome();
  await publicPage.navigate("About us");
  await expect(page).toHaveURL(/\/about$/);
  await publicPage.navigate("Features");
  await expect(page).toHaveURL(/\/features$/);
  await publicPage.navigate("Log in");
  await expect(page).toHaveURL(/\/login$/);
  await publicPage.navigate("Create an account");
  await expect(page).toHaveURL(/\/register$/);
});

test("PUB-003 unknown routes show custom 404 with a home link", async ({ page, publicPage }) => {
  const response = await publicPage.openUnknownRoute("/qa-automation-missing-route");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This route hit a dead end." })).toBeVisible();
  await page.getByRole("link", { name: /Go to homepage/i }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("PUB-004 mobile navigation opens and closes accessibly", async ({ page, publicPage }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await publicPage.openHome();
  const toggle = page.getByRole("button", { name: "Open navigation menu" });
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Home" })).toBeVisible();
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Features" }).click();
  await expect(page).toHaveURL(/\/features$/);
});
