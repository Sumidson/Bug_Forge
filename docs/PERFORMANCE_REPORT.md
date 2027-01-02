# BugForge performance review

**Date:** 2027-01-02  
**Scope:** BF-27, BF-31, BF-33, BF-35, BF-37
**Environment:** Local Windows development machine; public navigation measured on a Next.js production build at `http://localhost:3004`; authenticated routes and operations measured on the development server at `http://localhost:3000`; Chromium headless; Supabase project configuration loaded from the local ignored environment file. No credentials, tokens, or profile data were recorded.

## Executive summary

- Historical route-level measurements from before the earlier BF-27/31/35/37 changes are unavailable. This report does not claim a numeric before/after speedup where a comparable baseline was not recorded.
- **BF-33/BF-35 follow-up:** Login loading layout is stable, duplicate submits are synchronously blocked, and the redundant post-login route refresh was removed. The current browser environment still blocks Supabase Auth network access, so valid login-to-dashboard latency is not measurable here and no sub-two-second claim is made.
- Measured public route load time after one warm-up: 7 samples each. Median and p90 are listed below. Authenticated dashboard, profile, and QA Lead pages were then measured with three warm samples each.
- Registration password-mismatch server validation returned HTTP 400 in a median 15 ms (p90 23 ms across 10 warm samples). This validates local request processing only; it does not measure Supabase account creation or email delivery.
- Source review found two avoidable requests: the QA Lead refreshed the conversation list after every message in an existing conversation, and test-case save fetched a case key the client never used. Both are optimized. Exact latency savings are not yet measured.
- The final full Playwright run after both request reductions had 40 tests: 38 passed, 1 failed, 1 skipped. The failure was logout: the browser request to Supabase Auth returned `net::ERR_NETWORK_ACCESS_DENIED`. The email creation/verification test was skipped because it requires an approved mailbox.

## Measurements

### Browser route loads

Measurements use the production build, same local host, same headless Chromium process/context, one discarded warm-up navigation, and seven recorded navigations per route. Load time is navigation start through `loadEventEnd`; it includes local server response and browser rendering. Values are rounded to the nearest millisecond. The document byte count and CSS application are from the final sample. These are local observations, not production-user latency estimates.

| Route requested | Final route / status | Median load | p90 load | Document bytes | Stylesheets applied |
|---|---|---:|---:|---:|---|
| `/` | `/`, 200 | 414 ms | 468 ms | 14,244 | Yes |
| `/login` | `/login`, 200 | 204 ms | 211 ms | 4,991 | Yes |
| `/register` | `/register`, 200 | 221 ms | 232 ms | 5,135 | Yes |
| `/dashboard` signed out | `/login`, final 200 | 217 ms | 231 ms | 5,009 | Yes |
| `/profile` signed out | `/login`, final 200 | 208 ms | 224 ms | 5,012 | Yes |
| `/qa-lead` signed out | `/login`, final 200 | 216 ms | 229 ms | 5,013 | Yes |

The dashboard, profile, and QA Lead rows above are auth-gate/redirect timings only. Their authenticated measurements are below.

### Authenticated protected-page loads

Measured on the development server with the approved learner's local Playwright state. One warm-up was discarded, then three navigation samples were collected per route. Values include the browser `load` event and waiting for visible `<main>`. The QA Lead range contains one 2.65-second outlier.

| Route | Samples | Median | Range |
|---|---:|---:|---|
| `/dashboard` | 3 | 1,630 ms | 1,579–1,675 ms |
| `/profile` | 3 | 897 ms | 854–914 ms |
| `/qa-lead` | 3 | 945 ms | 862–2,645 ms |

### Registration and login

| Operation | Result | Samples | Median | p90 | Limits |
|---|---|---:|---:|---:|---|
| Registration mismatch validation (`POST /api/auth/register`) | HTTP 400; provider not called | 10 warm samples | 15 ms | 23 ms | Measures local validation and response only. No user was created. |
| Login form route load | HTTP 200 | 7 warm samples | 204 ms | 211 ms | Route/render only; no credential submission. |
| Registration form route load | HTTP 200 | 7 warm samples | 221 ms | 232 ms | Route/render only; no valid signup or email delivery. |
| Synthetic invalid-login attempt | No Supabase response; browser request failed | 1 | UI status in 143 ms | — | `net::ERR_NETWORK_ACCESS_DENIED` on `/auth/v1/token`; actual auth processing latency unavailable. |
| Valid login processing | Not measured | — | — | — | Requires the sign-in credential, which was not used or stored by the runner. |
| Valid registration and confirmation flow | Not measured | — | — | — | Requires approved synthetic mailbox; intentionally no account was created during this measurement. |

**BF-33 follow-up sample (2027-01-02, local development server):** With synthetic invalid credentials, the browser started `/auth/v1/token` 129 ms after click, the browser request failed at 143 ms, and the generic status was visible at 161 ms. Supabase returned no response (`net::ERR_NETWORK_ACCESS_DENIED`), so these values measure the blocked local path and error UI only, not Supabase authentication latency. The earlier invalid-attempt sample showed status at 143 ms; the 18 ms difference is not a meaningful before/after comparison.

### Bug report, test case, and Virtual QA Lead operations

| Operation | Result | Samples | Timing | Notes |
|---|---|---:|---|---|
| Bug report submit | HTTP 201 | 1 synthetic submission | API response 1,045 ms; click-to-detail 2,476 ms | Development server; synthetic unmatched report received no points. |
| Test case save | HTTP 201 | 1 synthetic submission | API response 1,027 ms; click-to-detail 1,964 ms | Development server. Sample captured before removing unused `case_key` read. |
| QA Lead response | HTTP 200 | 1 synthetic question | Headers 2,300 ms; complete streamed reply 2,312 ms | Groq response, not rules fallback. One sample only. |
| Existing QA Lead conversation follow-up | No separate timed sample | — | One fewer GET after existing-conversation reply | Client moves known conversation row locally. New conversation still fetches the list once for server-generated data. Exact time saved is unmeasured. |
| QA Lead initial history | Not separately timed | — | One conversation detail GET | Authenticated interaction occurred; isolated request timing was not captured. |

## Bottlenecks and optimizations

### Applied

1. **QA Lead conversation-list refresh:** Existing conversations no longer make a redundant list GET after every streamed answer. The active conversation is reordered locally. A newly created conversation still requests the list once because the server provides its ID and title.
2. **Test-case save follow-up query:** Removed the unused post-save lookup for `case_key`; the response now returns the saved ID, which is the only field consumed by the client.
3. **Protected identity/profile reads:** The previous BF-27 change uses React request-scoped caching for current user and profile reads, shared between protected layout and page components. This preserves the authenticated user lookup and user-scoped profile query. Runtime query counts and latency are still unmeasured.
4. **Submission double-click protection:** BF-31 form handlers use synchronous in-flight locks so concurrent clicks do not issue duplicate save/submit requests. This protects against duplicate requests; it does not accelerate a single server/database operation.
5. **Auth form layout/validation:** BF-35 stabilizes the loading button layout; registration validation rejects malformed/mismatched input before calling Supabase. The mismatch validation timing above is not a valid signup timing.

6. **BF-33 auth navigation and duplicate submits:** Removed `router.refresh()` immediately after `router.replace()` on successful sign-in and after registration confirmation navigation. The route replacement already requests the destination; the extra refresh could trigger a second RSC render and repeat dashboard initialization. A synchronous in-flight ref now rejects rapid duplicate submits before React's disabled-state render. No auth checks or cookie/session validation were removed.
7. **BF-33 button alignment regression:** The shared auth submit button keeps flex centering, a fixed 48px height, and stable width/padding. BF-33 Playwright checks passed at desktop and mobile sizes. A direct browser state comparison measured 394 × 48px before and during simulated loading.

### Remaining candidates

- The dashboard starts 15 concurrent Supabase reads/RPCs for counts, recent activity, scoring, and workflow. They cover different visible data and RLS remains authoritative, so they were not combined or removed without authenticated measurements and a migration-level design review. This query fan-out is a candidate for a single carefully scoped `auth.uid()`-bound aggregate RPC if measurements show it dominates response time.
- Dashboard and profile are measured with three authenticated samples each, but this is too small to infer a stable before/after change. Submission and Groq operation timing each have one sample.
- Production-like region, network, cache, and concurrent-user performance remain outside this local single-browser measurement.
- The local browser cannot reach the configured Supabase Auth endpoint. Valid login, logout, token refresh, and expired-session timings cannot be measured until that network path is available.

## Before/after availability

No historical, comparable per-route or per-operation baseline exists for BF-27, BF-31, BF-35, or BF-37. The previous QA run duration (49.6 seconds for 30 tests) and current suite duration are not page-performance measurements and are not compared. For the two changes in this report, the verified source-level change is one fewer follow-up request per saved test case and one fewer list request per reply in an existing chat; milliseconds saved are unmeasured.

## Verification

- Platform production build: passed after the two request reductions.
- Platform TypeScript check and lint: passed after both request reductions.
- Final full Playwright run: 40 total, 38 passed, 1 failed, 1 skipped (about 2.1 minutes).
- The valid learner session ran protected reports, test cases, dashboard, portfolio, retesting, and QA Lead tests. Logout failed because Supabase Auth was unreachable from the browser (`net::ERR_NETWORK_ACCESS_DENIED`); the app showed its error state and did not falsely claim sign-out. Registration/email verification remained skipped because an approved mailbox was unavailable.
- Auth regression after BF-33/BF-35 changes: `tests/e2e/authentication.spec.ts` completed with 8 passed and 1 skipped. This includes desktop/mobile loading-button alignment, malformed registration validation, server-side password-mismatch rejection, invalid synthetic credentials, password visibility, and signed-out route protection. The skip is email creation/verification, which requires an approved mailbox.
- Valid sign-in, successful dashboard arrival, logout, and expired-session behavior remain unverified in this run because the browser cannot reach Supabase Auth (`net::ERR_NETWORK_ACCESS_DENIED`).
- TypeScript check passed after the auth changes. The button's normal and simulated loading boxes were equal (394 × 48 px) in Chromium.
- Synthetic report and test-case submissions and a QA Lead question were sent through the UI. The normal app flows left synthetic learner-owned records; no direct database changes were made. No credentials or tokens were logged. No SQL, RLS, auth-policy, or practice-app submodule changes were made.

## Required follow-up

1. Rerun logout where the browser can reach the configured Supabase Auth endpoint. Keep remote sign-out behavior intact; do not weaken it to work around a network restriction.
2. Repeat test-case save latency after removing the unused follow-up query, under matching conditions. The recorded sample predates that change.
3. Collect larger authenticated route and QA Lead samples; page samples currently have three observations each and operation timings have one each.
4. Keep email-confirmation checks pending until an approved synthetic mailbox is available.
5. If repeated authenticated timings show dashboard query fan-out dominates, profile the Supabase queries before proposing an `auth.uid()`-scoped aggregate RPC.
