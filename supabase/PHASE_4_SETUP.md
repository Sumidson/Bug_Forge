# BugForge Phase 4 setup

## Apply the database migration

1. Open the BugForge project in Supabase and go to **SQL Editor**.
2. Open `supabase/migrations/20261231000600_bug_validation_scoring.sql` from this repository.
3. Copy the SQL file contents into a new SQL Editor query and run it. Do not paste the file path or Markdown link.
4. Check that the query completes successfully.

The tracked migration creates private catalogue and scoring tables, report validation fields, the atomic submission function, and authenticated leaderboard/stat functions. It does not contain defect answers.

## Seed the private answer catalogue

After the migration succeeds, run the contents of the local file `.private/20261231000600_private_defect_seed.sql` in Supabase SQL Editor. This file is Git-ignored and must stay outside the repository history. It seeds the v1.0.0 ShopFlow, TripDesk, and FinDesk challenges. The query returns the number of seeded private defects. Do not copy this file into a public repository or app.

If the ignored SQL seed file is missing on another developer machine, restore it from access-controlled maintainer storage before enabling validation. Do not deploy with an empty catalogue; unmatched reports will remain under review.

## Optional reviewer access

Automated validation needs no reviewer configuration. The database review function accepts only the `under_review`, `revision_required`, and `rejected` outcomes and requires a trusted Supabase `app_metadata.role` claim set to `qa_reviewer` or `admin`. Set that claim only with trusted administrative tooling; never expose a service role key to the browser. There is no reviewer UI in this phase.

## Scoring and privacy

The scoring table defaults to Critical 100, High 75, Medium 50, and Low 25. Awarded points are copied from server-side rules into a private ledger in the same database transaction as validation. The private schema and ledger are not readable by anon or authenticated clients. Leaderboard functions expose only learner ID, display name, avatar URL, point total, verified count, and rank; email and defect IDs are not returned.

No additional environment variables are required. Groq configuration is unchanged. Existing Groq feedback remains report-writing advice and does not award points.
