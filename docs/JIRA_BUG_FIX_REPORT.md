# BugForge Jira bug fix and performance report

**Date:** 2027-01-02  
**Scope:** BF-22, BF-24, BF-26, BF-27, BF-31, BF-32, BF-33, BF-34, BF-35, BF-36, BF-37, BF-38  
**Database changes:** None  
**Deployment:** None

## Results

| Jira | Original issue and root cause | Change or finding | Verification and evidence | Status | Recommended Jira status |
|---|---|---|---|---|---|
| BF-36 | Password mismatch was checked in the browser only. A crafted request could bypass the UI confirmation check. | Added `POST /api/auth/register`; it validates name, email, password length, and confirmation before calling Supabase. The registration form uses this route. Provider errors keep the same generic confirmation response to avoid account enumeration. | Playwright checks verify a mismatch sends no registration request in the UI and receives HTTP 400 from the route. Full suite includes both tests. | **FIXED AND VERIFIED** | Ready for QA review; do not auto-close |
| BF-38 | Proxy `getClaims()` could treat a stale token as signed in and redirect away from login while the protected layout rejected it using `getUser()`, causing a loop. | Kept the existing redirect-loop fix: Proxy only uses claims for the optimistic protected-route gate; auth-entry convenience redirects use authoritative `getUser()`. | AUTH-008, AUTH-009, and AUTH-010 pass for signed-out and expired/rejected sessions. A valid signed-in dashboard session could not be tested because the local saved state is rejected and manual sign-in was unavailable. | **FIXED BUT UNVERIFIED** | Keep open pending valid-session check |
| BF-24 | FinDesk was reported unstyled. Current source already imports its global CSS from the root layout and has the supported Turbopack Tailwind loader. The original missing-style state could not be reproduced; stale server/build state is possible but unconfirmed. | No app config change was warranted. Added regression coverage for stylesheet response and computed background color. | Direct-navigation Playwright test passes in development. Production build passes; production browser smoke check returned HTTP 200, stylesheet HTTP 200, and computed canvas background `rgb(244, 247, 245)`. | **ALREADY RESOLVED** | Ready for QA review; retain evidence |
| BF-26 | Homepage ShopFlow, TripDesk, and FinDesk cards were decorative “Coming soon” cards without destinations. | Added app-specific links to `/playground?app=...`; the protected playground shows the selected app, with a link back to all apps. The existing auth gate and release routes remain in place. | Playwright checked all three card destinations and the unauthenticated redirect. The signed-in selected-app view is covered by a test but skipped under the invalid local session. | **FIXED BUT UNVERIFIED** | Keep open pending authenticated launch check |
| BF-32 | Dashboard BugForge brand navigation was reported not to return home. | Existing workspace brand already links directly to `/` and does not call logout. No source change was needed. | Source inspection confirms the route and absence of logout behavior. The authenticated click test was added but skipped because no valid learner session was available. | **ALREADY RESOLVED** | Ready for QA review; retain authenticated check |
| BF-34 | The retest queue displayed passed and failed retests under “awaiting a result.” | Added deterministic retest grouping: assigned/in-progress are awaiting, blocked records have their own section, and passed/failed records appear in completed history with close/reopen meaning. | Added and passed a status-grouping regression test for assigned, in-progress, blocked, passed, and failed. Platform production build passed. | **FIXED AND VERIFIED** | Ready for QA review; do not auto-close |
| BF-27 | Profile/dashboard/Virtual QA Lead page trees each repeated user and profile reads already performed by the protected layout. | Reused the request-scoped `getCurrentUser` cache and added a request-scoped cached profile lookup across protected layout, dashboard, profile, and QA Lead. This removes duplicate reads within the same render; an authenticated live database timing comparison was unavailable. | Platform typecheck/build and lint pass. Exact authenticated query and timing counts remain unmeasured without a valid learner session. | **FIXED BUT UNVERIFIED** | Keep open pending authenticated profiling |
| BF-31 | Bug report and test-case save actions could be triggered concurrently before the in-flight UI state settled; progress text was generic for draft versus submit. | Added synchronous in-flight locks to both forms so a second handler invocation is ignored while a request is active. Existing validation, endpoint order, attachments, and scoring paths remain unchanged. | Typecheck, lint, and production build pass. Live database submission timing and the protected form workflow were not exercised because the saved session is invalid. | **FIXED BUT UNVERIFIED** | Keep open pending authenticated submit/retry check |
| BF-35 | Authentication forms needed clearer stable loading feedback; server-side registration also lacked confirmation-password validation. | Login submit now has a full-width stable action area. Registration uses the server validation route from BF-36. Supabase password sign-in, email confirmation, and redirects remain unchanged. | BF-33 desktop/mobile mocked-login geometry test passes. Registration mismatch UI/API tests pass. A real verified sign-in, registration, and email delivery were not tested in this run. | **FIXED BUT UNVERIFIED** | Keep open pending synthetic mailbox/session checks |
| BF-37 | Protected QA Lead/dashboard rendering repeated identity/profile work; Groq response latency was not separated from app rendering. | Request-scoped identity/profile reuse is applied to QA Lead and dashboard. Existing Groq streaming and rule-based fallback were left unchanged. No provider swap or model change. | Build/lint pass. Protected chat and external Groq timing were not exercised because a valid learner session was unavailable. | **FIXED BUT UNVERIFIED** | Keep open pending authenticated and Groq timing check |
| BF-22 | Home navigation was reported off-center. The prior grid layout already balanced both sides of the navbar. | No source change needed; retained the existing centered nav grid. | New Playwright check confirms the desktop nav group center is within 1 CSS pixel of its shell center. Mobile navigation opens, exposes Home, and has no horizontal overflow. | **ALREADY RESOLVED** | Ready for QA review; retain regression check |
| BF-33 | Sign-in text and spinner could shift or appear off-center during loading. | Made the auth submit control fill its form width and prevented text wrapping while loading. | Playwright measured desktop and mobile button centers before/during a delayed mocked sign-in; center stayed within 2 CSS pixels and width within 1 pixel. | **FIXED AND VERIFIED** | Ready for QA review; do not auto-close |

## Performance measurements

Production smoke measurements were taken once with a fresh headless Chromium process after the changes. Values are milliseconds from the Navigation Timing entry; transfer size is for the document response. They are single-run observations, not statistical benchmarks.

| Page | HTTP | TTFB | Load event | Document bytes | Stylesheet |
|---|---:|---:|---:|---:|---|
| Platform home | 200 | 451 ms | 770 ms | 14,239 | 200 |
| Platform login | 200 | 36 ms | 100 ms | 4,990 | 200 |
| Platform registration | 200 | 27 ms | 52 ms | 5,134 | 200 |
| FinDesk production home | 200 | 242 ms | 378 ms | 5,021 | 200 |

No trustworthy pre-change route-level timing sample was captured, so these values must not be treated as before/after improvements. Authenticated profile, dashboard, report/case submission, and Groq timings are blocked on a usable synthetic session. Source inspection shows the protected layout and pages previously duplicated `getUser()` and profile reads; the new request-scoped cache reduces repeated same-request identity and profile reads to one each. Database-level timing was not available in this environment.

The full Playwright run before these changes had 30 tests and took 49.6 seconds. The current run has 40 tests and took 57.0 seconds; this is not a comparable page-performance benchmark because the suite grew and runs include server startup and compilation. Do not infer a regression from that difference.

## Regression execution

- Final full Playwright run: **40 total, 22 passed, 0 failed, 18 skipped**.
- The 18 skips are due to the rejected saved learner session (protected workflows, including authenticated BF-32/BF-26 checks) and the existing synthetic mailbox requirement for registration/email verification. Skipped checks are not passed.
- Platform, ShopFlow, TripDesk, and FinDesk production builds all passed.
- Platform, ShopFlow, TripDesk, and FinDesk lint all passed after addressing the existing portfolio component effect lint error.
- TypeScript was checked by all four production builds; the explicit FinDesk typecheck also passed.
- FinDesk direct-development and production CSS smoke checks passed.
- No practice-app intentional defects were edited. ShopFlow, TripDesk, and FinDesk submodules remain unchanged.
- No Supabase migration or production data change was made.

## Remaining risks and next steps

1. Recreate a valid local Playwright state from a visible interactive PowerShell window with `npm run test:e2e:auth-setup`, then rerun the suite. Keep the state file private and do not send tokens or cookies in chat.
2. Re-run authenticated BF-32 and BF-26 checks, dashboard/profile timing, report/test-case duplicate-submission checks, and the Virtual QA Lead/Groq timing checks.
3. Use an approved synthetic mailbox for end-to-end registration and verification-email checks.
4. Capture repeatable before/after samples for protected routes and submissions under the same server, browser, session, and data conditions before claiming a measured performance improvement.
5. Continue to defer the separately scoped comprehensive security test pass. No Jira ticket was automatically closed.
