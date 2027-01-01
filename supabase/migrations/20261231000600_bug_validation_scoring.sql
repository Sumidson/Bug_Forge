-- Server-only matching and scoring schema. Defect answer data is seeded separately
-- from an ignored local SQL file and is never stored in this tracked migration.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.scoring_rules (
  severity text primary key check (severity in ('critical', 'high', 'medium', 'low')),
  points integer not null check (points > 0)
);
insert into private.scoring_rules(severity, points) values
  ('critical', 100), ('high', 75), ('medium', 50), ('low', 25)
on conflict (severity) do update set points = excluded.points;
alter table private.scoring_rules enable row level security;
revoke all on table private.scoring_rules from public, anon, authenticated;

create table if not exists private.defect_catalogue (
  defect_id text primary key,
  challenge_id text not null,
  app_code text not null check (app_code in ('shopflow', 'tripdesk', 'findesk')),
  app_version text not null,
  module text not null,
  title text not null,
  description text not null,
  expected_behavior text not null,
  actual_behavior text not null,
  reproduction_conditions text not null,
  severity text not null references private.scoring_rules(severity),
  category text not null,
  points integer not null check (points between 1 and 100),
  match_terms text[] not null,
  min_match_terms integer not null default 2 check (min_match_terms > 0),
  active boolean not null default true,
  unique (defect_id, challenge_id)
);
alter table private.defect_catalogue enable row level security;
revoke all on table private.defect_catalogue from public, anon, authenticated;

create table if not exists private.bug_score_ledger (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null unique references public.bug_reports(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  defect_id text not null,
  challenge_id text not null,
  app_code text not null check (app_code in ('shopflow', 'tripdesk', 'findesk')),
  severity text not null references private.scoring_rules(severity),
  points integer not null check (points between 1 and 100),
  awarded_at timestamptz not null default now(),
  foreign key (defect_id, challenge_id) references private.defect_catalogue(defect_id, challenge_id),
  unique (user_id, defect_id, challenge_id)
);
create index if not exists bug_score_ledger_period_idx on private.bug_score_ledger(awarded_at desc, app_code);
create index if not exists bug_score_ledger_user_idx on private.bug_score_ledger(user_id, awarded_at desc);
alter table private.bug_score_ledger enable row level security;
revoke all on table private.bug_score_ledger from public, anon, authenticated;

alter table public.bug_reports
  add column if not exists validation_outcome text not null default 'not_submitted'
    check (validation_outcome in ('not_submitted', 'verified', 'duplicate', 'under_review', 'revision_required', 'rejected')),
  add column if not exists points_awarded integer not null default 0 check (points_awarded between 0 and 100),
  add column if not exists validated_at timestamptz,
  add column if not exists duplicate_of uuid;
alter table public.bug_reports drop constraint if exists bug_reports_status_check;
alter table public.bug_reports add constraint bug_reports_status_check
  check (status in ('draft', 'submitted', 'under_review', 'accepted', 'rejected', 'ready_for_retest', 'closed', 'reopened', 'duplicate', 'revision_required'));
create index if not exists bug_reports_owner_validation_idx on public.bug_reports(user_id, validation_outcome, updated_at desc);
revoke all on public.bug_reports from anon, authenticated;
grant select on public.bug_reports to authenticated;
grant insert (title, app_code, app_version, module, category, severity, priority, preconditions, steps_to_reproduce, expected_result, actual_result, browser_device, environment, reproducibility, additional_notes) on public.bug_reports to authenticated;
grant update (title, app_code, app_version, module, category, severity, priority, preconditions, steps_to_reproduce, expected_result, actual_result, browser_device, environment, reproducibility, additional_notes) on public.bug_reports to authenticated;
drop policy if exists bug_reports_update_own_drafts on public.bug_reports;
create policy bug_reports_update_own_drafts on public.bug_reports for update to authenticated
  using ((select auth.uid()) = user_id and status in ('draft', 'revision_required'))
  with check ((select auth.uid()) = user_id and status in ('draft', 'revision_required'));
drop policy if exists bug_attachments_insert_own_draft on public.bug_attachments;
create policy bug_attachments_insert_own_draft on public.bug_attachments for insert to authenticated
  with check ((select auth.uid()) = user_id and exists (select 1 from public.bug_reports r where r.id=bug_report_id and r.user_id=(select auth.uid()) and r.status in ('draft','revision_required')));
drop policy if exists bug_attachments_delete_own_draft on public.bug_attachments;
create policy bug_attachments_delete_own_draft on public.bug_attachments for delete to authenticated
  using ((select auth.uid()) = user_id and exists (select 1 from public.bug_reports r where r.id=bug_report_id and r.user_id=(select auth.uid()) and r.status in ('draft','revision_required')));

drop function if exists public.submit_bug_report(uuid);
create function public.submit_bug_report(p_bug_report_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  r public.bug_reports%rowtype;
  candidate record;
  candidate_count integer;
  awarded integer := 0;
  outcome text;
  next_status text;
  duplicate_report uuid;
  report_text text;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select * into r from public.bug_reports where id=p_bug_report_id and user_id=auth.uid() for update;
  if not found or r.status not in ('draft','revision_required') then raise exception 'Editable report not found' using errcode='P0002'; end if;
  report_text := lower(concat_ws(' ',r.title,r.module,r.preconditions,r.steps_to_reproduce,r.expected_result,r.actual_result,r.additional_notes));
  if length(trim(r.title)) < 10 or length(trim(r.steps_to_reproduce)) < 30 or length(trim(r.expected_result)) < 12
     or length(trim(r.actual_result)) < 12 or lower(trim(r.expected_result))=lower(trim(r.actual_result)) then
    outcome := 'revision_required'; next_status := 'revision_required';
  else
    select count(*) into candidate_count from (
      select c.defect_id from private.defect_catalogue c
      where c.active and c.app_code=r.app_code and c.app_version=r.app_version
        and (select count(*) from unnest(c.match_terms) as terms(term) where position(lower(terms.term) in report_text)>0) >= c.min_match_terms
    ) matched;
    if candidate_count = 1 then
      select c.defect_id,c.challenge_id,c.severity,s.points into candidate
      from private.defect_catalogue c join private.scoring_rules s using(severity)
      where c.active and c.app_code=r.app_code and c.app_version=r.app_version
        and (select count(*) from unnest(c.match_terms) as terms(term) where position(lower(terms.term) in report_text)>0) >= c.min_match_terms;
      select l.report_id into duplicate_report from private.bug_score_ledger l
        where l.user_id=auth.uid() and l.defect_id=candidate.defect_id and l.challenge_id=candidate.challenge_id;
      if duplicate_report is not null then
        outcome := 'duplicate'; next_status := 'duplicate';
      else
        insert into private.bug_score_ledger(report_id,user_id,defect_id,challenge_id,app_code,severity,points)
          values(r.id,auth.uid(),candidate.defect_id,candidate.challenge_id,r.app_code,candidate.severity,candidate.points)
          on conflict(user_id,defect_id,challenge_id) do nothing;
        get diagnostics awarded = row_count;
        if awarded=1 then awarded:=candidate.points; end if;
        if awarded=0 then
          select l.report_id into duplicate_report from private.bug_score_ledger l where l.user_id=auth.uid() and l.defect_id=candidate.defect_id and l.challenge_id=candidate.challenge_id;
          outcome:='duplicate'; next_status:='duplicate';
        else outcome:='verified'; next_status:='accepted'; end if;
      end if;
    else outcome:='under_review'; next_status:='under_review'; end if;
  end if;
  update public.bug_reports set validation_outcome=outcome,status=next_status,
    points_awarded=case when outcome='verified' then awarded else 0 end,
    duplicate_of=case when outcome='duplicate' then duplicate_report else null end, validated_at=now()
    where id=r.id;
  return jsonb_build_object('outcome',outcome,'points_awarded',case when outcome='verified' then awarded else 0 end,'status',next_status);
end;
$$;
revoke all on function public.submit_bug_report(uuid) from public, anon;
grant execute on function public.submit_bug_report(uuid) to authenticated;

create or replace function public.qa_review_bug_report(p_bug_report_id uuid,p_outcome text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'role','') not in ('qa_reviewer','admin') then raise exception 'Reviewer access required' using errcode='42501'; end if;
  if p_outcome not in ('under_review','revision_required','rejected') then raise exception 'Invalid review outcome' using errcode='22023'; end if;
  update public.bug_reports set validation_outcome=p_outcome,status=p_outcome,points_awarded=0,validated_at=now()
    where id=p_bug_report_id and validation_outcome in ('under_review','revision_required');
  return found;
end;
$$;
revoke all on function public.qa_review_bug_report(uuid,text) from public, anon;
grant execute on function public.qa_review_bug_report(uuid,text) to authenticated;

create or replace function public.qa_get_leaderboard(p_period text default 'all',p_app_code text default null,p_limit integer default 50)
returns table(user_id uuid,full_name text,avatar_url text,total_points bigint,verified_bugs bigint,user_rank bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_period not in ('all','weekly','monthly') or (p_app_code is not null and p_app_code not in ('shopflow','tripdesk','findesk')) then raise exception 'Invalid leaderboard filter' using errcode='22023'; end if;
  return query with totals as (
    select l.user_id,sum(l.points)::bigint points,count(*)::bigint bugs from private.bug_score_ledger l
    where (p_app_code is null or l.app_code=p_app_code)
      and (p_period='all' or (p_period='weekly' and l.awarded_at>=date_trunc('week',now())) or (p_period='monthly' and l.awarded_at>=date_trunc('month',now())))
    group by l.user_id
  ), ranked as (select t.*,dense_rank() over(order by t.points desc) rank from totals t)
  select x.user_id,coalesce(nullif(trim(p.full_name),''),'BugForge learner'),p.avatar_url,x.points,x.bugs,x.rank
  from ranked x join public.profiles p on p.id=x.user_id
  order by x.points desc,lower(p.full_name),x.user_id limit least(greatest(coalesce(p_limit,50),1),100);
end;
$$;
revoke all on function public.qa_get_leaderboard(text,text,integer) from public, anon;
grant execute on function public.qa_get_leaderboard(text,text,integer) to authenticated;

create or replace function public.qa_get_my_stats(p_period text default 'all',p_app_code text default null)
returns table(total_points bigint,verified_bugs bigint,duplicate_submissions bigint,reports_under_review bigint,revision_required bigint,user_rank bigint)
language plpgsql stable security definer set search_path = '' as $$
declare period_start timestamptz;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_period not in ('all','weekly','monthly') or (p_app_code is not null and p_app_code not in ('shopflow','tripdesk','findesk')) then raise exception 'Invalid stats filter' using errcode='22023'; end if;
  period_start:=case p_period when 'weekly' then date_trunc('week',now()) when 'monthly' then date_trunc('month',now()) else '-infinity'::timestamptz end;
  return query with totals as (
    select l.user_id,sum(l.points)::bigint points from private.bug_score_ledger l
    where (p_app_code is null or l.app_code=p_app_code) and l.awarded_at>=period_start group by l.user_id
  ), me as (
    select coalesce(sum(l.points),0)::bigint points,count(*)::bigint bugs from private.bug_score_ledger l
    where l.user_id=auth.uid() and (p_app_code is null or l.app_code=p_app_code) and l.awarded_at>=period_start
  ), reports as (
    select count(*) filter(where b.validation_outcome='duplicate')::bigint dups,
      count(*) filter(where b.validation_outcome='under_review')::bigint reviews,
      count(*) filter(where b.validation_outcome='revision_required')::bigint revisions
    from public.bug_reports b where b.user_id=auth.uid() and (p_app_code is null or b.app_code=p_app_code)
  ), ranks as (select user_id,dense_rank() over(order by points desc) rank from totals)
  select me.points,me.bugs,reports.dups,reports.reviews,reports.revisions,coalesce(ranks.rank,0)
  from me cross join reports left join ranks on ranks.user_id=auth.uid();
end;
$$;
revoke all on function public.qa_get_my_stats(text,text) from public, anon;
grant execute on function public.qa_get_my_stats(text,text) to authenticated;
