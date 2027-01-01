# BF-15 Shareable QA Portfolio

## Supabase setup

Apply `supabase/migrations/20270101000200_shareable_qa_portfolio.sql` once to the BugForge project. It adds a private portfolio selection table, owner-only settings/showcase RPCs, a public portfolio read RPC with an explicit safe field list, and private summary aggregation over existing QA records. Row Level Security is enabled on the showcase table and direct client access is revoked.

No new environment variables or secrets are required. Existing Supabase URL and publishable key settings are used.

## Learner setup

Sign in and open **Portfolio** from the workspace navigation, or open `/portfolio`. The first migration value is a private portfolio with an automatically generated link slug. Select verified bug reports and ready test cases, set the address, then enable **Make portfolio public** and save. Copy the link shown after saving. Turn visibility off and save to make the public route return not found again.

The PDF button downloads a summary of the signed-in learner's own records. It does not require public visibility.

## Public data boundary

Public portfolios include the learner's display name, optional HTTPS profile links, activity-derived skill labels, aggregated statistics, and selected work metadata. They omit email, report reproduction text, test case scenario/steps, attachments, other learners' records, and private defect catalogue data. Bug reports must be verified, and test cases must be ready, before they can be selected. A learner can showcase at most eight items.

Statistics are built from the existing score ledger, test cases/executions, retest/regression runs, assignment records, leaderboard moderation, and profiles. The public read RPC returns no portfolio while visibility is disabled.
