import type { Page } from "@playwright/test";

export class WorkspacePage {
  constructor(private readonly page: Page) {}

  async open(path: string) { return this.page.goto(path); }
  async expectProtectedPage(path: string) {
    await this.open(path);
    return this.page.waitForURL((url) => url.pathname === path || url.pathname === "/login", { timeout: 10_000 });
  }
}
