import { test, expect, requireLearnerSession } from "./fixtures/pages";
import { groupRetests } from "../../apps/platform/src/lib/workspace/retest-groups";

test("BF-34 retest statuses are separated into awaiting, blocked, and completed history", () => {
  const groups = groupRetests([
    { id: "pending", status: "assigned" },
    { id: "active", status: "in_progress" },
    { id: "hold", status: "blocked" },
    { id: "pass", status: "passed" },
    { id: "fail", status: "failed" },
  ]);
  expect(groups.awaiting.map((item) => item.id)).toEqual(["pending", "active"]);
  expect(groups.blocked.map((item) => item.id)).toEqual(["hold"]);
  expect(groups.completed.map((item) => item.id)).toEqual(["pass", "fail"]);
});

test("FLOW-001 retesting and regression workspace is available", async ({ page }) => {
  await requireLearnerSession(page);
  await page.goto("/retesting");
  await expect(page.getByRole("heading", { name: "Retesting & regression" })).toBeVisible();
  await expect(page.locator("main")).toBeVisible();
});
