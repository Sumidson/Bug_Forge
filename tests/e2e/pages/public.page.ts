import type { Page } from "@playwright/test";

export class PublicPage {
  constructor(private readonly page: Page) {}

  async openHome() { return this.page.goto("/"); }
  async openUnknownRoute(path = "/qa-automation-missing-route") { return this.page.goto(path); }
  async navigate(label: string) { await this.page.getByRole("link", { name: label, exact: true }).first().click(); }
}
