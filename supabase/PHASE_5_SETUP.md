# Phase 5: Simulated developer and retesting setup

Apply `migrations/20261231000700_simulated_developer_retesting.sql` to the BugForge Supabase project after the existing Phase 4 migrations. In SQL Editor, paste the full contents of that migration and run it once. It creates owner-scoped workflow and release state in the private schema, adds authenticated RPCs, installs the verified-report workflow trigger, and preserves the existing score ledger.

The migration backfills workflow entries for already verified reports. Each new verified report is then assigned to the simulated developer automatically. The learner transitions it through developer work, fixed, and ready for retest. A fixed state creates the learner/challenge release record and module regression assignments. The retest result closes, reopens, or leaves the item ready when blocked.

Workflow tables have RLS enabled and no direct grants to `anon` or `authenticated`. Authenticated users access their own results through RPCs that check `auth.uid()`. Score ledger writes are not changed by this migration.

## Current application release boundary

The workflow stores per-learner release metadata and a fixed version, but the ShopFlow, TripDesk, and FinDesk submodules do not yet dispatch to a learner-specific v2 runtime. Their v1 source remains unchanged. The app-specific deterministic fix adapters and release-access token handoff must be added before the workflow can launch a genuinely fixed build. Do not describe a recorded release as a completed code deployment until that work is finished.

Retest evidence is currently recorded as an optional URL or filename reference and notes; private file upload for retest evidence is not wired. Regression runs are also written to the existing `test_executions` history.
