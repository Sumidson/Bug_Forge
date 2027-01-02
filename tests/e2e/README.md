# BugForge Playwright suite

Run from the monorepo root:

```powershell
npm run test:e2e:install
npm run test:e2e
```

The suite starts the platform and the three practice apps on ports 3000–3003. The HTML report is written to `playwright-report/`; JSON results, screenshots, traces, and videos are written under `test-results/`. These generated files are ignored by Git.

## One-time authenticated setup

1. In one terminal, start the local platform: `npm run dev:platform`.
2. In a second terminal, run: `npm run test:e2e:auth-setup`. On Windows the setup opens installed Chrome; set `BUGFORGE_AUTH_BROWSER=msedge` before the command if you prefer Microsoft Edge.
3. In the opened browser, manually sign in with an approved synthetic learner account. Complete email verification if prompted.
4. After the script confirms the dashboard and saves the state, run `npm run test:e2e`.

The state is saved to `playwright/.auth/learner.json`, which is excluded from Git. The script accepts no credentials and never prints cookies or tokens. For a custom state path, set `BUGFORGE_STORAGE_STATE` before both commands and keep it outside the repository (or under the already ignored `playwright/.auth/` directory). The setup script only permits a local platform URL. If the session expires, protected tests are marked skipped with a setup instruction; rerun the one-time setup command to replace it. Do not share or commit the state file.

Public routes, client-side form validation, and app reachability run in a project with an explicitly empty browser state. Only protected workflow tests load the saved learner state; those tests run serially to avoid concurrent refresh-token use. If a protected page redirects repeatedly between `/dashboard` and `/login`, the affected checks are marked skipped/blocked and the test output asks you to recreate the state. A future cookie expiry timestamp alone does not prove that Supabase still accepts the session.

Email registration/verification remains blocked because it requires a dedicated synthetic mailbox. Security checks from the deferred security phase are not included.

Use only non-production data and the approved synthetic learner account. Some authenticated workflow tests create synthetic bug reports, test cases, and QA Lead conversations.
