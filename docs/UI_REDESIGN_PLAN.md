# BugForge UI Redesign Plan

**Status:** Initial visual implementation is applied to the BugForge shell, public landing page, and independent ShopFlow storefront. TypeScript and production builds pass; browser visual review is pending.

## Goal

Make the BugForge platform feel like a focused, dependable QA workbench: clear hierarchy, compact navigation, readable evidence and tables, and consistent controls. The system keeps BugForge’s established dark and emerald identity while borrowing useful interaction principles from Linear, Vercel, Jira, and Raycast without copying their branded layouts.

## Audit summary

- The platform stylesheet combines public, authentication, learner workspace, and admin presentation rules in a large global file. This makes shared visual changes hard to reason about.
- The chosen core palette is recognizable, but secondary colors and translucent variants are repeated as raw values. A lavender alias also duplicates a mint role, so semantic token names do not always describe their actual use.
- Some surfaces rely on gradients, glow, orbit decoration, hover lifts, and large rounded containers. These effects compete with task information in a QA tool.
- Tiny labels and metadata reduce readability, especially when they carry instructions or state.
- Navigation and forms use feature-specific styling. Few shared UI primitives currently define consistent behavior.
- Status, empty, error, and loading treatments vary by feature; no shared skeleton pattern surfaced in the review.
- Animation is used in several places. Motion and reduced-motion behavior should follow one platform-wide rule.
- ShopFlow, TripDesk, and FinDesk have their own product identities and intentional test defects. They should remain separate from the BugForge platform redesign.

## Scope and guardrails

Included: `apps/platform` public pages, authentication UI, learner workspace, admin UI, portfolio, leaderboard, and shared platform controls.

Excluded: practice-app visual redesign, intentional defects, API behavior, authentication and authorization logic, database/RLS, scoring, release handoffs, and Groq integration. UI work must preserve these behaviors and existing routes.

## Delivery phases

### Phase 0 — Foundations

After approval, map existing platform styles to the design tokens and add only the shared primitives needed by the current screens: buttons, fields, status badges, panels, page headers, empty/error states, and loading skeletons. Keep changes incremental and retain current behavior.

### Phase 1 — Public website

Apply the platform system to the landing page and shared public navigation. Improve content hierarchy, link and button consistency, responsive spacing, and keyboard focus. Preserve existing copy and destinations unless a separate product change is approved.

### Phase 2 — Authentication

Align login, registration, confirmation, and recovery screens with the same type, field, button, error, and loading rules. Preserve Supabase flows, redirects, validation, and session handling.

### Phase 3 — Learner workspace

Update the workspace shell, sidebar, page headers, dashboard summaries, bug reports, test cases, and execution views. The approved sidebar reference is a fixed desktop rail around 240 px wide with BugForge branding, a compact New Bug Report action, muted Workspace and Progress groups, 14 px medium-weight Inter labels, monochromatic icons, a subtle gray active row, a thin divider, collapsible icon-only mode, and profile/settings anchored at the bottom. On mobile, use an accessible drawer. Preserve routes and role-based Admin visibility; add no placeholder controls. Prioritize information density, scan-friendly tables, clear status labels, and usable mobile navigation.
### Phase 4 — Specialist workspace views

Apply the same components to the QA Lead, leaderboard, portfolio, retesting, regression, release history, and admin views. Keep permissions and data visibility unchanged. Make destructive or high-impact actions visually distinct and clearly labeled.

### Phase 5 — Review and refinement

Check supported routes at desktop, tablet, and mobile widths. Review contrast, keyboard use, focus visibility, zoom/reflow, reduced motion, loading/error/empty states, and visual consistency. Run the existing regression suite without relaxing assertions. Record any unrelated failures separately.

## Component approach

Prefer small primitives that wrap existing behavior rather than a new UI framework. Candidate shared components are `Button`, `TextField`, `TextArea`, `Select`, `StatusBadge`, `Panel`, `PageHeader`, `DataTable`, `EmptyState`, `ErrorState`, and `LoadingSkeleton`. Extract or replace existing patterns one screen at a time; avoid broad rewrites of the global stylesheet.

## Review and acceptance criteria

- The platform uses the approved monochromatic palette: `#000000` page background, `#0A0A0A` surfaces, `#262626` borders, `#171717` hover/active surfaces, `#EDEDED` primary text, and `#A1A1A1` secondary text. Semantic colors appear only for meaningful states.
- A learner can identify the current page, primary action, status, and next step without relying on color alone.
- Controls and body text remain readable at supported viewport sizes and meet the design system’s WCAG AA contrast targets.
- Keyboard focus is visible, interactive controls have usable hit areas, and motion respects reduced-motion settings.
- Shared loading, empty, and error states communicate what happened and what the user can do next.
- Existing routes, auth, permissions, database operations, intentional practice-app bugs, and release isolation continue to behave as before.
- No decorative effect is added unless it helps orientation, feedback, or task completion.

## Final.dc.html landing reference

The user-provided HTML is treated as a visual reference for the public BugForge landing page. The implementation retains Inter and adapts the dark green-black canvas, split headline, mint CTA, app-card hover motion, and animated lifecycle marker. Embedded scripts and sample checkout/defect content are not used.
## Separate ShopFlow reference

The user-provided fashion storefront reference is recorded in `docs/SHOPFLOW_DESIGN_REFERENCE.md`. It applies to ShopFlow as an independent e-commerce product, not to the BugForge platform shell or the platform monochromatic palette. Keep its future visual pass separately scoped and preserve its intentional QA defects and existing routes.
## Approval gate

The user has authorized implementation of the recorded visual direction. The initial pass applies the monochromatic workspace system and Linear-inspired sidebar, adapts the public landing page from `Final.dc.html` while retaining Inter, and keeps ShopFlow separate under its own e-commerce reference. Remaining specialist visual refinement and browser review are pending. Preserve existing routes, roles, auth, backend behavior, and intentional practice-app defects.