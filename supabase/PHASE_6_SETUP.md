# BF-13 release integration setup

Apply the migrations in order in the BugForge Supabase SQL Editor (or through the normal migration deployment process):

1. `20261231000700_simulated_developer_retesting.sql`
2. `20261231000800_release_handoffs.sql`

The second migration creates private, RLS-enabled one-use release handoffs. Learners cannot read the private release tables directly. BugForge creates a handoff only for the signed-in owner of a learner release; the handoff is scoped to one app, expires after 90 seconds, and can be consumed once. Release metadata is available to that learner through the history RPC.

## Local configuration

Each practice app reads server-only variables from its own ignored `.env.local` file. Copy its `.env.example` to `.env.local`, then set a different random cookie secret in each app. Generate each value with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Use the local platform address for `BUGFORGE_PLATFORM_URL`. The examples use `http://localhost:3000`; set the deployed platform HTTPS origin when deploying an app. Keep the cookie secrets out of Git and deployment logs.

The platform’s `NEXT_PUBLIC_SHOPFLOW_URL`, `NEXT_PUBLIC_TRIPDESK_URL`, and `NEXT_PUBLIC_FINDESK_URL` values must point at the corresponding app origins. Local defaults are ports 3001, 3002, and 3003.

After configuration, start the platform and desired practice app. In the authenticated **Retesting & regression** workspace, use **Open authorized [app] release**. A direct app visit or a forged query parameter stays on the original buggy behavior. The launch endpoint redeems the one-use code and places a four-hour HTTP-only, signed, app-scoped release cookie.

## Submodule commits

Commit and push the app adapter and behavior changes from each child repository first, then record each resulting gitlink in the BugForge parent:

```powershell
git -C apps/shopflow add .env.example src
git -C apps/shopflow commit -m "Add learner-scoped release adapter"
git -C apps/shopflow push

git -C apps/tripdesk add .env.example src
git -C apps/tripdesk commit -m "Add learner-scoped release adapter"
git -C apps/tripdesk push

git -C apps/findesk add .env.example src
git -C apps/findesk commit -m "Add learner-scoped release adapter"
git -C apps/findesk push

git add apps/shopflow apps/tripdesk apps/findesk apps/platform supabase/migrations/20261231000700_simulated_developer_retesting.sql supabase/migrations/20261231000800_release_handoffs.sql supabase/PHASE_6_SETUP.md
git commit -m "Integrate learner-scoped fixed application releases"
git push
```

Do not stage unrelated pre-existing parent changes while creating these commits. The TripDesk submodule currently contains an untracked `AGENTS.md`; review it and either commit it separately or leave it out before staging the submodule. These commands are documentation only; no commit or push is performed by this change.

## Limits

Practice accounts and their data remain browser-local. Release authorization is bound to the BugForge learner identity in a signed app cookie, but the app’s existing sandbox profile system is independent of BugForge accounts. A shared browser profile can therefore retain the same release grant for its four-hour session. Transfer replay protection currently uses a per-process idempotency cache because FinDesk has no persistent server ledger; it does not provide cross-instance or restart-safe replay prevention.
