-- BF-15: owner-controlled public portfolios with an explicit safe data boundary.

alter table public.profiles
  add column if not exists portfolio_slug text,
  add column if not exists portfolio_public boolean not null default false;

update public.profiles
set portfolio_slug = lower(substr(replace(id::text, '-', ''), 1, 16))
where portfolio_slug is null or length(trim(portfolio_slug)) = 0;

alter table public.profiles alter column portfolio_slug set default lower(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16));
alter table public.profiles alter column portfolio_slug set not null;
alter table public.profiles drop constraint if exists profiles_portfolio_slug_check;
alter table public.profiles add constraint profiles_portfolio_slug_check
  check (portfolio_slug ~ '^[a-z0-9][a-z0-9-]{2,39}$');
create unique index if not exists profiles_portfolio_slug_lower_uidx on public.profiles(lower(portfolio_slug));

create table if not exists private.portfolio_showcases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_type text not null check (item_type in ('bug_report','test_case')),
  bug_report_id uuid,
  test_case_id uuid,
  created_at timestamptz not null default now(),
  check ((item_type='bug_report' and bug_report_id is not null and test_case_id is null) or (item_type='test_case' and test_case_id is not null and bug_report_id is null)),
  foreign key (bug_report_id,user_id) references public.bug_reports(id,user_id) on delete cascade,
  foreign key (test_case_id,user_id) references public.test_cases(id,user_id) on delete cascade
);
create unique index if not exists portfolio_showcase_report_unique on private.portfolio_showcases(user_id,bug_report_id) where bug_report_id is not null;
create unique index if not exists portfolio_showcase_case_unique on private.portfolio_showcases(user_id,test_case_id) where test_case_id is not null;
create index if not exists portfolio_showcases_owner_idx on private.portfolio_showcases(user_id,created_at desc);
alter table private.portfolio_showcases enable row level security;
revoke all on table private.portfolio_showcases from public,anon,authenticated;

create or replace function public.qa_get_my_portfolio_settings()
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select jsonb_build_object('slug',p.portfolio_slug,'is_public',p.portfolio_public)
  into result from public.profiles p where p.id=auth.uid();
  return coalesce(result,'{"slug":null,"is_public":false}'::jsonb);
end; $$;
revoke all on function public.qa_get_my_portfolio_settings() from public,anon;
grant execute on function public.qa_get_my_portfolio_settings() to authenticated;

create or replace function public.qa_update_portfolio_settings(p_slug text,p_is_public boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare clean_slug text;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  clean_slug:=lower(trim(coalesce(p_slug,'')));
  if p_is_public is null or clean_slug !~ '^[a-z0-9][a-z0-9-]{2,39}$' or clean_slug in ('admin','api','login','register','dashboard','profile','settings','portfolio','leaderboard','about','features') then
    raise exception 'Choose a 3–40 character lowercase portfolio slug and a visibility setting' using errcode='22023';
  end if;
  update public.profiles set portfolio_slug=clean_slug,portfolio_public=p_is_public where id=auth.uid();
  if not found then raise exception 'Profile not found' using errcode='P0002'; end if;
  return jsonb_build_object('slug',clean_slug,'is_public',p_is_public);
end; $$;
revoke all on function public.qa_update_portfolio_settings(text,boolean) from public,anon;
grant execute on function public.qa_update_portfolio_settings(text,boolean) to authenticated;

create or replace function public.qa_set_portfolio_showcase(p_item_type text,p_item_id uuid,p_featured boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare existing_count integer;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_item_type is null or p_item_type not in ('bug_report','test_case') or p_item_id is null or p_featured is null then raise exception 'Invalid portfolio selection' using errcode='22023'; end if;
  if p_featured then
    if p_item_type='bug_report' and not exists(select 1 from public.bug_reports b where b.id=p_item_id and b.user_id=auth.uid() and b.validation_outcome='verified') then
      raise exception 'Only your verified reports can be showcased' using errcode='42501';
    elsif p_item_type='test_case' and not exists(select 1 from public.test_cases t where t.id=p_item_id and t.user_id=auth.uid() and t.status='ready') then
      raise exception 'Only your ready test cases can be showcased' using errcode='42501';
    end if;
    perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||':portfolio-showcase',0));
    select count(*) into existing_count from private.portfolio_showcases where user_id=auth.uid();
    if existing_count>=8 and not exists(select 1 from private.portfolio_showcases s where s.user_id=auth.uid() and ((p_item_type='bug_report' and s.bug_report_id=p_item_id) or (p_item_type='test_case' and s.test_case_id=p_item_id))) then
      raise exception 'A portfolio can showcase up to eight items' using errcode='22023';
    end if;
    if p_item_type='bug_report' then
      insert into private.portfolio_showcases(user_id,item_type,bug_report_id) values(auth.uid(),p_item_type,p_item_id) on conflict do nothing;
    else
      insert into private.portfolio_showcases(user_id,item_type,test_case_id) values(auth.uid(),p_item_type,p_item_id) on conflict do nothing;
    end if;
  elsif p_item_type='bug_report' then
    delete from private.portfolio_showcases where user_id=auth.uid() and bug_report_id=p_item_id;
  else
    delete from private.portfolio_showcases where user_id=auth.uid() and test_case_id=p_item_id;
  end if;
  return true;
end; $$;
revoke all on function public.qa_set_portfolio_showcase(text,uuid,boolean) from public,anon;
grant execute on function public.qa_set_portfolio_showcase(text,uuid,boolean) to authenticated;

-- Internal builder is not executable by API roles. Only the two wrappers below can call it.
create or replace function private.build_qa_portfolio(p_user_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  p public.profiles%rowtype;
  verified_count bigint:=0; case_count bigint:=0; executed_case_count bigint:=0; execution_count bigint:=0;
  passed_count bigint:=0; failed_count bigint:=0; blocked_count bigint:=0;
  retest_count bigint:=0; retest_passed bigint:=0; retest_failed bigint:=0; retest_blocked bigint:=0;
  regression_count bigint:=0; regression_passed bigint:=0; regression_failed bigint:=0; regression_blocked bigint:=0;
  completed_assignments bigint:=0; total_points bigint:=0; learner_rank bigint;
  apps text[]:='{}'; skills jsonb; featured_reports jsonb; featured_cases jsonb;
begin
  select * into p from public.profiles where id=p_user_id;
  if not found then return null; end if;

  select count(*),coalesce(sum(points),0) into verified_count,total_points from private.bug_score_ledger where user_id=p_user_id;
  select count(*) into case_count from public.test_cases where user_id=p_user_id;
  select count(distinct test_case_id) filter(where status<>'not_run'),count(*) filter(where status<>'not_run'),count(*) filter(where status='passed'),count(*) filter(where status='failed'),count(*) filter(where status='blocked')
    into executed_case_count,execution_count,passed_count,failed_count,blocked_count from public.test_executions where user_id=p_user_id;
  select count(*),count(*) filter(where result='passed'),count(*) filter(where result='failed'),count(*) filter(where result='blocked')
    into retest_count,retest_passed,retest_failed,retest_blocked from private.retest_runs where user_id=p_user_id;
  select count(*),count(*) filter(where result='passed'),count(*) filter(where result='failed'),count(*) filter(where result='blocked')
    into regression_count,regression_passed,regression_failed,regression_blocked from private.regression_runs where user_id=p_user_id;
  select count(*) into completed_assignments from public.assignments where user_id=p_user_id and status='completed';
  select coalesce(array_agg(distinct app_code order by app_code),'{}'::text[]) into apps from (
    select t.app_code from public.test_cases t where t.user_id=p_user_id
    union select b.app_code from public.bug_reports b where b.user_id=p_user_id and b.validation_outcome='verified'
    union select r.app_code from private.retest_assignments x join private.learner_app_releases r on r.id=x.release_id where x.user_id=p_user_id
    union select g.app_code from private.regression_assignments g where g.user_id=p_user_id
  ) activity;
  with totals as (
    select l.user_id,sum(l.points)::bigint points from private.bug_score_ledger l
    left join private.leaderboard_moderation m on m.user_id=l.user_id and m.excluded
    where m.user_id is null group by l.user_id
  ), ranked as (select user_id,dense_rank() over(order by points desc) rank from totals)
  select r.rank into learner_rank from ranked r where r.user_id=p_user_id;

  select coalesce(jsonb_agg(jsonb_build_object('id',b.id,'title',b.title,'app_code',b.app_code,'module',b.module,'category',b.category,'severity',b.severity,'points',b.points_awarded,'created_at',b.created_at) order by s.created_at desc),'[]'::jsonb)
  into featured_reports from private.portfolio_showcases s join public.bug_reports b on b.id=s.bug_report_id and b.user_id=p_user_id
  where s.user_id=p_user_id and s.item_type='bug_report' and b.validation_outcome='verified';
  select coalesce(jsonb_agg(jsonb_build_object('id',t.id,'case_key',t.case_key,'title',t.title,'app_code',t.app_code,'module',t.module,'test_type',t.test_type,'priority',t.priority) order by s.created_at desc),'[]'::jsonb)
  into featured_cases from private.portfolio_showcases s join public.test_cases t on t.id=s.test_case_id and t.user_id=p_user_id
  where s.user_id=p_user_id and s.item_type='test_case' and t.status='ready';

  select coalesce(jsonb_agg(skill),'[]'::jsonb) into skills from (values
    ('Bug reporting',verified_count>0),('Test design',case_count>0),('Test execution',execution_count>0),
    ('Retesting',retest_count>0),('Regression testing',regression_count>0),
    ('Cross-application QA',cardinality(apps)>1),('QA assignment completion',completed_assignments>0)
  ) as derived(skill,demonstrated) where demonstrated;

  return jsonb_build_object(
    'slug',p.portfolio_slug,'display_name',coalesce(nullif(trim(p.full_name),''),'BugForge learner'),
    'experience',p.qa_experience_level,'github_url',p.github_url,'linkedin_url',p.linkedin_url,
    'stats',jsonb_build_object('verified_defects',verified_count,'points',total_points,'leaderboard_rank',coalesce(learner_rank,0),
      'test_cases_written',case_count,'test_cases_executed',executed_case_count,'test_execution_runs',execution_count,
      'passed_executions',passed_count,'failed_executions',failed_count,'blocked_executions',blocked_count,
      'retest_runs',retest_count,'retests_passed',retest_passed,'retests_failed',retest_failed,'retests_blocked',retest_blocked,
      'regression_runs',regression_count,'regressions_passed',regression_passed,'regressions_failed',regression_failed,'regressions_blocked',regression_blocked,
      'completed_assignments',completed_assignments,'applications_tested',to_jsonb(apps)),
    'skills',skills,'featured_bug_reports',featured_reports,'featured_test_cases',featured_cases
  );
end; $$;
revoke all on function private.build_qa_portfolio(uuid) from public,anon,authenticated;

create or replace function public.qa_get_my_portfolio()
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  return private.build_qa_portfolio(auth.uid());
end; $$;
revoke all on function public.qa_get_my_portfolio() from public,anon;
grant execute on function public.qa_get_my_portfolio() to authenticated;

create or replace function public.qa_get_public_portfolio(p_slug text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare portfolio_user_id uuid;
begin
  if p_slug is null or length(p_slug)>40 then return null; end if;
  select p.id into portfolio_user_id from public.profiles p where p.portfolio_public and lower(p.portfolio_slug)=lower(p_slug);
  if portfolio_user_id is null then return null; end if;
  return private.build_qa_portfolio(portfolio_user_id);
end; $$;
revoke all on function public.qa_get_public_portfolio(text) from public;
grant execute on function public.qa_get_public_portfolio(text) to anon,authenticated;
