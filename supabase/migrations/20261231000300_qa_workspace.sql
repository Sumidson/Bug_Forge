-- Learner-owned QA records. Review outcomes and scores are intentionally excluded.
create table if not exists public.bug_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (length(trim(title)) between 5 and 160),
  app_code text not null check (app_code in ('shopflow', 'tripdesk', 'findesk')),
  app_version text not null default '1.0.0' check (length(trim(app_version)) between 1 and 32),
  module text not null check (length(trim(module)) between 1 and 100),
  category text not null check (category in ('ui', 'functional', 'api', 'validation', 'performance', 'accessibility', 'business_logic')),
  severity text not null check (severity in ('critical', 'high', 'medium', 'low', 'trivial')),
  priority text not null check (priority in ('urgent', 'high', 'medium', 'low')),
  preconditions text not null default '' check (length(preconditions) <= 5000),
  steps_to_reproduce text not null check (length(trim(steps_to_reproduce)) between 1 and 10000),
  expected_result text not null check (length(trim(expected_result)) between 1 and 5000),
  actual_result text not null check (length(trim(actual_result)) between 1 and 5000),
  browser_device text not null default '' check (length(browser_device) <= 300),
  environment text not null default 'local' check (environment in ('local', 'staging', 'production', 'other')),
  reproducibility text not null default 'always' check (reproducibility in ('always', 'often', 'intermittent', 'once')),
  additional_notes text not null default '' check (length(additional_notes) <= 5000),
  status text not null default 'draft' check (status in ('draft', 'submitted', 'under_review', 'accepted', 'rejected', 'ready_for_retest', 'closed', 'reopened')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create index if not exists bug_reports_owner_updated_idx on public.bug_reports (user_id, updated_at desc);
create index if not exists bug_reports_owner_status_idx on public.bug_reports (user_id, status, updated_at desc);
create index if not exists bug_reports_owner_app_idx on public.bug_reports (user_id, app_code, created_at desc);
alter table public.bug_reports enable row level security;
create or replace function public.touch_qa_record()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists bug_reports_touch_updated_at on public.bug_reports;
create trigger bug_reports_touch_updated_at before update on public.bug_reports for each row execute function public.touch_qa_record();
revoke all on table public.bug_reports from anon, authenticated;
grant select on public.bug_reports to authenticated;
grant insert (title, app_code, app_version, module, category, severity, priority, preconditions, steps_to_reproduce, expected_result, actual_result, browser_device, environment, reproducibility, additional_notes) on public.bug_reports to authenticated;
grant update (title, app_code, app_version, module, category, severity, priority, preconditions, steps_to_reproduce, expected_result, actual_result, browser_device, environment, reproducibility, additional_notes) on public.bug_reports to authenticated;
drop policy if exists bug_reports_select_own on public.bug_reports;
create policy bug_reports_select_own on public.bug_reports for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists bug_reports_insert_own_draft on public.bug_reports;
create policy bug_reports_insert_own_draft on public.bug_reports for insert to authenticated with check ((select auth.uid()) = user_id and status = 'draft');
drop policy if exists bug_reports_update_own_drafts on public.bug_reports;
create policy bug_reports_update_own_drafts on public.bug_reports for update to authenticated using ((select auth.uid()) = user_id and status = 'draft') with check ((select auth.uid()) = user_id and status = 'draft');

create table if not exists public.bug_status_history (
  id uuid primary key default gen_random_uuid(),
  bug_report_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_at timestamptz not null default now(),
  foreign key (bug_report_id, user_id) references public.bug_reports (id, user_id) on delete cascade
);
create index if not exists bug_status_history_report_idx on public.bug_status_history (bug_report_id, changed_at);
alter table public.bug_status_history enable row level security;
revoke all on table public.bug_status_history from anon, authenticated;
grant select on public.bug_status_history to authenticated;
drop policy if exists bug_status_history_select_own on public.bug_status_history;
create policy bug_status_history_select_own on public.bug_status_history for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public.record_bug_status_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.bug_status_history (bug_report_id, user_id, from_status, to_status)
    values (new.id, new.user_id, null, new.status);
  elsif old.status is distinct from new.status then
    insert into public.bug_status_history (bug_report_id, user_id, from_status, to_status)
    values (new.id, new.user_id, old.status, new.status);
  end if;
  return new;
end;
$$;
drop trigger if exists bug_reports_record_status on public.bug_reports;
create trigger bug_reports_record_status after insert or update of status on public.bug_reports for each row execute function public.record_bug_status_change();

create or replace function public.submit_bug_report(p_bug_report_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare changed_status text;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  update public.bug_reports
    set status = 'submitted', updated_at = now()
    where id = p_bug_report_id and user_id = auth.uid() and status = 'draft'
    returning status into changed_status;
  if changed_status is null then raise exception 'Draft report not found' using errcode = 'P0002'; end if;
  return changed_status;
end;
$$;
revoke all on function public.submit_bug_report(uuid) from public, anon;
grant execute on function public.submit_bug_report(uuid) to authenticated;

create table if not exists public.bug_attachments (
  id uuid primary key default gen_random_uuid(),
  bug_report_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  storage_path text not null unique,
  file_name text not null check (length(trim(file_name)) between 1 and 255),
  content_type text not null check (content_type in ('image/png', 'image/jpeg', 'image/webp', 'application/pdf')),
  byte_size integer not null check (byte_size between 1 and 5242880),
  created_at timestamptz not null default now(),
  foreign key (bug_report_id, user_id) references public.bug_reports (id, user_id) on delete cascade
);
create index if not exists bug_attachments_report_idx on public.bug_attachments (bug_report_id, created_at);
alter table public.bug_attachments enable row level security;
revoke all on table public.bug_attachments from anon, authenticated;
grant select, insert, delete on public.bug_attachments to authenticated;
drop policy if exists bug_attachments_select_own on public.bug_attachments;
create policy bug_attachments_select_own on public.bug_attachments for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists bug_attachments_insert_own_draft on public.bug_attachments;
create policy bug_attachments_insert_own_draft on public.bug_attachments for insert to authenticated with check ((select auth.uid()) = user_id and exists (select 1 from public.bug_reports r where r.id = bug_report_id and r.user_id = (select auth.uid()) and r.status = 'draft'));
drop policy if exists bug_attachments_delete_own_draft on public.bug_attachments;
create policy bug_attachments_delete_own_draft on public.bug_attachments for delete to authenticated using ((select auth.uid()) = user_id and exists (select 1 from public.bug_reports r where r.id = bug_report_id and r.user_id = (select auth.uid()) and r.status = 'draft'));

create table if not exists public.test_cases (
  id uuid primary key default gen_random_uuid(),
  case_key text not null unique default ('TC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (length(trim(title)) between 5 and 160),
  app_code text not null check (app_code in ('shopflow', 'tripdesk', 'findesk')),
  app_version text not null default '1.0.0' check (length(trim(app_version)) between 1 and 32),
  module text not null check (length(trim(module)) between 1 and 100),
  scenario text not null check (length(trim(scenario)) between 1 and 5000),
  test_type text not null check (test_type in ('functional', 'ui', 'api', 'validation', 'accessibility', 'regression', 'smoke', 'negative')),
  priority text not null check (priority in ('high', 'medium', 'low')),
  preconditions text not null default '' check (length(preconditions) <= 5000),
  test_data text not null default '' check (length(test_data) <= 5000),
  postconditions text not null default '' check (length(postconditions) <= 5000),
  status text not null default 'draft' check (status in ('draft', 'ready')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create index if not exists test_cases_owner_updated_idx on public.test_cases (user_id, updated_at desc);
create index if not exists test_cases_owner_app_idx on public.test_cases (user_id, app_code, module);
alter table public.test_cases enable row level security;
drop trigger if exists test_cases_touch_updated_at on public.test_cases;
create trigger test_cases_touch_updated_at before update on public.test_cases for each row execute function public.touch_qa_record();
revoke all on table public.test_cases from anon, authenticated;
grant select on public.test_cases to authenticated;
grant insert (case_key, title, app_code, app_version, module, scenario, test_type, priority, preconditions, test_data, postconditions, status) on public.test_cases to authenticated;
grant update (title, app_code, app_version, module, scenario, test_type, priority, preconditions, test_data, postconditions, status) on public.test_cases to authenticated;
drop policy if exists test_cases_select_own on public.test_cases;
create policy test_cases_select_own on public.test_cases for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists test_cases_insert_own on public.test_cases;
create policy test_cases_insert_own on public.test_cases for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists test_cases_update_own on public.test_cases;
create policy test_cases_update_own on public.test_cases for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create table if not exists public.test_case_steps (
  id uuid primary key default gen_random_uuid(),
  test_case_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  step_order integer not null check (step_order between 1 and 30),
  action text not null check (length(trim(action)) between 1 and 2000),
  expected_result text not null check (length(trim(expected_result)) between 1 and 2000),
  created_at timestamptz not null default now(),
  unique (test_case_id, step_order),
  foreign key (test_case_id, user_id) references public.test_cases (id, user_id) on delete cascade
);
create index if not exists test_case_steps_owner_case_idx on public.test_case_steps (user_id, test_case_id, step_order);
alter table public.test_case_steps enable row level security;
revoke all on table public.test_case_steps from anon, authenticated;
grant select, insert, update, delete on public.test_case_steps to authenticated;
drop policy if exists test_case_steps_select_own on public.test_case_steps;
create policy test_case_steps_select_own on public.test_case_steps for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists test_case_steps_insert_own on public.test_case_steps;
create policy test_case_steps_insert_own on public.test_case_steps for insert to authenticated with check ((select auth.uid()) = user_id and exists (select 1 from public.test_cases c where c.id = test_case_id and c.user_id = (select auth.uid())));
drop policy if exists test_case_steps_update_own on public.test_case_steps;
create policy test_case_steps_update_own on public.test_case_steps for update to authenticated using ((select auth.uid()) = user_id and exists (select 1 from public.test_cases c where c.id = test_case_id and c.user_id = (select auth.uid()))) with check ((select auth.uid()) = user_id);
drop policy if exists test_case_steps_delete_own on public.test_case_steps;
create policy test_case_steps_delete_own on public.test_case_steps for delete to authenticated using ((select auth.uid()) = user_id);

create or replace function public.save_test_case_with_steps(
  p_test_case_id uuid,
  p_title text,
  p_app_code text,
  p_app_version text,
  p_module text,
  p_scenario text,
  p_test_type text,
  p_priority text,
  p_preconditions text,
  p_test_data text,
  p_postconditions text,
  p_status text,
  p_steps jsonb
)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare saved_id uuid; step_count integer;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if p_steps is null or jsonb_typeof(p_steps) <> 'array' then raise exception 'Steps must be an array'; end if;
  select jsonb_array_length(p_steps) into step_count;
  if step_count < 1 or step_count > 30 then raise exception 'A test case requires between 1 and 30 steps'; end if;
  if p_test_case_id is null then
    insert into public.test_cases (title, app_code, app_version, module, scenario, test_type, priority, preconditions, test_data, postconditions, status)
    values (trim(p_title), p_app_code, trim(p_app_version), trim(p_module), trim(p_scenario), p_test_type, p_priority, coalesce(p_preconditions, ''), coalesce(p_test_data, ''), coalesce(p_postconditions, ''), p_status)
    returning id into saved_id;
  else
    update public.test_cases set title = trim(p_title), app_code = p_app_code, app_version = trim(p_app_version), module = trim(p_module), scenario = trim(p_scenario), test_type = p_test_type, priority = p_priority, preconditions = coalesce(p_preconditions, ''), test_data = coalesce(p_test_data, ''), postconditions = coalesce(p_postconditions, ''), status = p_status, updated_at = now()
    where id = p_test_case_id and user_id = auth.uid() returning id into saved_id;
    if saved_id is null then raise exception 'Test case not found' using errcode = 'P0002'; end if;
    delete from public.test_case_steps where test_case_id = saved_id and user_id = auth.uid();
  end if;
  insert into public.test_case_steps (test_case_id, step_order, action, expected_result)
  select saved_id, (step.ordinality)::integer, trim(step.value ->> 'action'), trim(step.value ->> 'expectedResult')
  from jsonb_array_elements(p_steps) with ordinality as step(value, ordinality);
  return saved_id;
end;
$$;
revoke all on function public.save_test_case_with_steps(uuid, text, text, text, text, text, text, text, text, text, text, text, jsonb) from public, anon;
grant execute on function public.save_test_case_with_steps(uuid, text, text, text, text, text, text, text, text, text, text, text, jsonb) to authenticated;

create table if not exists public.test_executions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  test_case_id uuid not null,
  status text not null check (status in ('not_run', 'passed', 'failed', 'blocked', 'skipped')),
  actual_result text not null default '' check (length(actual_result) <= 10000),
  browser_device text not null default '' check (length(browser_device) <= 300),
  bug_report_id uuid references public.bug_reports (id) on delete set null,
  created_at timestamptz not null default now(),
  check (bug_report_id is null or status = 'failed'),
  check (status not in ('passed', 'failed') or length(trim(actual_result)) > 0),
  foreign key (test_case_id, user_id) references public.test_cases (id, user_id) on delete cascade
);
create index if not exists test_executions_owner_time_idx on public.test_executions (user_id, created_at desc);
create index if not exists test_executions_case_time_idx on public.test_executions (test_case_id, created_at desc);
alter table public.test_executions enable row level security;
revoke all on table public.test_executions from anon, authenticated;
grant select on public.test_executions to authenticated;
grant insert (test_case_id, status, actual_result, browser_device, bug_report_id) on public.test_executions to authenticated;
drop policy if exists test_executions_select_own on public.test_executions;
create policy test_executions_select_own on public.test_executions for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists test_executions_insert_own on public.test_executions;
create policy test_executions_insert_own on public.test_executions for insert to authenticated with check ((select auth.uid()) = user_id and (status <> 'failed' or bug_report_id is null or exists (select 1 from public.bug_reports b where b.id = bug_report_id and b.user_id = (select auth.uid()))));

create table if not exists public.test_execution_attachments (
  id uuid primary key default gen_random_uuid(),
  test_execution_id uuid not null references public.test_executions (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  storage_path text not null unique,
  file_name text not null check (length(trim(file_name)) between 1 and 255),
  content_type text not null check (content_type in ('image/png', 'image/jpeg', 'image/webp', 'application/pdf')),
  byte_size integer not null check (byte_size between 1 and 5242880),
  created_at timestamptz not null default now()
);
create index if not exists test_execution_attachments_owner_idx on public.test_execution_attachments (user_id, test_execution_id);
alter table public.test_execution_attachments enable row level security;
revoke all on table public.test_execution_attachments from anon, authenticated;
grant select, insert on public.test_execution_attachments to authenticated;
drop policy if exists test_execution_attachments_select_own on public.test_execution_attachments;
create policy test_execution_attachments_select_own on public.test_execution_attachments for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists test_execution_attachments_insert_own on public.test_execution_attachments;
create policy test_execution_attachments_insert_own on public.test_execution_attachments for insert to authenticated with check ((select auth.uid()) = user_id and exists (select 1 from public.test_executions e where e.id = test_execution_id and e.user_id = (select auth.uid())));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('qa-evidence', 'qa-evidence', false, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists qa_evidence_read_owned on storage.objects;
create policy qa_evidence_read_owned on storage.objects for select to authenticated using (
  bucket_id = 'qa-evidence' and (storage.foldername(name))[1] = (select auth.uid())::text
  and (
    ((storage.foldername(name))[2] <> 'test-executions' and exists (select 1 from public.bug_reports b where b.id::text = (storage.foldername(name))[2] and b.user_id = (select auth.uid())))
    or ((storage.foldername(name))[2] = 'test-executions' and exists (select 1 from public.test_executions e where e.id::text = (storage.foldername(name))[3] and e.user_id = (select auth.uid())))
  )
);
drop policy if exists qa_evidence_insert_owned on storage.objects;
create policy qa_evidence_insert_owned on storage.objects for insert to authenticated with check (
  bucket_id = 'qa-evidence' and (storage.foldername(name))[1] = (select auth.uid())::text
  and (
    (exists (select 1 from public.bug_reports b where b.id::text = (storage.foldername(name))[2] and b.user_id = (select auth.uid()) and b.status = 'draft'))
    or ((storage.foldername(name))[2] = 'test-executions' and exists (select 1 from public.test_executions e where e.id::text = (storage.foldername(name))[3] and e.user_id = (select auth.uid())))
  )
);
drop policy if exists qa_evidence_delete_owned on storage.objects;
create policy qa_evidence_delete_owned on storage.objects for delete to authenticated using (bucket_id = 'qa-evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);
