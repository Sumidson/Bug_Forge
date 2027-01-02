# BugForge design system proposal

**Status:** The near-black and soft mint direction is applied through shared platform styles across public, auth, workspace, admin, and portfolio routes. TypeScript and production build pass; browser visual review is pending.
**Scope:** BugForge platform (`apps/platform`). ShopFlow, TripDesk, and FinDesk remain independent practice products with their own visual systems so the exercises stay believable and their intentional defects remain intact.

## Design direction

BugForge should feel like a focused QA workbench: quiet, precise, fast to scan, and friendly enough for a learner who is new to testing. Borrow useful interaction qualities from Linear, Vercel, Jira, and Raycast—clear hierarchy, compact navigation, useful keyboard behavior, legible data tables, and direct actions—without copying their screens, wording, or brand assets.

The BugForge platform uses a near-black and soft mint identity with Inter typography and compact containers. Public pages, auth, workspace, admin, and portfolio use shared colors and control treatments; workspace pages prioritize the task, status, evidence, and next action. Remove decoration when it competes with those four things.

## Audit findings

- `apps/platform/src/app/globals.css` is a large, single global stylesheet (about 95 KB) with many compressed one-line rule groups. Public marketing, auth, workspace, admin, forms, tables, and feature states share the file.
- The initial color tokens are useful, but component rules also contain many hard-coded blue-gray, mint-alpha, and one-off neutral values. `--lavender` duplicates the mint token and suggests a color that the interface does not use.
- Surface and control radii range from small square corners to 99 px pills; panel/card corners commonly use 12–16 px. Shadows, hover lifts, glows, radial gradients, orbit rings, and a perspective-tilted landing-page preview are used together.
- The landing page has a polished visual concept, but its glow/orbit treatment and faux application chrome add more decoration than the product needs. Rework it around one clear product claim, a credible QA-workspace preview, and direct entry points.
- Workspace UI is more task-oriented, but small labels and metadata frequently fall into 8–11 px sizes. Filters, table rows, cards, status pills, and form controls do not share one consistent density or type scale.
- There is a reusable workspace shell, but only a small `components/ui` layer; many forms, panels, badges, and states are styled independently through global class names. This makes visual consistency difficult to maintain.
- Public navigation and workspace navigation have distinct structures and responsive rules. Their behavior can stay distinct, while active, focus, spacing, and mobile-navigation conventions become consistent.
- Loading and error feedback exists in feature-specific forms and routes. A shared skeleton and page-level loading pattern was not found, so loading states can shift layout or differ in tone. Empty/error treatments also vary by feature.
- Motion uses Framer Motion for reveals and menus, and CSS transitions for controls. Reduced-motion support is present in places; make it a system-wide rule and remove motion that does not clarify state.
- The three practice apps intentionally have their own products and styles: ShopFlow is editorial commerce, TripDesk uses a travel palette, and FinDesk uses a banking workspace. Do not flatten these into the BugForge shell or remove UI defects that learners are meant to find.

## Brand identity and color

### Core palette

| Token | Value | Use |
|---|---|---|
| `canvas` | `#050807` | Main page background |
| `surface` | `#0A100D` | Cards, grouped metric boxes, tables, and primary panels |
| `border` | `#FFFFFF17` | One-pixel container borders and thin dividers |
| `surface-hover` | `#171C19` | Hover and selected neutral surface |
| `text-primary` | `#EEF5F1` | Headings and primary content |
| `text-secondary` | `#9AABA2` | Supporting content and metadata |
| `accent` | `#A3E5B5` | Primary actions and selected product emphasis |

Keep surfaces neutral and use mint for primary actions, selected emphasis, and meaningful progress. Use borders and horizontal dividers to organize content; reserve severity and failure colors for those semantic states.

### Public landing reference adaptation

All BugForge platform pages now follow the user-provided `bugforge (1).html` color direction: near-black canvas (`#050807`), dark green-tinted surfaces (`#0A100D`), soft mint accent (`#A3E5B5`), pale text (`#EEF5F1`), and muted text (`#9AABA2`). Inter remains the platform font; do not adopt the reference's Geist font.

Use the split headline treatment, compact product cards, lifecycle line, and single primary CTA as landing-page composition cues. Do not import the reference's scripts, sample checkout exercise, or defect-answer copy; preserve the existing application routes and keep private defect data server-side.

### Public landing composition and motion

The user-provided `bugforge (1).html` is the platform visual reference. Apply its near-black canvas, soft mint accents, compact surfaces, restrained network/radar animation, and consistent buttons across BugForge routes while preserving each page's real content and controls. Keep Inter. Build original React/CSS behavior rather than importing the HTML or executing its script. Do not copy sample leaderboard identities or publish defect-answer examples; use the real leaderboard route and generic QA preview content. Under reduced-motion preferences, stop continuous motion and leave all content visible.

The earlier GetLayers Relay reference remains a motion cue for the QA preview's subtle perspective and moving workflow signal. Do not reuse its assets, prompt text, scripts, or brand elements.
### Semantic status colors

Status color communicates category, not the full state. Always pair it with readable text and, where it helps, a small icon. Never rely on color alone.

| Meaning | Proposed color | Examples |
|---|---|---|
| Critical severity | `#EF4444` | Critical defect badge |
| High severity | `#F97316` | High defect badge |
| Medium severity | `#EAB308` | Medium defect badge |
| Low severity | `#3B82F6` | Low defect badge |
| Success / verified / passed | `#10B981` | Verified report, passed retest |
| Information / under review / assigned | `#7DB7F2` | Under review, assigned work |
| Warning / blocked / needs attention | `#F2B84B` | Blocked retest, pending action |
| Error / rejected / failed | `#F87171` | Rejected report, failed retest |
| Neutral / draft / not run | `#A7AEAB` | Draft, not run |

Validate foreground/background combinations for WCAG AA before implementation, especially status text, muted metadata, and controls in hover or disabled states.

## Typography hierarchy

Use **Inter** as the primary typeface throughout the BugForge platform, following the clean, compact typographic feel of Linear. Load it with Next.js `next/font` (`next/font/google`) from `apps/platform/src/app/layout.tsx`; Next.js optimizes and self-hosts the font at build time. The layout exposes its generated family through `--font-inter`, and the shared `--font` token in `globals.css` points to that variable. Use this shared family for the public website, authentication, dashboard, sidebar, tables, forms, admin views, portfolio, and Virtual QA Lead. Do not load a separate font per route or add decorative display fonts.

Use the Inter variable font with the weights the interface needs: 400, 500, and 600. Use 500 for navigation labels, tabs, and control labels; 600 for concise titles and emphasis; keep paragraphs, table values, and most form content at 400. Keep the type scale compact and consistent. Use a system monospace stack only for IDs, code, and version values.

| Role | Size / line height | Weight | Guidance |
|---|---|---|---|
| Page title | 24-28 px / 1.25 | 600 | One per page; keep workspace titles modest |
| Section title | 18-20 px / 1.35 | 600 | Name the content that follows |
| Card / dialog title | 15-16 px / 1.4 | 500-600 | Keep titles brief and scannable |
| Navigation / tab | 13-14 px / 1.4 | 500 | Medium weight; clear active state without heavy bolding |
| Body | 14-15 px / 1.55 | 400 | Default descriptive copy and form labels |
| Supporting | 12-13 px / 1.5 | 400-500 | Secondary detail; still comfortably readable |
| Compact metadata | 11-12 px / 1.4 | 400 | Dates and IDs, never primary instructions |
| Eyebrow / table label | 11-12 px / 1.35 | 500 | Use sparingly; avoid all-caps as the only hierarchy cue |

Avoid oversized hero and page headings, repeated bold text, decorative fonts, and 7-10 px text for controls, table values, or instructions. Establish hierarchy with size, spacing, and color before increasing weight. Use tabular numerals for ranks, points, currency, and counts where alignment helps.

Implementation note: the platform body, controls, auth fields, and workspace content consume the same Inter token. Navigation is 14 px at weight 500; auth and workspace form labels use 13 px at weight 500; readable table and body content uses the compact 13-14 px range. Small metadata may use 12 px, but not for instructions or primary values. The independent practice applications do not inherit this platform typography system.

## Spacing and layout

Use a 4 px base with a short, named scale: `space-1 4`, `space-2 8`, `space-3 12`, `space-4 16`, `space-6 24`, `space-8 32`, `space-10 40`, `space-12 48`, `space-16 64`.

- Keep common control gaps at 8-12 px and grouped content gaps at 16-24 px.
- Use 24-32 px between major page sections while keeping workspace layouts compact.
- Public content uses a centered max-width around 1200 px. Workspace content should remain readable around 1280 px and use fluid side gutters.
- Prefer compact rectangular containers with 6-8 px corner radii and 1 px borders. Avoid nested card stacks and large rounded surfaces.
- Group related metrics in a shared metric region with consistent cells and thin dividers instead of styling every metric as a standalone card.
- Use structured tables with clear column alignment, restrained row hover backgrounds, and thin horizontal dividers. Avoid heavy grid lines and excessive boxed cells.
- Use no gradients, glass surfaces, glow, or heavy shadows. Keep elevation flat; overlays may use a subtle border and neutral surface.

## Buttons and forms

### Buttons

- Primary: high-contrast monochrome treatment (light text on a neutral raised surface or light fill with dark text); one primary action per decision area.
- Secondary: `#0A0A0A` surface with a `#262626` border; hover uses `#171717`.
- Tertiary: text-only action for lower-priority navigation.
- Destructive: red text/border and a clear confirmation when the action cannot be undone.
- Standard heights: 36 px compact, 40 px default, 44 px touch-oriented. Keep labels stable while loading and prevent layout shift.
- Disabled controls must remain legible and explain why when the reason is not obvious.
- Use icons only when they improve recognition. Icon-only buttons need an accessible name and a visible focus state.

### Forms

- Put a visible label above each field. Do not rely on placeholder text for labels.
- Inputs/selects use a 40 px minimum height, 12–14 px text, clear border, and a strong focus ring.
- Keep error text next to its field and provide a form-level summary for multi-field failures when helpful.
- Preserve user input after recoverable errors. Show pending/success/error states in place and announce async results with appropriate live regions.
- Password visibility controls must be keyboard accessible and describe their current action.

## Cards, tables, and data density

Cards group a meaningful unit of work; avoid wrapping every paragraph or metric in a separate bordered box. Use a heading, optional concise description, and an action aligned consistently. A flat section with separators is preferred when cards add no useful grouping.

Tables should use clear column labels, readable 13–14 px values, aligned numeric columns, row hover only as a discoverability cue, and a responsive alternate layout on narrow screens. Keep sorting and filtering visibly attached to the table they affect. Preserve stable row heights and expose status as text.

## Sidebar and navigation

### Desktop workspace sidebar

- Use a fixed sidebar approximately 240 px wide, separated from the main content by a thin `#262626` vertical divider.
- Place BugForge branding at the top as a working link to the public homepage; it must not sign the learner out.
- Place a prominent but compact `New Bug Report` button near the top. Keep it rectangular and route it to the existing report flow.
- Organize existing destinations into muted, compact section headings such as **Workspace** and **Progress**. Preserve each current route and label intent; show Admin only when the existing role-based permission allows it.
- Navigation rows use monochromatic icons, 14 px Inter labels at weight 500, compact vertical spacing, and consistent icon alignment. Icons support scanning and never replace text in expanded mode.
- Indicate the active route with a subtle `#171717` background and clear text contrast. Do not use glowing icons, gradient accents, or oversized rounded buttons.
- Keep profile and settings controls anchored at the bottom, with suitable separation from the route groups.
- Support a collapsed icon-only mode. Provide an accessible toggle with an explicit name and tooltip/label for icon-only destinations; preserve keyboard operation and current-page indication.
- Add a compact **Your applications** group for ShopFlow, TripDesk, and FinDesk, with each item opening its existing playground route and showing its application type as secondary text.

### Mobile navigation

Use a drawer with an explicit open/close control, Escape-key support, focus management, and a scrim that does not obscure the active page title after the drawer closes. Retain the same route grouping, New Bug Report action, permission-aware Admin item, and bottom profile/settings access. Ensure the drawer is usable by touch and keyboard.

Do not add search, command, or other controls unless they perform a real supported action. Navigation changes must preserve all existing routes and functionality.
## Status indicators

Use a consistent small badge shape with a text label. Keep the same semantic mappings across reports, assignments, tests, retests, releases, and admin review. Keep surrounding containers monochromatic; apply semantic color only to the state indicator and its readable label. Show long workflow terms in plain language; avoid forcing users to decode internal enum names. Use icons only for high-value states and pair them with labels.

## Loading, empty, and error states

- Loading skeletons should match the final content geometry, use a subdued surface, avoid flashing, and respect reduced motion. Use a small spinner only for a local action where a full skeleton would be noisy.
- Empty states should say what is absent, why the user might care, and the next useful action. Keep illustration optional and small.
- Errors should state what failed in plain language, retain entered data, offer a safe retry when possible, and avoid exposing provider, SQL, or secret details.
- For protected content, show an intentional signed-out state or redirect. Never use a generic empty state to hide an authorization or server error.

## Responsive behavior

Use content-driven breakpoints near 640, 768, 960, and 1200 px. Do not force desktop tables, multi-column forms, or navigation into a phone viewport. Collapse columns before text becomes cramped; keep primary actions reachable and avoid horizontal page overflow. Use touch targets of at least 44 × 44 px for important mobile controls.

## Accessibility standards

- Target WCAG 2.2 AA for text contrast, non-text contrast, keyboard operation, focus visibility, reflow, and target size.
- Maintain semantic landmarks, logical heading order, associated field labels, accessible names, and keyboard-operable menus/dialogs.
- Keep focus visible on every interactive element; never remove outlines without an equivalent.
- Do not communicate status through color or icon alone. Support zoom/reflow and 200% text scaling.
- Respect `prefers-reduced-motion`; never animate essential information into view only once.
- Announce form results and streamed QA responses without repeatedly reading the entire conversation.

## Motion and transition guidance

Motion should clarify a state change. Keep workspace interactions quiet and brief, generally 120-180 ms, with a smooth cubic-bezier ease, no overshoot, and no glow. On the public landing page, allow the reference-inspired split-text treatment, a restrained 4 px app-card hover lift over 200 ms, and a 7-second lifecycle marker that travels along the workflow line and shifts from coral to mint. The dashboard QA preview may use a subtle perspective window that settles on hover and a looping progress signal through Browse, Cart, Checkout, and Verify. These effects must be hidden or reduced under `prefers-reduced-motion`; essential content remains visible without animation. Keep loading indicators calm and non-blocking.
## Implementation boundaries

This document defines visual rules only. Authentication, permissions, RLS, database behavior, scoring, release handoffs, and intentional practice-app defects remain outside visual redesign changes.
