# BugForge Session 1 — Security Execution Report

**Scope:** AUTH-003 and SEC-001/002/003/005/006  
**Execution date:** 2027-01-01  
**Environment:** Local BugForge platform at `http://localhost:3000`; no practice-app listener was verified on ports 3001–3003  
**Result key:** PASS = executed and met expected result; FAIL = executed and did not meet expected result; BLOCKED = execution could not be completed safely or required access/setup was unavailable.

## Summary

| Case | Result | Summary |
|---|---|---|
| AUTH-003 | BLOCKED — partial PASS | User reports duplicate signup attempt returned HTTP 200 with a generic confirmation message and did not create a duplicate Supabase account. Independent profile-row and raw network response-content checks remain pending. |
| SEC-001 | BLOCKED | Two isolated Playwright contexts were created, but both remain at login. No cross-user record read/write/delete could be performed. |
| SEC-002 | BLOCKED | Anonymous API baseline checks ran. Protected calls returned 401/redirect and unsupported methods returned 405; no authenticated Test User 1 vs Test User 2 ownership checks ran. |
| SEC-003 | BLOCKED | Static review found private schema/table revocations and RLS declarations. Runtime catalogue and ledger access checks require anon/learner requests; no privileged SQL was used. |
| SEC-005 | BLOCKED | Invalid callback code was rejected and an external redirect was not followed. Cookie attributes and expired-session behavior still need an authenticated browser session. |
| SEC-006 | BLOCKED | High-confidence key-pattern scans found no matches in tracked files, existing builds, or the observed local Next development log. The scan is not exhaustive. |

**Confirmed runtime defects:** None. No runtime test was completed, so this is not evidence that the runtime security controls pass.  
**Application/schema changes:** None. The user reports no duplicate account was created by AUTH-003; no other database-changing tests were attempted.  
**Secrets/tokens disclosed:** No.

## Runtime setup and anonymous HTTP evidence

- Port 3000 was already occupied by an existing Next.js development server. A second `npm.cmd run dev:platform` attempt reported the existing server and exited; the temporary second start was not kept. The existing server returned HTTP 200 for the public landing page.
- Browser-control service reported that browser access is unavailable. No credentials, cookies, or tokens were requested or accessed.
- Playwright was installed only under the system temp directory (no BugForge package or source files changed). Two separate browser contexts were launched and each opened `/login`. At the latest check both URLs were still `/login`; no login form values, cookies, or tokens were read.
- The requests below were sent without cookies or authorization headers. Responses were captured as status/redirect metadata only; response bodies were discarded.

| Request | Observed result | Interpretation |
|---|---|---|
| `GET /` | 200 | Public landing page is reachable. |
| `GET /dashboard` | 307 to `/login?next=%2Fdashboard` | Unauthenticated dashboard request is redirected to login. |
| `GET /api/qa-lead/conversations` | 401 | Unauthenticated API request is denied. |
| `GET /admin` | 307 to `/login?next=/dashboard` | Admin content was not returned. Redirect target is surprising for `/admin`; inspect on resume, but this is not a proven security bypass. |
| `GET /auth/callback?code=invalid-session-code&next=https://evil.example` | 307 to local `/login?auth_error=callback` | Invalid callback code was rejected; redirect stayed on localhost. No valid or expired session token was used. |

Additional anonymous endpoint/method matrix used only the fixed synthetic non-existent UUID `00000000-0000-4000-8000-000000000000`; no existing record was addressed:

| Request | Status | Meaning/limit |
|---|---:|---|
| `GET /api/bug-reports/:id` | 405 | No GET handler at this API route. Does not verify report RLS. |
| `PATCH /api/bug-reports/:id` | 401 | Unauthenticated request rejected before record lookup; does not verify cross-user ownership. |
| `DELETE /api/bug-reports/:id` | 405 | No DELETE handler at this API route. Does not verify database DELETE RLS. |
| `GET /api/bug-reports` | 405 | No GET handler at this API route. |
| `GET /api/qa-lead/conversations/:id` | 401 | Unauthenticated request rejected before record lookup. |
| `DELETE /api/qa-lead/conversations/:id` | 405 | No DELETE handler at this API route. |
| `GET` and `DELETE /api/qa-lead/assignments` | 405 | No handlers for these methods; this route exposes POST only. |
| `GET` and `DELETE /api/test-cases/save` | 405 | No handlers for these methods; this route exposes POST only. |

## Case details and evidence

### AUTH-003 — Duplicate registration and profile creation

- **Overall result:** BLOCKED — partial PASS
- **Duplicate-account prevention subcheck:** PASS (manual result reported by the user; not independently observed by the assistant)
- **Expected:** Existing-address signup does not reveal account existence and creates no duplicate profile or session.
- **Manual evidence reported:** Duplicate registration was attempted; HTTP response status was 200; the generic confirmation message appeared; no duplicate Auth account was created in Supabase. No account address, response body, credential, or token is recorded here.
- **Pending evidence:** Independently verify whether a duplicate profile row was created; inspect the network response content for account-enumeration differences against an appropriate synthetic control; confirm session state did not change. The raw network response content was not independently inspected.
- **Source evidence:** `apps/platform/src/components/auth/auth-form.tsx` handles `user_already_exists`/`email_exists` with the same login confirmation path; it also comments that Supabase confirmation-enabled signup responses are intentionally indistinguishable.
- **Defect found:** No duplicate-account creation was reported. Profile and response-content checks remain unverified.

### SEC-001 — Cross-user data isolation and Supabase RLS

- **Result:** BLOCKED
- **Expected:** Learner B cannot read or modify Learner A’s profiles, bug reports, test cases, executions, conversations, attachments, assignments, or portfolio selections.
- **Evidence reviewed:** `supabase/migrations/20261231000300_qa_workspace.sql` enables RLS and defines `auth.uid() = user_id` policies for bug reports, attachments, test cases, steps, executions, and execution attachments (for example lines 29–43, 107–115, 138–150, 164–174, 232–256). This is source evidence only, not proof of the live database state.
- **Why blocked:** Both Playwright contexts remained at `/login`; therefore no two normal learner sessions were available. The connected Supabase query tool would execute with elevated database privileges and was not used for learner-permission tests.
- **Recommendation:** Run cross-user GET and denied UPDATE/DELETE attempts with two ordinary synthetic learner sessions against the development project. Capture status/result and verify both users’ records remain unchanged.
- **Defect found:** None confirmed. Live RLS drift from migrations remains unverified.

### SEC-002 — API authentication and ownership validation

- **Result:** BLOCKED
- **Expected:** Protected APIs reject anonymous calls and reject forged owner IDs or another learner’s record IDs.
- **Evidence reviewed:** `apps/platform/src/proxy.ts` checks Supabase claims before allowing configured protected paths (lines 5–6, 34–39). Protected server layout calls `supabase.auth.getUser()` in `apps/platform/src/app/(protected)/layout.tsx`. These checks do not replace endpoint-by-endpoint runtime ownership tests.
- **Runtime evidence:** Anonymous `GET /dashboard` returned 307 to login; anonymous `GET /api/qa-lead/conversations` returned 401. Anonymous `GET /admin` returned 307 to login. Response bodies were discarded.
- **Runtime evidence:** See the anonymous HTTP and method matrix above. Requests used no cookies/auth headers. A fixed non-existent UUID was used only for method routing checks; no record was addressed or changed.
- **Why blocked:** Cross-user ownership validation requires normal learner sessions. Browser-control access is unavailable, and both isolated Playwright contexts remain unauthenticated. The anonymous 401/405 results do not establish Test User 2’s access to Test User 1 data.
- **Recommendation:** After manual sign-in as A and B in separate browser profiles, call read-only endpoints as B with A’s record IDs and record status/results. Only attempt writes if each specific test is authorized; verify records remain unchanged.
- **Defect found:** None confirmed.

### SEC-003 — Private defect catalogue and points protection

- **Result:** BLOCKED
- **Expected:** Learners cannot read the private defect catalogue or mutate the points ledger; only safe, explicitly public data is exposed.
- **Evidence reviewed:** `supabase/migrations/20261231000600_bug_validation_scoring.sql` creates/revokes access to the `private` schema (lines 3–4), enables RLS and revokes table access for `private.defect_catalogue` (35–36) and `private.bug_score_ledger` (53–54), and grants authenticated execution of the report submission function (137). These declarations do not prove that the production/development project has the same applied schema or that other exposed RPCs are safe.
- **Why blocked:** The anonymous API route check ran, but an ordinary learner API session is still unavailable. Direct SQL with elevated privileges was deliberately not used. No learner mutation attempt was sent.
- **Recommendation:** Verify REST/RPC denial and safe public responses with anon and normal learner clients. Attempt ledger insert/update/delete only through the learner client, and confirm it is denied. Probe public portfolio/leaderboard output for private catalogue fields without retrieving private table contents.
- **Defect found:** None confirmed. Applied-schema state and all callable RPC grants remain unverified.

### SEC-005 — Session cookies and invalid/expired tokens

- **Result:** BLOCKED
- **Expected:** Session cookie settings are appropriate for the running environment, external redirects are rejected, and invalid/expired auth tokens do not grant access.
- **Evidence reviewed:** `apps/platform/src/lib/supabase/config.ts` constrains redirect destinations to same-origin paths (line 15 onward). `apps/platform/src/app/auth/callback/route.ts` restricts OTP types and exchanges/verifies the supplied auth material (lines 7–31). `@supabase/ssr` cookie integration is present in `apps/platform/src/lib/supabase/server.ts` and `apps/platform/src/proxy.ts`.
- **Runtime evidence:** Invalid callback-code request with external `next=https://evil.example` returned 307 to local `/login?auth_error=callback`; no external redirect was followed.
- **Why blocked:** No authenticated HTTP response was available to inspect session cookie attributes, and no valid/expired ordinary session token was available for expiration/replay checks. Source-level defaults are not runtime cookie verification.
- **Recommendation:** With a normal synthetic learner session, inspect `Set-Cookie` attributes without copying cookie values into the report; test an external `next` URL and an expired/invalid token in the development environment. Redact all token material from evidence.
- **Defect found:** None confirmed.

### SEC-006 — Sensitive information in source, builds, and logs

- **Result:** BLOCKED (static source/build checks found no matching patterns; runtime logs unavailable)
- **Expected:** No API keys, cookie secrets, service credentials, or other sensitive values are committed, bundled, or written to application logs.
- **Evidence reviewed:** Read-only scan for high-confidence key signatures (`gsk_…`, `sb_secret_…`, and `sk_live_…`) found zero matching files in tracked repository contents, existing `.next` build directories for platform and all three practice apps, and `apps/platform/.next/dev/logs/next-development.log`. Tracked dotenv files were only `.env.example` and `apps/platform/.env.example`; `apps/platform/.env.local` is ignored by `.gitignore`. No other `*.log` files were found by the repository scan.
- **Limitations:** Pattern scanning is not a complete secret detector; it only establishes that these specific high-confidence key patterns were not found in the scanned paths. Provider/database service logs were not accessible. Local ignored environment files were not read or printed.
- **Recommendation:** Before final sign-off, inspect authorized runtime logs through a redacting workflow and run the organization’s approved secret scanner over repository history and release artifacts. Keep any output to file paths and redacted match categories.
- **Defect found:** No high-confidence literal key pattern found in the inspected tracked source/build artifacts. Runtime-log result remains unverified.

## Static review notes (not runtime test results)

- `apps/platform/src/components/auth/auth-form.tsx` uses a generic invalid-credential message and routes unverified-email cases to a confirmation message.
- `apps/platform/src/lib/supabase/config.ts` has a same-origin redirect-path guard; the auth callback accepts only listed OTP types.
- The migration files describe owner-scoped RLS and private-schema revocations. Applied database policies/grants were not inspected using privileged SQL because this session requires normal learner credentials for permission testing.
- These source observations are not marked PASS and do not replace the blocked runtime cases above.

## Required to resume

1. For AUTH-003, complete the pending profile-row, raw network response-content, and session-state checks using the existing synthetic account only. Do not post the account address or raw response here.
2. Sign into Test User 1 and Test User 2 in separate browser profiles. Browser-control access is unavailable in this session, so provide only redacted outcomes/status codes from the learner-level checks; do not share credentials, cookies, or tokens.
3. Confirm that the development app points to the development Supabase project and contains only approved synthetic test data before any account/profile observation.
4. For SEC-006 final sign-off, inspect authorized provider/database logs through a redacting workflow. Never paste raw authentication tokens or secret values.

