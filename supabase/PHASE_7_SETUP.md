# BF-29 Admin Panel Setup

## Apply the migration

Open `supabase/migrations/20270101000100_admin_panel_management.sql`, copy the SQL contents into a new Supabase SQL Editor query, and run it once against the BugForge project. The migration adds the protected admin operations, audit and leaderboard moderation tables, and a release revocation marker. It does not insert an administrator or any credential.

## Provision the first administrator

Use the Supabase Dashboard **Authentication → Users** to locate your own BugForge account and copy its Auth user UUID. In the SQL Editor, run this statement after replacing the placeholder UUID:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where id = 'REPLACE_WITH_YOUR_AUTH_USER_UUID';
```

Confirm the statement updated exactly one row. This writes a trusted `app_metadata` role; the app does not read roles from user-editable `user_metadata`. Sign out of BugForge and sign back in so the session receives the updated role. The first admin must be provisioned through the trusted Supabase Dashboard/SQL Editor because an unprivileged user cannot grant themselves access. Later administrators can grant roles to other accounts from **Admin → Learners**. The panel blocks an administrator from changing their own role.

Do not put a service-role key in `apps/platform/.env.local` or a browser variable. Existing Supabase public URL and publishable key configuration is sufficient.

## Open the panel

After signing in again, use **Admin panel** in the workspace navigation or open `http://localhost:3000/admin`. Non-admin accounts are redirected to the dashboard. The database functions repeat the role check, and private catalogue, ledger and audit tables remain inaccessible through direct client table access.

## Behavior notes

- Review decisions use the existing report, catalogue, scoring and points ledger records. A report earns points only when the admin explicitly selects an active catalogue defect for the same app and version.
- Scoring changes apply to future verified reports and catalogue point display. Existing ledger entries are not rewritten.
- Leaderboard moderation hides/restores public visibility without modifying the points ledger.
- Revoking a release blocks new launch handoffs. Previously issued signed application sessions can remain valid until they expire (up to four hours).
- Admin audit records begin with this migration; it does not backfill older administrative actions.
