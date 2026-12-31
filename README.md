# BugForge

BugForge is a QA learning and testing simulation platform. The platform is an npm-workspaces monorepo. Email and password authentication is provided by Supabase; no OAuth provider is configured.

## Requirements

- Node.js 22 or newer
- npm
- A Supabase project for registration, login, email verification and recovery

## Configure Supabase locally

1. Copy the root `.env.example` to `apps/platform/.env.local`.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the values from your Supabase project’s Connect/API settings. Do not use a service-role or secret key in the browser app.
3. In Supabase **Authentication → URL Configuration**, set the local Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` to the redirect allowlist. If you run the app on port 3100, also allow `http://localhost:3100/auth/callback`. Add the matching production callback URL when a production domain is available.
4. In **Authentication → Providers → Email**, enable email and password sign-in and email confirmation.
5. Run the SQL migration described below.
6. Restart the development server after changing environment variables.

The app reads values from `apps/platform/.env.local`. That local file is ignored by Git. `.env.example` contains placeholders only.

## Apply the profile migration

Run `supabase/migrations/20261231000100_profiles.sql` once in the Supabase SQL Editor, or apply it through your configured Supabase CLI workflow. It creates the profile table, own-row select/update policies, updated timestamp trigger, and profile-on-signup trigger. The migration has not been applied to your project by this code change.

## Run locally

From the repository root:

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

## Commands

```bash
npm run dev        # Start the platform in development mode
npm run dev:shopflow # Start ShopFlow on port 3001
npm run dev:tripdesk # Start TripDesk on port 3002
npm run dev:findesk # Start FinDesk on port 3003
npm run build      # Create a production build
npm run build:shopflow # Create a ShopFlow production build
npm run build:tripdesk # Create a TripDesk production build
npm run build:findesk # Create a FinDesk production build
npm run start      # Serve the production build
npm run start:shopflow # Serve ShopFlow on port 3001
npm run lint       # Run ESLint
npm run typecheck  # Check TypeScript types
npm run lint:shopflow
npm run typecheck:shopflow
npm run lint:tripdesk
npm run typecheck:tripdesk
npm run lint:findesk
npm run typecheck:findesk
```

To run a command directly in the platform workspace, use `npm run <command> --workspace @bugforge/platform`.

## Authentication flows

- Registration validates name, email, password and confirmation, then redirects to login with a generic confirmation-inbox notice when Supabase requires email confirmation. The confirmation callback creates the cookie-based session.
- Login uses email and password. Invalid credentials are reported generically; unverified accounts can request another confirmation link.
- Password recovery sends a non-enumerating reset response and returns through `/auth/callback` before allowing a password update.
- `/account` is a minimal authenticated confirmation screen with logout. `/workspace` is reserved for a future protected workspace.
- Auth sessions use `@supabase/ssr` cookies and are refreshed by Next.js 16 `src/proxy.ts`.

The callback supports Supabase PKCE `code` links and token-hash email links. Keep the Site URL and redirect allowlist aligned with the deployed origin.

## Manual authentication verification

After setting the environment variables, enabling Email confirmation, adding the redirect URL, and applying the migration, verify these flows against your Supabase project:

1. Submit an invalid email and a mismatched password pair; both should be rejected before a request is sent.
2. Register a new address; the UI should show the generic inbox message, and the confirmation link should open `/account` with a session.
3. Submit the same address again; the UI must keep the same generic registration response.
4. Try an incorrect password, then sign in with the confirmed account. An unverified account should offer a resend action.
5. Request a password reset, follow the email link, set a new password, and sign in with it.
6. Sign out and revisit `/account`; it should redirect to login. Refresh a signed-in `/account` page to check the cookie session persists.
7. Create two users and read/update `public.profiles` as each user; each should see and update only their own profile.

These live checks require project credentials, email delivery and the migration to be configured. They have not been run against your Supabase project from this workspace.

## Monorepo layout

- `apps/platform` — public site, authentication and future QA workspace
- `apps/shopflow` — ShopFlow e-commerce practice application (v1.0.0)
- `apps/tripdesk` — TripDesk travel booking practice application
- `apps/findesk` — FinDesk financial QA practice application
- `packages/shared` — shared contracts and utilities
- `supabase/migrations` — version-controlled database schema changes

## ShopFlow submodule

Clone the platform and ShopFlow together:

```bash
git clone --recurse-submodules https://github.com/Sumidson/Bug_Forge.git
cd Bug_Forge
git submodule update --init --recursive
npm install
npm run dev:shopflow
```

After cloning the main repo without submodules, run `git submodule update --init --recursive`. ShopFlow development and pointer-update commands are documented in [`apps/shopflow/README.md`](apps/shopflow/README.md).

## TripDesk submodule

Clone BugForge with TripDesk included:

```bash
git clone --recurse-submodules https://github.com/Sumidson/Bug_Forge.git
cd Bug_Forge
npm install
npm run dev:tripdesk
```

If the repository was cloned without submodules, run `git submodule update --init --recursive`. Develop TripDesk inside `apps/tripdesk`, commit and push its changes from that directory, then commit and push the changed submodule pointer from the BugForge root. See [`apps/tripdesk/README.md`](apps/tripdesk/README.md) for application routes and simulator limitations.

## FinDesk submodule

Clone BugForge with FinDesk initialized:

```bash
git clone --recurse-submodules https://github.com/Sumidson/Bug_Forge.git
cd Bug_Forge
npm install
npm run dev:findesk
```

Open <http://localhost:3003>. If you already cloned BugForge without submodules, run `git submodule update --init --recursive`. Develop FinDesk in `apps/findesk`, publish its commit from that submodule, then commit and push the updated pointer from the BugForge root. See [`apps/findesk/README.md`](apps/findesk/README.md) for the standalone command and simulator limits.

## Platform QA workspace

Start the platform with `npm run dev:platform` and open <http://localhost:3000/dashboard>. Sign in with a confirmed BugForge account. The protected workspace includes the dashboard, profile, settings, practice app launcher, and clearly marked future sections. QA metrics and activity remain unavailable until later QA modules are built.

Copy `apps/platform/.env.example` to `apps/platform/.env.local` and configure the Supabase URL and publishable key. Practice app URLs can be overridden with `NEXT_PUBLIC_SHOPFLOW_URL`, `NEXT_PUBLIC_TRIPDESK_URL`, and `NEXT_PUBLIC_FINDESK_URL`.

Apply `supabase/migrations/20261231000200_profiles_workspace_fields.sql` in the Supabase SQL editor after the existing profiles migration. It adds profile fields and backfills profiles for existing auth users. RLS remains scoped to each user's own profile. This workspace change does not add QA module tables.

### Core QA workspace routes

- `/playground` — launch ShopFlow, TripDesk, and FinDesk; copy their dummy sign-in details; review expected checks and their available JSON routes; start a bug report or test case.
- `/bug-reports` — search, filter, sort, create drafts, edit drafts, submit, and view private evidence and status history.
- `/bug-reports/new` and `/bug-reports/[id]` — create and view a report. Only a report owner can view it; submitted reports are read-only to learners.
- `/test-cases` — search and filter cases by application and module.
- `/test-cases/new` and `/test-cases/[id]` — create/edit test cases, add ordered steps, record executions, attach private evidence, and view execution history.
- `/dashboard` — learner-owned report and test execution counts plus recent activity. Assignment and score values remain unavailable.

Apply `supabase/migrations/20261231000300_qa_workspace.sql` after the two profile migrations. It creates the learner QA tables and policies, status submission function, indexes, and a private `qa-evidence` bucket with storage policies. No additional environment variables are required. Uploads accept PNG, JPEG, WebP, and PDF files up to 5 MB each.

Practice app versions are currently `1.0.0`. The app reset endpoints only acknowledge requests; their data is local to each app’s browser origin, so open the app’s own account page and use its reset control to clear it. No formal OpenAPI specs are published; the playground lists each app’s existing JSON routes. Demo credentials shown there are fictional `.test` sandbox accounts and must not be replaced with real credentials.

### Virtual QA Lead and assignment management

The protected routes are `/assignments`, `/assignments/[id]`, and `/qa-lead`. Learners can start and submit assignments, link their own bug reports, test cases, and executions, ask a streaming mentor chat questions, and request writing feedback from saved reports or cases. Conversation history, submissions, and feedback use owner-scoped Supabase RLS. Assignment and feedback authority remains server-side; AI feedback scores are writing-quality guidance and do not award points or decide defects.

Apply `supabase/migrations/20261231000400_virtual_qa_lead.sql` after the profile and core QA workspace migrations. It creates assignment templates, learner assignments and submissions, private conversations and messages, structured QA feedback, and per-user AI usage controls. It seeds a small set of fictional assignments and creates a learner's available assignments on their first visit based on their saved QA experience level. Run the SQL once in Supabase SQL Editor; no new Supabase dashboard settings are needed. After the provider switch, also run `supabase/migrations/20261231000500_groq_provider.sql` to permit Groq provider attribution while preserving Gemini history.

Configure these server-only variables in `apps/platform/.env.local`:

```env
LLM_PROVIDER=groq
GROQ_API_KEY=your-server-only-groq-key
GROQ_BACKUP_API_KEY_1=optional-backup-key
GROQ_MODEL=openai/gpt-oss-20b
GROQ_TIMEOUT_MS=12000
```

The Groq JavaScript SDK is `groq-sdk`; the default model is `openai/gpt-oss-20b`, which can be changed with `GROQ_MODEL`. See Groq’s [JavaScript client docs](https://console.groq.com/docs/libraries), [chat completion docs](https://console.groq.com/docs/text-chat), and [supported model catalog](https://console.groq.com/docs/models). Keys are read only on the server and must not use a `NEXT_PUBLIC_` prefix. Additional keys can be named `GROQ_BACKUP_API_KEY_2`, `GROQ_BACKUP_API_KEY_3`, and so on. The provider tries the primary first and can try backups after credential failures or temporary service/network errors. It does not rotate keys for 429 quota/rate-limit responses because keys may share an organization quota. Unavailable Groq requests use clearly labelled deterministic rule-based guidance.

The authenticated API routes are:

- `POST /api/qa-lead/chat` — streams mentor replies, saves per-user conversation history, and returns rule-based guidance when Groq is unavailable.
- `GET /api/qa-lead/conversations` and `GET /api/qa-lead/conversations/[id]` — list and load only the signed-in learner's conversations.
- `POST /api/qa-lead/feedback` — accepts `{ "kind": "bug_report" | "test_case", "id": "..." }` and persists schema-validated writing feedback.
- `POST /api/qa-lead/assignments` — starts or submits an owned assignment through guarded SQL functions.

Usage is limited to 5 requests per minute and 40 per account per UTC database day. Raw screenshots and personal account data are not sent to Groq. The mentor and report feedback are not a human review or a defect decision. Key failover cooldown state is process-local, so a multi-instance deployment should move health/cooldown monitoring to shared storage before relying on cross-instance recovery. Backup keys may share an organization quota; quota responses are not retried.
