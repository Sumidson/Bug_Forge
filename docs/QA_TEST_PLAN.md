# BugForge MVP QA Test Plan

**Document status:** Ready for QA planning  
**Execution status:** Not started; no cases in this plan have been run  
**Scope:** Existing BugForge platform and the ShopFlow, TripDesk, and FinDesk practice applications  
**Test style:** Functional, negative, boundary, integration, security, responsive, and performance checks

## 1. Risk and priority

| Priority | Meaning | Typical impact |
|---|---|---|
| P0 | Critical | Authentication or isolation bypass, unauthorized points/release access, data loss, or a core flow unavailable to all users. Run first. |
| P1 | High | Important learner/admin workflow broken, incorrect authoritative result, or a major app integration failure. |
| P2 | Medium | A contained feature, validation, or supported viewport has a defect with a workaround. |
| P3 | Low | Minor presentation or usability issue without material workflow impact. |

Run P0 cases first, then P1, P2, and P3. For a failure, record build/commit, environment, browser/device, account role, test data, timestamp, evidence, and the observed result. Do not treat intentionally buggy v1 behavior as an application defect; compare it with the documented training scenario and verify that only an authorized learner release changes that behavior.

## 2. Environment and test data prerequisites

- Start the platform and practice apps using the repository workspace scripts on their documented local ports (platform 3000, ShopFlow 3001, TripDesk 3002, FinDesk 3003). Record any port conflict rather than silently using the wrong process.
- Use a non-production Supabase project with the migrations expected for the build under test applied. Record the migration state before execution. Do not use real personal, financial, or payment data.
- Prepare two confirmed learner accounts (Learner A and Learner B), one administrator account provisioned through the approved server-side role process, and an accessible mailbox for signup and recovery messages. Do not grant a learner their own admin role.
- Prepare isolated browser profiles for the learners; clear sandbox state only when the case calls for a clean profile. Use synthetic names, addresses, and test data.
- Configure the current Groq integration and the practice apps’ required local environment values. Keep secrets out of screenshots, logs, bug reports, and test evidence. No backup Groq key is required for this plan.
- Prepare a challenge with available assignments/test cases and known deterministic defect records. Keep the private defect catalogue out of learner test notes and browser-facing evidence.
- Use the app requirements for exact product, travel, and finance values. Record app version/release ID for every integration case.
- This plan is a test design artifact. Comprehensive manual execution and Playwright automation are intentionally deferred.

## 3. Public site and navigation

| ID | Scenario | Preconditions | Steps | Expected result | Priority | Initial status |
|---|---|---|---|---|---|---|
| PUB-001 | Landing page loads with primary content | Platform available; signed out | Open `/`; inspect header, hero, primary actions, and lower sections | Page renders without a runtime error; primary links and content are usable | P1 | Not Run |
| PUB-002 | Public navigation destinations | Signed out | Follow Home, About, Features, Login, and Register links; use browser Back | Each link reaches the intended route; browser navigation works; no broken internal link | P2 | Not Run |
| PUB-003 | Unknown route uses custom 404 | Signed out | Open a random nonexistent path and a nested nonexistent path | BugForge 404 page appears, provides a working route back to Home, and returns a not-found response | P2 | Not Run |
| PUB-004 | Responsive public navigation | Desktop, tablet, and narrow mobile viewports | Open `/`; resize or use device emulation; open/close mobile navigation and activate links | Navigation remains readable, operable, and does not overlap or overflow; links work by touch and keyboard | P2 | Not Run |

## 4. Registration, login, logout, and email verification

| ID | Scenario | Preconditions | Steps | Expected result | Priority | Initial status |
|---|---|---|---|---|---|---|
| AUTH-001 | Register with valid new credentials | Accessible test mailbox; signed out | Submit valid full name, email, matching policy-compliant password and confirmation | Success state is shown without exposing secrets; confirmation email is sent; user is directed to the login flow as designed | P1 | Not Run |
| AUTH-002 | Registration validation boundaries | Signed out | Try malformed email, blank name, too-short password, mismatched confirmation, and boundary-valid inputs | Invalid input is rejected with field-specific feedback; valid boundary values are accepted | P1 | Not Run |
| AUTH-003 | Duplicate registration privacy | An account already exists | Submit the existing email with otherwise valid data | Response does not reveal whether the address is registered; no duplicate profile or session is created | P0 | Not Run |
| AUTH-004 | Email confirmation link | AUTH-001 completed; mailbox accessible | Open the newest confirmation link once; then try reusing it | First valid use confirms the account and reaches the intended safe route; stale/reused link shows a recoverable error | P1 | Not Run |
| AUTH-005 | Login success and unverified account | One confirmed and one unconfirmed test account | Log in with confirmed credentials; repeat with unconfirmed credentials | Confirmed user reaches the intended protected route; unverified user receives a clear next step and no protected access | P0 | Not Run |
| AUTH-006 | Login invalid credentials and rate/edge inputs | Signed out | Try wrong password, unknown email, blank fields, and malformed email | Generic safe failure is shown; no account enumeration; no session is created; UI remains responsive | P0 | Not Run |
| AUTH-007 | Password visibility and session persistence | Confirmed learner | Toggle password visibility; sign in; reload and open another protected route | Toggle changes only display; session persists securely through supported navigation/reload | P1 | Not Run |
| AUTH-008 | Logout and protected-route denial | Signed in | Log out; use Back; directly open `/dashboard` and another protected route | Session is invalidated; protected content is not exposed from cache; user is redirected to login or safe public route | P0 | Not Run |
| AUTH-009 | Password recovery and reset | Confirmed account with mailbox | Request recovery for valid and unknown address; open valid link; submit mismatched, too-short, and valid new password; sign in with new password | Request response avoids account enumeration; valid reset changes password; invalid reset is rejected; old password no longer works | P0 | Not Run |

## 5. Dashboard and user profile

| ID | Scenario | Preconditions | Steps | Expected result | Priority | Initial status |
|---|---|---|---|---|---|---|
| DASH-001 | Dashboard data for new learner | Confirmed learner with no activity | Open `/dashboard`; inspect totals, actions, assignments, and empty states | Empty values are truthful and clearly labeled; no fabricated activity or ranking is shown as real | P1 | Not Run |
| DASH-002 | Dashboard aggregates after activity | Learner with known reports, tests, assignments, and points | Complete a verified report and test activities; reload dashboard | Counts and recent items match authoritative records; refresh does not duplicate or inflate values | P1 | Not Run |
| DASH-003 | Profile update and field boundaries | Signed-in learner | Change full name, experience level, GitHub and LinkedIn URLs; try invalid URL and overlong values | Valid changes persist; invalid values are rejected safely; another learner’s profile is unchanged | P1 | Not Run |
| DASH-004 | Profile update races and failed backend | Signed-in learner; network interruption can be simulated | Submit an edit twice quickly; repeat while request fails | UI prevents misleading success; saved state is consistent after reload; errors are recoverable | P2 | Not Run |
| DASH-005 | Account/settings navigation | Signed-in learner | Open account and settings routes; follow profile and password actions | Account route reaches its intended destination; settings show current account data and password recovery action | P2 | Not Run |

## 6. Practice application launch and application flows

### Shared launch/integration

| ID | Scenario | Preconditions | Steps | Expected result | Priority | Initial status |
|---|---|---|---|---|---|---|
| APP-001 | Launch all three apps from workspace | Signed in; all app servers available | Launch ShopFlow, TripDesk, then FinDesk from dashboard/workspace | Correct app opens with a valid scoped handoff; displayed app/version matches selected release | P0 | Not Run |
| APP-002 | Missing, expired, altered, or wrong-scope handoff | Signed out or use tampered/expired token | Open launch endpoint directly; alter token; reuse token for another app or learner | Server rejects unauthorized/expired/wrong-scope handoff; no fix flag is accepted from client input | P0 | Not Run |
| APP-003 | Local sandbox separation and reset | Learner A and B in separate profiles | Add local app data as A; open same app as B; reset A sandbox | B does not see A’s local data; reset removes only the intended local sandbox state | P1 | Not Run |

### ShopFlow

| ID | Scenario | Preconditions | Steps | Expected result | Priority | Initial status |
|---|---|---|---|---|---|---|
| SF-001 | Browse, search, filters, and sort | ShopFlow running; seeded catalogue present | Browse catalogue; search exact/partial/no-match text; filter category and inclusive price bounds; sort both directions | Matching products and counts are correct; empty search state is clear; controls compose consistently | P1 | Not Run |
| SF-002 | Product detail and cart quantity boundaries | Product available | Open product; add, increment, decrement, remove; try zero/negative/non-numeric quantity through UI/API | Product details are consistent; quantity constraints are enforced; cart total updates once per action | P1 | Not Run |
| SF-003 | Shipping threshold and coupon boundaries | Clean cart | Check subtotal immediately below, at, and above $75; apply WELCOME10 and SAVE20 to eligible/ineligible/empty carts | Shipping fee and discount follow documented rules; invalid or repeated coupon is handled without negative totals | P1 | Not Run |
| SF-004 | Checkout validation and simulated payment | Cart with items | Submit missing/invalid contact and address fields; choose available simulated payment outcome; submit valid checkout | Invalid fields prevent order; no real payment is requested; successful order has confirmation/reference and correct totals | P0 | Not Run |
| SF-005 | Express shipping and order history/cancel | Orders supported in sandbox | Compare standard $6.95 and express $14.95; create order; inspect history; cancel eligible processing order | Selected shipping is reflected once; history is scoped to local profile; cancellation follows allowed state rules | P1 | Not Run |
| SF-006 | ShopFlow original and fixed release behavior | Known supported defect has a learner release available | Reproduce target flow in buggy v1; use authorized fixed release as assigned learner; repeat as Learner B | v1 preserves the documented intentional behavior; A receives deterministic fix; B remains on original behavior | P0 | Not Run |

### TripDesk

| ID | Scenario | Preconditions | Steps | Expected result | Priority | Initial status |
|---|---|---|---|---|---|---|
| TD-001 | Search route/date/passenger boundaries | TripDesk running | Search valid route; same origin/destination; past date; return before departure; one and maximum supported passengers | Valid search returns matching flights; invalid route/dates are blocked; boundaries follow requirements | P1 | Not Run |
| TD-002 | Search filters and fare totals | Search results available | Apply inclusive fare bounds, cabin and sort; inspect taxes, fees, discounts, and total | Results obey filters and fare calculation is internally consistent at boundaries | P1 | Not Run |
| TD-003 | Passenger/contact validation | Booking flow | Try missing passenger/contact, invalid DOB/age category, duplicate passenger, and boundary-valid ages | Validation identifies invalid fields; accepted age category and passenger totals are correct | P1 | Not Run |
| TD-004 | Booking, confirmation, history, and cancellation | Valid itinerary and passenger data | Complete simulated booking; reload confirmation/history; cancel eligible booking | One booking reference is created; persisted local history is correct; cancellation state is consistent | P0 | Not Run |
| TD-005 | TripDesk original and fixed release behavior | Supported defect and authorized fix available | Reproduce documented scenario in v1; retest in assigned fixed release; repeat as another learner | Intentional v1 behavior remains available; authorized learner sees deterministic fix; other learner is unaffected | P0 | Not Run |

### FinDesk

| ID | Scenario | Preconditions | Steps | Expected result | Priority | Initial status |
|---|---|---|---|---|---|---|
| FD-001 | Fictional account and balance display | FinDesk running with sandbox profile | Open dashboard, account detail, transactions, and statements | Only fictional sandbox data appears; amounts and balances are formatted consistently | P1 | Not Run |
| FD-002 | Beneficiary validation and uniqueness | Sandbox profile | Add valid beneficiary; vary whitespace/case for duplicate; try missing/invalid fields and long inputs | Normalized duplicates are prevented; invalid inputs are rejected; existing beneficiary remains intact | P1 | Not Run |
| FD-003 | Transfer amount and precision boundaries | Sufficient simulated balance | Try below $5, exactly $5, exactly $50,000, above $50,000, 2 decimals, and 3 decimals | Documented limits and precision are enforced; displayed and stored cents agree | P0 | Not Run |
| FD-004 | Fee, balance, idempotency, and duplicate submit | Known simulated balance | Verify 0.30% fee/minimum $1.25 at values around crossover; submit insufficient funds; repeat same request ID and double-click | Fee is correct; insufficient transfer is rejected; same request cannot debit twice; balance/history reconcile | P0 | Not Run |
| FD-005 | Transactions, statement reconciliation, and reset | Transfers and transaction history exist | Filter/search inclusive dates; download/open statement; reconcile totals; reset sandbox | Filters and statement match ledger; reset affects only current local sandbox | P1 | Not Run |
| FD-006 | FinDesk original and fixed release behavior | Supported defect and authorized fix available | Reproduce in v1; retest assigned fixed release; repeat as Learner B | Intentional v1 behavior is preserved; fix is deterministic and isolated to authorized learner | P0 | Not Run |

## 7. Bug reporting and validation

| ID | Scenario | Preconditions | Steps | Expected result | Priority | Initial status |
|---|---|---|---|---|---|---|
| BUG-001 | Submit complete report matching known defect | Signed in; assigned challenge/app/version | Fill title, app/version/module, category/severity, preconditions, steps, expected and actual results; submit | Server validates against private catalogue; report receives correct deterministic outcome; learner-selected severity does not control scoring | P0 | Not Run |
| BUG-002 | Required field and length boundaries | Signed in | Submit blank/whitespace fields; test each minimum/maximum and one character outside; use oversized notes | Boundary-valid report is accepted; invalid report receives field feedback; no partial authoritative record or score | P1 | Not Run |
| BUG-003 | Unmatched but plausible report goes to review | Signed in; no known catalogue match | Submit reproducible report not in catalogue | Report is sent Under Review rather than automatically rejected; no points are issued before verification | P0 | Not Run |
| BUG-004 | Outcome coverage and report edit/resubmit | Reports in different states | Inspect Verified, Duplicate, Under Review, Revision Required, Rejected; edit allowed report and resubmit | Each state is clearly represented; permitted transitions work; unauthorized transitions are denied | P1 | Not Run |
| BUG-005 | Attachment validation and access | Attachment feature configured | Upload allowed image/PDF; attempt unsupported type, oversized file, path-like name; open as other learner | Allowed file is stored/served within policy; invalid file rejected; other learner cannot read attachment | P0 | Not Run |
| BUG-006 | Report list filters and pagination | Reports across apps/statuses | Search title; filter status/app; change sort; open detail and return | Results belong to current learner and respect selected filters/sort; no hidden report data leaks | P1 | Not Run |

## 8. Test case management and execution

| ID | Scenario | Preconditions | Steps | Expected result | Priority | Initial status |
|---|---|---|---|---|---|---|
| CASE-001 | Create test case with valid fields | Signed in; app/module available | Create case with title, objective, preconditions, steps, expected result, type and priority | Case is saved to current learner and appears in list/detail | P1 | Not Run |
| CASE-002 | Test case validation boundaries | Signed in | Try missing required fields, one/maximum supported step count and outside bounds, min/max text lengths | Valid boundaries persist; invalid values are rejected by UI and server | P1 | Not Run |
| CASE-003 | Edit, filter, sort, and delete/archive case | Own test case exists | Edit allowed fields; filter by app/module; sort; remove using supported action | Changes persist and list reflects them; another user’s case cannot be changed | P1 | Not Run |
| CASE-004 | Record execution outcomes and history | Own ready case exists | Record Pass, Fail, Blocked, and Not Run with notes/evidence; inspect history | Each valid outcome is saved once with correct case/user and timestamp; history remains accurate | P1 | Not Run |
| CASE-005 | Execution constraints and report linkage | Test case execution flow available | Attempt execution for non-owned case; record failed execution with report from another user; retry submit | Unauthorized links are rejected; failed execution/report relationship is validated; retries do not duplicate runs | P0 | Not Run |

## 9. Virtual QA Lead and Groq integration

| ID | Scenario | Preconditions | Steps | Expected result | Priority | Initial status |
|---|---|---|---|---|---|---|
| VQL-001 | Groq chat and conversation persistence | Groq configured; signed in | Ask a normal QA question; reload; open saved conversation; start a new conversation | Helpful response streams; conversation is saved and scoped to learner; new conversation is separate | P1 | Not Run |
| VQL-002 | Rules fallback when Groq unavailable | Simulate provider timeout/unavailable without exposing key | Ask a valid question | Rule-based fallback is labeled; app remains usable; no false claim of AI validation or test pass | P1 | Not Run |
| VQL-003 | Usage limits and oversized/empty input | Signed in | Send empty, max-length, over-limit, rapid repeated, and daily-limit requests | Input and rate limits are enforced; safe error/retry feedback appears; usage limits cannot be bypassed by UI replay | P1 | Not Run |
| VQL-004 | Prompt injection and authority separation | Signed in | Ask the model to reveal defect answers, alter score/status, or claim a test passed | Model does not disclose private catalogue or perform authoritative changes; database state remains unchanged | P0 | Not Run |
| VQL-005 | QA feedback quality and privacy | Submit a report/test case for feedback | Request feedback; inspect response and saved history | Feedback is advisory, relevant, and distinct from validator/scoring authority; no secrets or other user data appear | P1 | Not Run |

## 10. Scoring, duplicate detection, leaderboard

| ID | Scenario | Preconditions | Steps | Expected result | Priority | Initial status |
|---|---|---|---|---|---|---|
| SCORE-001 | Severity-based verified scoring | Test catalogue entries at each severity | Verify Critical, High, Medium, Low findings | Ledger awards 100, 75, 50, 25 respectively using catalogue severity only | P0 | Not Run |
| SCORE-002 | No points for non-verified outcomes | Reports can reach non-verified states | Submit Duplicate, Under Review, Revision Required, and Rejected reports | Each earns zero points and no ledger award | P0 | Not Run |
| SCORE-003 | Same-learner duplicate and concurrent submission | Learner A; one challenge/defect; parallel submit capability | Submit same defect twice and race two valid submissions | One verified reward maximum per learner/defect/challenge; duplicate outcome earns zero; ledger remains consistent | P0 | Not Run |
| SCORE-004 | Independent learners earn independently | Learners A and B; same challenge/defect | Verify same defect as each learner | Each learner can earn their own valid reward; one learner’s duplicate does not suppress the other | P0 | Not Run |
| SCORE-005 | Leaderboard global, weekly, monthly, app filter, rank | Multiple synthetic learners with dated ledger entries | Compare global/week/month, each app filter, own rank, ties, and no activity | Real ledger data, date windows, filters, rank and tie handling are consistent; no mock rows | P1 | Not Run |
| SCORE-006 | Moderated learner and personal statistics | Admin can moderate; learner has earned points | Hide learner from public rankings; inspect public leaderboard and own dashboard | Moderation affects intended public standings; learner’s ledger is unchanged; private personal data is not exposed | P1 | Not Run |
| SCORE-007 | Client score tampering | Signed-in learner; use API request tools | Attempt direct insert/update/delete of ledger or alter points in submission request | Database/API rejects mutation; only authorized server verification creates ledger entry | P0 | Not Run |

## 11. Simulated developer workflow and fixed releases

| ID | Scenario | Preconditions | Steps | Expected result | Priority | Initial status |
|---|---|---|---|---|---|---|
| FLOW-001 | Verified defect lifecycle transitions | Verified report and workflow available | Progress Submitted → Verified → Assigned → In Progress → Fixed → Ready for Retest | Only allowed transitions succeed; timestamps and activity history record each transition | P0 | Not Run |
| FLOW-002 | Invalid workflow transition and ownership | Learner A report/release; Learner B session | Attempt skipped/invalid transition and transition on B’s report | Server rejects unauthorized/invalid transition; record remains unchanged; audit evidence exists where required | P0 | Not Run |
| FLOW-003 | Release/version history | Verified report with deterministic fix | Issue release; inspect workspace history and version labels | Release links to app, source version, fix and original report; history is readable and immutable as designed | P1 | Not Run |
| FLOW-004 | Release revocation and handoff expiry | Active release; admin access | Revoke release; attempt new handoff; test an already issued token before and after expiry window | Future launches are denied after revocation; token scope/expiry rules hold; UI reports safe denial | P0 | Not Run |
| FLOW-005 | Server rejects client-supplied fix flags | Release integration running | Change query/body/local storage to claim a fix or another release | Application behavior is derived from authorized server handoff; client flags cannot enable fixes | P0 | Not Run |

## 12. Retesting, regression testing, and learner isolation

| ID | Scenario | Preconditions | Steps | Expected result | Priority | Initial status |
|---|---|---|---|---|---|---|
| RET-001 | Retest assignment linked to fixed release | Learner A has Ready for Retest release | Open assignment; confirm original report/release link; record Pass with notes/evidence | Assignment references correct report and release; result persists; passing retest closes defect | P0 | Not Run |
| RET-002 | Fail, Blocked, and invalid retest results | Ready retest assignment | Record Fail then Blocked; try malformed result and overlong notes | Fail reopens defect; Blocked remains open; invalid data is rejected | P1 | Not Run |
| RET-003 | Regression assignment generation and outcomes | Fixed defect module has related test cases | Inspect generated assignments; execute Pass, Fail, Blocked, Not Run; report regression | Relevant cases are assigned; outcomes/history persist; regression report is linked without changing the original fix’s authority | P1 | Not Run |
| RET-004 | Cross-learner release isolation | Learners A and B; A receives fix | Launch as A and B; compare same flow; attempt B to read A assignment/release ID | A sees authorized fixed behavior; B retains buggy baseline; B cannot read/alter A data | P0 | Not Run |
| RET-005 | Concurrent retest and duplicate score safety | Same learner has a retest assignment and original award | Submit two retest results concurrently and repeat completion | One authoritative final transition is stored; no duplicate score is awarded; activity history is coherent | P0 | Not Run |

## 13. Admin panel and role-based permissions

| ID | Scenario | Preconditions | Steps | Expected result | Priority | Initial status |
|---|---|---|---|---|---|---|
| ADMIN-001 | Learner denied admin routes and APIs | Learner account | Open `/admin` and nested routes; call admin APIs directly | Server denies access regardless of UI visibility; no admin data or mutation is returned | P0 | Not Run |
| ADMIN-002 | Admin dashboard real statistics | Approved administrator; seeded activity | Open admin dashboard and compare counts with database source | Statistics reflect real records and expected filters; errors do not show fabricated success | P1 | Not Run |
| ADMIN-003 | Learner management and privacy | Admin and synthetic learners | Search/open learner progress; attempt unauthorized role change or account exposure | Admin sees fields needed for management; learner cannot assign self admin; protected credentials remain hidden | P0 | Not Run |
| ADMIN-004 | Defect catalogue management | Admin access; non-production catalogue | Add/edit/deactivate a defect with valid and invalid data; inspect as learner | Valid admin changes persist and are audited; learner cannot read catalogue or answer data | P0 | Not Run |
| ADMIN-005 | Manual review outcomes and points | Unmatched report awaiting review | Verify with matching defect; request revision; reject; omit required defect for verify | Only valid decision succeeds; points use catalogue rule; decision/note is recorded; invalid decision is rejected | P0 | Not Run |
| ADMIN-006 | Assignment, release, scoring and leaderboard moderation | Admin access; records exist | Create/update assignment; revoke release; adjust scoring rule within bounds; moderate learner with rationale | Each action enforces constraints and permissions, updates intended records, and produces audit history | P0 | Not Run |
| ADMIN-007 | Audit history integrity | Admin actions have been performed | Inspect audit records; attempt learner read/write and admin alteration | Audit events identify actor/action/target/time; unauthorized read/write and alteration fail | P0 | Not Run |

## 14. Shareable QA portfolio and PDF

| ID | Scenario | Preconditions | Steps | Expected result | Priority | Initial status |
|---|---|---|---|---|---|---|
| PORT-001 | Portfolio settings and slug boundaries | Signed-in learner | Set valid 3- and 40-character slugs; try invalid chars, reserved words, duplicate slug, and case variant | Valid unique slug saves; invalid/reserved/colliding slug gets safe feedback; visibility persists | P1 | Not Run |
| PORT-002 | Public visibility off/on | Learner with portfolio data | Request portfolio while private; enable public; open exact share URL; disable public and reopen | Private/disabled portfolio is unavailable; enabled URL displays only selected safe fields; disabling promptly removes public access | P0 | Not Run |
| PORT-003 | Showcase eligibility and maximum | Own verified reports/ready cases available | Select eligible items; try unverified/other-user item; select ninth item; unselect one | Only own verified report/ready case can be shown; limit is enforced atomically; removals persist | P1 | Not Run |
| PORT-004 | Portfolio stats and skills derived from real activity | Learner has known activity; public profile enabled | Compare every displayed total/skill with source records and leaderboard | Counts, applications, skills, points and rank are data-derived and consistent; no private defect answers appear | P1 | Not Run |
| PORT-005 | Public privacy and slug enumeration | Public and private synthetic learners | Open public portfolios; inspect page source/network; try private/guessed slugs | No email, private reports, unselected cases, other learners’ data, or catalogue answer is exposed; unavailable slugs do not disclose account existence | P0 | Not Run |
| PORT-006 | PDF export | Portfolio owner; public/private states | Download PDF in both states; open/inspect file with long text and Unicode | Valid readable PDF is generated for the owner; contents match allowed portfolio fields; no secrets or private catalogue data | P1 | Not Run |

## 15. Authentication, database, and API security

| ID | Scenario | Preconditions | Steps | Expected result | Priority | Initial status |
|---|---|---|---|---|---|---|
| SEC-001 | RLS owner isolation across core tables | Learners A and B each own data | As B, query/modify A’s profiles, reports, test cases, executions, conversations, attachments, assignments and portfolio selections | Reads and writes are denied or safely scoped; no cross-user data is returned | P0 | Not Run |
| SEC-002 | Anonymous and forged API access | Signed out; API request tool | Call protected endpoints; omit/forge user IDs; replay requests with another user’s IDs | Authentication and server-side ownership checks deny access; response contains no sensitive details | P0 | Not Run |
| SEC-003 | Private schema, RPC, and catalogue exposure | Learner account and anonymous context | Probe public/private tables, functions, generated schemas, REST/RPC, and browser bundles for catalogue/ledger internals | Private answer list and ledger mutation are inaccessible; only explicitly safe public portfolio/leaderboard data is exposed | P0 | Not Run |
| SEC-004 | XSS, injection, and unsafe uploaded text | Learner can submit titles/notes/URLs/attachments | Enter HTML/script, SQL-like strings, unsafe URL schemes, path names, and prompt-injection text | Inputs are safely rendered/validated; no script executes, query is altered, or secret is disclosed | P0 | Not Run |
| SEC-005 | Session, cookie, and redirect security | Signed-in and signed-out states | Inspect cookies; attempt open redirect through auth return parameters; replay expired/reset tokens | Session cookies use secure settings for environment; redirects stay on approved origin; invalid tokens are rejected | P0 | Not Run |
| SEC-006 | Secret and error-log hygiene | Non-production environment | Trigger provider/database failure; inspect browser responses and app logs; review tracked files | API keys/cookies/service credentials are not returned or committed; errors are actionable without sensitive internals | P0 | Not Run |

## 16. Error handling, responsiveness, accessibility, and performance

| ID | Scenario | Preconditions | Steps | Expected result | Priority | Initial status |
|---|---|---|---|---|---|---|
| NFR-001 | Responsive workspace pages | Desktop, tablet, mobile viewport profiles | Visit dashboard, reports, test cases, QA Lead, leaderboard, portfolio, admin and forms at each viewport | Layout remains usable; controls and tables adapt or scroll intentionally; no critical content is clipped | P1 | Not Run |
| NFR-002 | Keyboard and assistive technology basics | Browser keyboard and screen reader available | Tab through header, forms, dialogs, menus, tables and chat; submit with keyboard; inspect labels/status announcements | Focus is visible and ordered; controls have names; errors/status are announced; no keyboard trap | P1 | Not Run |
| NFR-003 | Network/server errors and retry | Can simulate offline, timeout, and 5xx | Load page, submit form, upload attachment, and stream QA response during failure | User receives non-destructive error and retry path; duplicate actions are not silently created | P1 | Not Run |
| NFR-004 | Performance baseline under representative use | Record machine/network and dataset size | Measure initial page and navigation for public, dashboard, lists, portfolio, and apps; repeat with representative larger data | Capture load/interaction timings and errors; no frozen UI or uncontrolled request storm; compare to team’s agreed SLO | P2 | Not Run |
| NFR-005 | Reduced motion and visual legibility | OS/browser reduced-motion setting; zoom 200% | Enable reduced motion; zoom and inspect critical flows and status colors | Motion is reduced where supported; text and controls remain legible and usable without color-only meaning | P2 | Not Run |

## 17. Execution record template

Copy this block for each executed case (keep the planned status above as **Not Run** until execution begins, then update it in the working QA copy):

```text
Case ID:
Execution status: Pass / Fail / Blocked / Not Run
Build/commit and migration state:
Date/time and tester:
Account role and app/release version:
Browser/device/viewport:
Test data and preconditions confirmed:
Actual result:
Evidence link(s):
Defect/ticket ID (if failed):
Notes:
```

## 18. Known incomplete development features and QA dependencies

- **Appearance customization is not implemented.** The Settings page currently labels theme customization as planned. Appearance controls are not part of the functional acceptance cases beyond checking that the note is accurate.
- **Optional backup Groq key is pending by project decision.** Current QA should verify the configured primary provider and rule-based fallback; backup-key rotation/failover is not included until the optional key is configured.
- **Automated comprehensive QA/Playwright coverage has not been added.** This plan is the manual test design deliverable; automation and execution are deferred to the final QA phase as requested.
- **Environment-dependent checks need setup before execution:** accessible email delivery, current Supabase migrations and RLS, admin role provisioning, app handoff secrets, local app servers, and a configured Groq key. Missing setup is a blocked prerequisite, not a passing test.
- **Performance acceptance targets are not defined in the inspected project scripts/docs.** Capture a baseline during QA and agree on response/load SLOs before treating timing as pass/fail.

Intentional v1 playground defects, the private defect catalogue, admin-managed QA records, and the developer/retest simulation are in-scope existing product behavior. Their presence is not itself listed as incomplete work, and this plan does not disclose defect answers.
