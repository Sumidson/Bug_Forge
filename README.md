# BugForge

BugForge is a QA learning and testing simulation platform. Phase 1 contains the public website and the initial monorepo structure. Authentication and practice applications are planned for later phases.

## Requirements

- Node.js 20 or newer
- npm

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
npm run build      # Create a production build
npm run start      # Serve the production build
npm run lint       # Run ESLint
npm run typecheck  # Check TypeScript types
```

To run an app command directly, use `npm run <command> --workspace @bugforge/platform`.

## Monorepo layout

- `apps/platform` — public website, future QA workspace, and planned account flows
- `apps/shopflow` — placeholder for the future e-commerce practice application
- `apps/tripdesk` — placeholder for the future travel practice application
- `apps/findesk` — placeholder for the future finance practice application
- `packages/shared` — shared types and utilities as they become established

The login and registration forms validate input in the browser but do not create accounts or send/store passwords. Supabase integration is not configured yet.
