import { test, expect } from "@playwright/test";

const apps = [
  { name: "ShopFlow", url: "http://localhost:3001", title: /Northstar Goods.*ShopFlow/i },
  { name: "TripDesk", url: "http://localhost:3002", title: /TripDesk/i },
  { name: "FinDesk", url: "http://localhost:3003", title: /FinDesk.*Financial QA Practice/i },
];

for (const app of apps) {
  test(`APP-001 ${app.name} practice application is reachable`, async ({ page }) => {
    const response = await page.goto(app.url);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(app.title);
    await expect(page.locator("body")).not.toContainText("Internal Server Error");
  });
}

test("APP-002 practice apps reject missing release handoffs", async ({ request }) => {
  for (const port of [3001, 3002, 3003]) {
    const response = await request.get(`http://localhost:${port}/api/bugforge/launch`);
    expect([401, 503]).toContain(response.status());
  }
});

test("BF-24 FinDesk stylesheet is loaded for direct navigation", async ({ page }) => {
  const response = await page.goto("http://localhost:3003/");
  expect(response?.status()).toBe(200);
  await expect(page.locator('link[rel="stylesheet"]')).not.toHaveCount(0);
  await expect.poll(() => page.locator("body").evaluate((element) => getComputedStyle(element).backgroundColor)).toBe("rgb(244, 247, 245)");
});
