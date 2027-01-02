import type { Page } from "@playwright/test";

export class AuthPage {
  constructor(private readonly page: Page) {}

  async openLogin() { await this.page.goto("/login"); }
  async openRegister() { await this.page.goto("/register"); }
  async fillLogin(email: string, password: string) {
    await this.page.getByLabel("Email address").fill(email);
    await this.page.getByLabel("Password", { exact: true }).fill(password);
  }
  async fillRegistration(input: { name: string; email: string; password: string; confirm: string }) {
    await this.page.getByLabel("Full name").fill(input.name);
    await this.page.getByLabel("Email address").fill(input.email);
    await this.page.getByLabel("Password", { exact: true }).fill(input.password);
    await this.page.getByLabel("Confirm password").fill(input.confirm);
  }
  async submit() { await this.page.getByRole("button", { name: /create account|log in/i }).click(); }
}
