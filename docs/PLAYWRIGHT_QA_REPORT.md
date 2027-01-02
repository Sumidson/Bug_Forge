# BugForge Playwright QA Execution Report

**Updated:** 2027-01-02  
**Suite:** `tests/e2e`  
**Initial run supplied:** 20 passed, 7 failed, 1 skipped  
**Latest full run:** 38 passed, 1 failed, 1 skipped (40 total; about 2.1 minutes)  
**Post-fix session-focused run:** 2 passed; public/auth regression run: 4 passed  
**Environment:** Local platform and practice apps, Chromium, synthetic inputs, local learner-state file  
**Application code changed:** Authentication redirect handling, server-side registration validation, duplicate-submit guards, cached current-user/profile reads, practice-card routing, retesting status grouping, and auth loading layout. See [JIRA_BUG_FIX_REPORT.md](JIRA_BUG_FIX_REPORT.md) for ticket-by-ticket detail.

## Root cause

The redirect loop was an application defect exposed by the saved Playwright session, rather than the public/signed-out project isolation issue found earlier.

The Proxy used `supabase.auth.getClaims()` both to optimistically protect routes and to redirect every request with locally valid claims away from `/login`, `/register`, and `/forgot-password`. The protected layout separately used `supabase.auth.getUser()` for an authoritative Auth-server check. With the saved state, the access-token expiry timestamp was in the future, but `getUser()` did not produce a usable user. `/dashboard` therefore redirected to `/login?next=/dashboard`; the Proxy then trusted the locally verifiable claims and sent `/login` back to `/dashboard`. The request sequence was alternating HTTP 307 responses until Chromium raised `ERR_TOO_MANY_REDIRECTS`.

Supabase distinguishes JWT claim verification from an Auth-server user lookup; the local claim check can remain usable when the Auth server no longer accepts a session. See the [Supabase SSR client guidance](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs&queryGroups=framework) for the distinction and Proxy cookie-refresh responsibilities.

The saved state is not accepted by the protected layout in this run. After the fix, AUTH-009 recorded only the safe outcome label `login form after rejected session`; it did not include account details or tokens. The direct Auth API request from the test environment was blocked at the network layer, so the exact reason `getUser()` did not return a user (revoked session versus auth/network error) remains unconfirmed. That distinction does not change the confirmed redirect-policy defect: either outcome must settle safely on login instead of looping.

## Changes made

- `apps/platform/src/proxy.ts`: retained the optimistic `getClaims()` gate for protected routes and removed Proxy redirects away from auth-entry routes.
- Login, registration, and forgot-password server pages now use `getUser()` before redirecting an already authenticated user. A stale/rejected session can reach the login form, while a valid session is still redirected to its safe destination. Password reset remains outside this convenience redirect so a valid recovery session can reach the reset form.
- Protected layout still requires `getUser()` and continues to redirect unverified sessions to login. No protected route or RLS check was weakened.
- Added AUTH-009 to check that saved state settles on either the protected dashboard or the login form and remains stable after reload.
- Added AUTH-010 to expire the saved Supabase cookie in an isolated in-memory Playwright context and verify that protected navigation resolves to login without a loop.
- Kept public and signed-out tests on an explicitly empty storage state. Authenticated learner tests use the local state and run serially.

## Verification

| Check | Result | Evidence |
|---|---|---|
| Valid saved learner state opens dashboard | **BLOCKED** | The available saved state was rejected and settled on the login form. Manual sign-in is required to verify a currently valid user session. |
| Unauthenticated visitor opens dashboard | **PASS** | AUTH-008, public-and-signed-out project: redirected to `/login?next=...`. |
| Expired auth cookie is rejected | **PASS** | AUTH-010: expired cookie was absent from the browser context; `/dashboard` and reload both stayed on the login route. |
| Redirect loop with existing saved state | **PASS** | AUTH-009: landed on the login form, reloaded, and remained there; no redirect cycle. |
| Authenticated auth-entry convenience redirect | **Implemented; pending valid-session verification** | Login, register, and forgot-password now require `getUser()` before redirecting to dashboard. |
| Playwright saved-state serialization and reuse | **Partially verified** | The file loaded into a fresh isolated context and produced a stable rejection path. Reuse of a valid state awaits manual login. |
| Platform TypeScript check | **PASS** | `npm run typecheck --workspace @bugforge/platform`. |
| E2E TypeScript check | **PASS** | `tsc --noEmit` over Playwright config, specs, fixtures, and page objects. |
| Full Playwright suite | **38 passed, 1 failed, 1 skipped** | Latest 40-test run. The failed logout attempt recorded `net::ERR_NETWORK_ACCESS_DENIED` contacting Supabase Auth; one mailbox-dependent registration/verification test was skipped. JSON statistics are in `test-results/results.json`. |

In the latest full run the learner state was accepted and protected workflows ran. The one skipped case, AUTH-001/AUTH-004, still requires an approved synthetic mailbox. AUTH-008 logout failed because its browser request to Supabase Auth was denied by the network (`net::ERR_NETWORK_ACCESS_DENIED`); the UI stayed signed in and showed an error, so logout is not marked passed. FLOW-001 and AI-003 ran and passed in this session.

## Original seven failures

| Test | Original cause | Current result |
|---|---|---|
| AUTH-002 | Signed-in state was globally applied; the registration route redirected to the dashboard. | **PASS** in the empty-state project. |
| AUTH-006 | Signed-in state redirected login to the dashboard, leaving no login fields. | **PASS** in the empty-state project. |
| AUTH-007 | The authenticated dashboard had no password input for the visibility check. | **PASS** in the empty-state project. |
| PUB-002 | Public navigation ran with learner state, so the Login link redirected to the dashboard. | **PASS** in the empty-state project. |
| FLOW-001 | Test expected `Retesting and regression`; actual heading is `Retesting & regression`. | Assertion fixed; **BLOCKED** until a valid learner session is available. |
| AI-003 | Assertion expected stale disclosure text; the page uses different current wording. | Assertion fixed; **BLOCKED** until a valid learner session is available. |
| AUTH-008 signed-out route check | It inherited learner state and correctly stayed on the dashboard. | **PASS** with empty state. The separate signed-in logout case is blocked by the current saved state. |

## Evidence preservation

Before this investigation’s reruns, the then-current report, JSON results, and output directory were copied to the Git-ignored `.private/qa-evidence/auth-loop-before-fix-20270102/`. Post-fix saved-state and public-auth results are preserved under `.private/qa-evidence/auth-loop-after-fix-saved-state-20270102/` and `.private/qa-evidence/auth-loop-after-fix-public-auth-20270102/`. The final full-run HTML and JSON are preserved under `.private/qa-evidence/auth-loop-full-after-fix-20270102/`.

The initial screenshot and trace ZIP artifacts had already been cleared by the previous run before this investigation began. Their error-context snapshots remained available and showed the prior routing outcomes; the pre-fix archive contains the report and JSON that were still present. Current passing/blocked runs emitted no failure screenshots or traces.

## Remaining blockers and next steps

1. Rerun AUTH-008 where the browser can reach the configured Supabase Auth endpoint; retain the remote sign-out behavior and do not weaken it to bypass network policy.
2. Supply a dedicated synthetic mailbox for AUTH-001/AUTH-004.
3. Continue deferring the separately scoped security checks.
