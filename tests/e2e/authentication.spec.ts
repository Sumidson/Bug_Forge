import { test, expect } from "./fixtures/pages";

test("AUTH-002 registration rejects blank and malformed fields without creating an account", async ({ page, authPage }) => {
  await authPage.openRegister();
  await authPage.submit();
  await expect(page.getByText("Enter your full name.")).toBeVisible();
  await expect(page.getByText("Enter your email address.")).toBeVisible();
  await expect(page.getByText("Enter your password.")).toBeVisible();

  await authPage.fillRegistration({ name: "Synthetic QA Learner", email: "not-an-email", password: "short", confirm: "different" });
  await authPage.submit();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
  await expect(page.getByText("Passwords do not match.")).toBeVisible();
});

test("BF-36 registration rejects password mismatch before calling the registration API", async ({ page, authPage }) => {
  let registrationRequests = 0;
  page.on("request", (request) => {
    if (request.url().includes("/api/auth/register")) registrationRequests += 1;
  });
  await authPage.openRegister();
  await authPage.fillRegistration({ name: "Synthetic QA Learner", email: "qa-mismatch@example.test", password: "Strong-Synthetic-987!", confirm: "Different-Synthetic-987!" });
  await authPage.submit();
  await expect(page.getByText("Passwords do not match.")).toBeVisible();
  expect(registrationRequests).toBe(0);
});

test("BF-36 registration API rejects password mismatch server-side", async ({ request }) => {
  const response = await request.post("/api/auth/register", { data: {
    fullName: "Synthetic QA Learner",
    email: "qa-mismatch@example.test",
    password: "Strong-Synthetic-987!",
    confirmPassword: "Different-Synthetic-987!",
  } });
  expect(response.status()).toBe(400);
  await expect(response.json()).resolves.toMatchObject({ error: "Passwords do not match." });
});

for (const viewport of [{ name: "desktop", width: 1440, height: 900 }, { name: "mobile", width: 390, height: 844 }]) {
  test(`BF-33 sign-in button stays centered while loading on ${viewport.name}`, async ({ page, authPage }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await authPage.openLogin();
    await page.route("**/auth/v1/token?grant_type=password*", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 450));
      await route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ code: "invalid_credentials", message: "Invalid login credentials" }) });
    });
    await authPage.fillLogin("qa-layout@example.test", "Synthetic-Invalid-Password-987!");
    const button = page.getByRole("button", { name: "Log in" });
    const before = await button.boundingBox();
    await button.click();
    const loadingButton = page.getByRole("button", { name: /Signing in/ });
    await expect(loadingButton).toBeVisible();
    const during = await loadingButton.boundingBox();
    expect(before).not.toBeNull();
    expect(during).not.toBeNull();
    expect(Math.abs(before!.x + before!.width / 2 - (viewport.width / 2))).toBeLessThanOrEqual(2);
    expect(Math.abs(during!.x + during!.width / 2 - (viewport.width / 2))).toBeLessThanOrEqual(2);
    expect(Math.abs(before!.width - during!.width)).toBeLessThanOrEqual(1);
  });
}

test("AUTH-006 invalid synthetic credentials receive a generic login error", async ({ page, authPage }) => {
  await authPage.openLogin();
  await authPage.fillLogin("qa-automation-invalid@example.test", "Synthetic-Invalid-Password-987!");
  await authPage.submit();
  await expect(page.getByRole("status")).toContainText("Email or password is incorrect");
  await expect(page).toHaveURL(/\/login$/);
});

test("AUTH-007 password visibility changes only the input display", async ({ page, authPage }) => {
  await authPage.openLogin();
  const password = page.getByLabel("Password", { exact: true });
  await expect(password).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(password).toHaveAttribute("type", "password");
});

test("AUTH-008 protected pages redirect a signed-out visitor", async ({ page }) => {
  const response = await page.goto("/dashboard");
  expect(response).not.toBeNull();
  await expect(page).toHaveURL(/\/login\?next=/);
});

test("AUTH-001 and AUTH-004 email creation and verification need a test mailbox", async () => {
  test.skip(true, "BLOCKED: creating an account and consuming a verification email requires an approved synthetic mailbox.");
});
