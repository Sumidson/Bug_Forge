-- BF-13 simulated developer, retest, regression, and learner release state.
-- Defect identifiers and answer-key data stay inside the private schema.

create table if not exists private.defect_work_items (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null unique references public.bug_reports(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  defect_id text not null,
  challenge_id text not null,
  app_code text not null check (app_code in ('shopflow','tripdesk','findesk')),
  module text not null,
  source_version text not null,
  fixed_version text not null,
  status text not null check (status in ('assigned','in_progress','fixed','ready_for_retest','retesting','closed','reopened')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (defect_id, challenge_id) references private.defect_catalogue(defect_id, challenge_id),
  foreign key (report_id,user_id) references public.bug_reports(id,user_id) on delete cascade
);
create index if not exists defect_work_items_owner_status_idx on private.defect_work_items(user_id,status,updated_at desc);
alter table private.defect_work_items enable row level security;
revoke all on table private.defect_work_items from public,anon,authenticated;

create table if not exists private.learner_app_releases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge_id text not null,
  app_code text not null check (app_code in ('shopflow','tripdesk','findesk')),
  source_version text not null,
  release_version text not null,
  fixed_defect_ids text[] not null default '{}',
  based_on_report_id uuid not null,
  created_at timestamptz not null default now(),
  unique(user_id,challenge_id,app_code,release_version),
  foreign key (based_on_report_id,user_id) references public.bug_reports(id,user_id) on delete cascade
);
create index if not exists learner_app_releases_owner_idx on private.learner_app_releases(user_id,created_at desc);
alter table private.learner_app_releases enable row level security;
revoke all on table private.learner_app_releases from public,anon,authenticated;

create table if not exists private.retest_assignments (
  id uuid primary key default gen_random_uuid(),
  work_item_id uuid not null unique references private.defect_work_items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  release_id uuid not null references private.learner_app_releases(id),
  status text not null default 'assigned' check (status in ('assigned','in_progress','passed','failed','blocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists retest_assignments_owner_idx on private.retest_assignments(user_id,status,updated_at desc);
alter table private.retest_assignments enable row level security;
revoke all on table private.retest_assignments from public,anon,authenticated;

create table if not exists private.retest_runs (
  id uuid primary key default gen_random_uuid(),
  retest_assignment_id uuid not null references private.retest_assignments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  result text not null check (result in ('passed','failed','blocked')),
  notes text not null check (length(trim(notes)) between 1 and 5000),
  evidence_reference text not null default '' check (length(evidence_reference) <= 1000),
  created_at timestamptz not null default now()
);
create index if not exists retest_runs_owner_time_idx on private.retest_runs(user_id,created_at desc);
alter table private.retest_runs enable row level security;
revoke all on table private.retest_runs from public,anon,authenticated;

create table if not exists private.regression_assignments (
  id uuid primary key default gen_random_uuid(),
  work_item_id uuid not null references private.defect_work_items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  app_code text not null check (app_code in ('shopflow','tripdesk','findesk')),
  module text not null,
  test_case_id uuid references public.test_cases(id) on delete cascade,
  title text not null,
  status text not null default 'assigned' check (status in ('assigned','in_progress','completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (work_item_id) references private.defect_work_items(id) on delete cascade,
  foreign key (test_case_id,user_id) references public.test_cases(id,user_id) on delete cascade
);
create unique index if not exists regression_assignments_case_unique on private.regression_assignments(work_item_id,test_case_id) where test_case_id is not null;
create unique index if not exists regression_assignments_module_unique on private.regression_assignments(work_item_id,module) where test_case_id is null;
create index if not exists regression_assignments_owner_idx on private.regression_assignments(user_id,status,created_at desc);
alter table private.regression_assignments enable row level security;
revoke all on table private.regression_assignments from public,anon,authenticated;

create table if not exists private.regression_runs (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references private.regression_assignments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  result text not null check (result in ('passed','failed','blocked','not_run')),
  notes text not null default '' check (length(notes) <= 5000),
  bug_report_id uuid references public.bug_reports(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists regression_runs_owner_time_idx on private.regression_runs(user_id,created_at desc);
alter table private.regression_runs enable row level security;
revoke all on table private.regression_runs from public,anon,authenticated;

create table if not exists private.defect_activity_events (
  id uuid primary key default gen_random_uuid(),
  work_item_id uuid not null references private.defect_work_items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  from_status text,
  to_status text not null,
  actor text not null check (actor in ('system','simulated_developer','learner')),
  note text not null default '' check (length(note) <= 1000),
  created_at timestamptz not null default now()
);
create index if not exists defect_activity_work_time_idx on private.defect_activity_events(work_item_id,created_at);
alter table private.defect_activity_events enable row level security;
revoke all on table private.defect_activity_events from public,anon,authenticated;

alter table public.bug_reports drop constraint if exists bug_reports_status_check;
alter table public.bug_reports add constraint bug_reports_status_check check (status in (
 'draft','submitted','under_review','accepted','rejected','assigned','in_progress','fixed',
 'ready_for_retest','retesting','closed','reopened','duplicate','revision_required'
));

create or replace function private.initialize_verified_defect_work_item()
returns trigger language plpgsql security definer set search_path='' as $$
declare ledger private.bug_score_ledger%rowtype; work_id uuid;
begin
 if new.validation_outcome<>'verified' or (tg_op='UPDATE' and old.validation_outcome='verified') then return new; end if;
 select * into ledger from private.bug_score_ledger l where l.report_id=new.id and l.user_id=new.user_id;
 if not found then return new; end if;
 insert into private.defect_work_items(report_id,user_id,defect_id,challenge_id,app_code,module,source_version,fixed_version,status)
 values(new.id,new.user_id,ledger.defect_id,ledger.challenge_id,new.app_code,new.module,new.app_version,'2.0.0','assigned')
 on conflict(report_id) do nothing returning id into work_id;
 if work_id is not null then
   insert into private.defect_activity_events(work_item_id,user_id,from_status,to_status,actor,note) values(work_id,new.user_id,'verified','assigned','simulated_developer','A simulated developer accepted the verified finding.');
   update public.bug_reports set status='assigned' where id=new.id and user_id=new.user_id;
 end if;
 return new;
end; $$;
revoke all on function private.initialize_verified_defect_work_item() from public,anon,authenticated;
drop trigger if exists bug_reports_initialize_developer_work on public.bug_reports;
create trigger bug_reports_initialize_developer_work after insert or update of validation_outcome on public.bug_reports for each row execute function private.initialize_verified_defect_work_item();

insert into private.defect_work_items(report_id,user_id,defect_id,challenge_id,app_code,module,source_version,fixed_version,status)
select b.id,b.user_id,l.defect_id,l.challenge_id,b.app_code,b.module,b.app_version,'2.0.0','assigned'
from public.bug_reports b join private.bug_score_ledger l on l.report_id=b.id and l.user_id=b.user_id
where b.validation_outcome='verified' on conflict(report_id) do nothing;
insert into private.defect_activity_events(work_item_id,user_id,from_status,to_status,actor,note)
select w.id,w.user_id,'verified','assigned','simulated_developer','A simulated developer accepted the verified finding.'
from private.defect_work_items w where not exists(select 1 from private.defect_activity_events e where e.work_item_id=w.id);
update public.bug_reports b set status='assigned' where b.validation_outcome='verified' and b.status in ('accepted','ready_for_retest');

create or replace function public.qa_get_defect_workflow()
returns table(report_id uuid,title text,app_code text,module text,source_version text,fixed_version text,work_status text,release_id uuid,retest_id uuid,retest_status text,updated_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 return query select w.report_id,b.title,w.app_code,w.module,w.source_version,w.fixed_version,w.status,r.id,t.id,t.status,w.updated_at
 from private.defect_work_items w join public.bug_reports b on b.id=w.report_id and b.user_id=auth.uid()
 left join private.learner_app_releases r on r.based_on_report_id=w.report_id and r.user_id=auth.uid()
 left join private.retest_assignments t on t.work_item_id=w.id and t.user_id=auth.uid()
 where w.user_id=auth.uid() order by w.updated_at desc;
end; $$;
revoke all on function public.qa_get_defect_workflow() from public,anon;
grant execute on function public.qa_get_defect_workflow() to authenticated;

create or replace function public.qa_get_defect_activity(p_report_id uuid)
returns table(from_status text,to_status text,actor text,note text,created_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from private.defect_work_items w where w.report_id=p_report_id and w.user_id=auth.uid()) then raise exception 'Workflow not found' using errcode='42501'; end if;
 return query select e.from_status,e.to_status,e.actor,e.note,e.created_at from private.defect_activity_events e join private.defect_work_items w on w.id=e.work_item_id where w.report_id=p_report_id and w.user_id=auth.uid() order by e.created_at;
end; $$;
revoke all on function public.qa_get_defect_activity(uuid) from public,anon;
grant execute on function public.qa_get_defect_activity(uuid) to authenticated;

create or replace function public.qa_simulate_developer(p_report_id uuid,p_action text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare b public.bug_reports%rowtype; w private.defect_work_items%rowtype; l private.bug_score_ledger%rowtype; next_state text; rel_id uuid; previous_state text;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 select * into b from public.bug_reports where id=p_report_id and user_id=auth.uid() for update;
 if not found or b.validation_outcome<>'verified' then raise exception 'Only your verified defect can enter developer simulation' using errcode='42501'; end if;
 select * into w from private.defect_work_items where report_id=p_report_id and user_id=auth.uid() for update;
 if not found then
   select * into l from private.bug_score_ledger where report_id=p_report_id and user_id=auth.uid();
   if not found then raise exception 'Verified scoring record is missing' using errcode='P0002'; end if;
   insert into private.defect_work_items(report_id,user_id,defect_id,challenge_id,app_code,module,source_version,fixed_version,status)
   values(b.id,auth.uid(),l.defect_id,l.challenge_id,b.app_code,b.module,b.app_version,'2.0.0','assigned') returning * into w;
   insert into private.defect_activity_events(work_item_id,user_id,from_status,to_status,actor,note) values(w.id,auth.uid(),'verified','assigned','simulated_developer','A simulated developer accepted the verified finding.');
   update public.bug_reports set status='assigned' where id=b.id;
   return jsonb_build_object('status','assigned');
 end if;
 previous_state:=w.status;
 next_state:=case when p_action='start' and w.status in ('assigned','reopened') then 'in_progress' when p_action='fix' and w.status='in_progress' then 'fixed' when p_action='ready_for_retest' and w.status='fixed' then 'ready_for_retest' else null end;
 if next_state is null then raise exception 'That developer transition is not allowed' using errcode='P0001'; end if;
 update private.defect_work_items set status=next_state,updated_at=now() where id=w.id returning * into w;
 update public.bug_reports set status=next_state where id=b.id;
  insert into private.defect_activity_events(work_item_id,user_id,from_status,to_status,actor,note) values(w.id,auth.uid(),previous_state,next_state,'simulated_developer',case next_state when 'in_progress' then 'Simulated developer started work.' when 'fixed' then 'A deterministic fix is recorded in the learner release state.' else 'Fixed release is ready for learner retesting.' end);
 if next_state='fixed' then
   insert into private.learner_app_releases(user_id,challenge_id,app_code,source_version,release_version,fixed_defect_ids,based_on_report_id)
   values(auth.uid(),w.challenge_id,w.app_code,w.source_version,w.fixed_version,array[w.defect_id],w.report_id)
   on conflict(user_id,challenge_id,app_code,release_version) do update set fixed_defect_ids=(select array(select distinct unnest(private.learner_app_releases.fixed_defect_ids||excluded.fixed_defect_ids))),based_on_report_id=excluded.based_on_report_id
   returning id into rel_id;
 end if;
 if next_state='ready_for_retest' then
   select r.id into rel_id from private.learner_app_releases r where r.user_id=auth.uid() and r.challenge_id=w.challenge_id and r.app_code=w.app_code and r.release_version=w.fixed_version;
   if rel_id is null then raise exception 'Fixed learner release is missing' using errcode='P0002'; end if;
   insert into private.retest_assignments(work_item_id,user_id,release_id) values(w.id,auth.uid(),rel_id) on conflict(work_item_id) do update set status='assigned',updated_at=now();
   insert into private.regression_assignments(work_item_id,user_id,app_code,module,test_case_id,title)
   select w.id,auth.uid(),w.app_code,w.module,c.id,'Regression check: '||c.title from public.test_cases c where c.user_id=auth.uid() and c.app_code=w.app_code and c.module=w.module
   on conflict do nothing;
   if not exists(select 1 from private.regression_assignments a where a.work_item_id=w.id and a.test_case_id is null) and not exists(select 1 from private.regression_assignments a where a.work_item_id=w.id) then
     insert into private.regression_assignments(work_item_id,user_id,app_code,module,test_case_id,title) values(w.id,auth.uid(),w.app_code,w.module,null,'Regression check for '||w.module);
   end if;
   insert into public.qa_lead_conversations(user_id,title)
   select auth.uid(),'Retest assignment' where not exists(select 1 from public.qa_lead_conversations c where c.user_id=auth.uid());
   insert into public.qa_lead_messages(conversation_id,user_id,role,content,source)
   select c.id,auth.uid(),'assistant','A verified '||w.app_code||' finding is ready for retesting on learner release '||w.fixed_version||'. Open the Retesting workspace to run the linked check and nearby regression cases.','rules'
   from public.qa_lead_conversations c where c.user_id=auth.uid() order by c.updated_at desc limit 1;
 end if;
 return jsonb_build_object('status',next_state,'release_id',rel_id);
end; $$;
revoke all on function public.qa_simulate_developer(uuid,text) from public,anon;
grant execute on function public.qa_simulate_developer(uuid,text) to authenticated;

create or replace function public.qa_get_retest_assignments()
returns table(id uuid,report_id uuid,title text,app_code text,module text,release_id uuid,release_version text,status text,updated_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 return query select t.id,w.report_id,b.title,w.app_code,w.module,r.id,r.release_version,t.status,t.updated_at from private.retest_assignments t join private.defect_work_items w on w.id=t.work_item_id join public.bug_reports b on b.id=w.report_id and b.user_id=auth.uid() join private.learner_app_releases r on r.id=t.release_id where t.user_id=auth.uid() order by t.updated_at desc;
end; $$;
revoke all on function public.qa_get_retest_assignments() from public,anon;
grant execute on function public.qa_get_retest_assignments() to authenticated;

create or replace function public.qa_start_retest(p_retest_id uuid)
returns text language plpgsql security definer set search_path='' as $$
declare t private.retest_assignments%rowtype; w private.defect_work_items%rowtype;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 select * into t from private.retest_assignments where id=p_retest_id and user_id=auth.uid() for update;
 if not found or t.status not in ('assigned','blocked') then raise exception 'Retest cannot be started from its current status' using errcode='P0001'; end if;
 select * into w from private.defect_work_items where id=t.work_item_id and user_id=auth.uid() for update;
 if w.status not in ('ready_for_retest','reopened','retesting') then raise exception 'Defect is not ready for retesting' using errcode='P0001'; end if;
 update private.retest_assignments set status='in_progress',updated_at=now() where id=t.id;
 update private.defect_work_items set status='retesting',updated_at=now() where id=w.id;
 update public.bug_reports set status='retesting' where id=w.report_id and user_id=auth.uid();
 insert into private.defect_activity_events(work_item_id,user_id,from_status,to_status,actor,note) values(w.id,auth.uid(),w.status,'retesting','learner','Learner started the assigned retest.');
 return 'in_progress';
end; $$;
revoke all on function public.qa_start_retest(uuid) from public,anon;
grant execute on function public.qa_start_retest(uuid) to authenticated;

create or replace function public.qa_submit_retest(p_retest_id uuid,p_result text,p_notes text,p_evidence_reference text default '')
returns text language plpgsql security definer set search_path='' as $$
declare t private.retest_assignments%rowtype; w private.defect_work_items%rowtype; old_state text; next_state text;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_result not in ('passed','failed','blocked') or length(trim(coalesce(p_notes,''))) not between 1 and 5000 or length(coalesce(p_evidence_reference,''))>1000 then raise exception 'Provide a valid retest result, notes, and evidence reference' using errcode='22023'; end if;
 select * into t from private.retest_assignments where id=p_retest_id and user_id=auth.uid() for update;
 if not found or t.status<>'in_progress' then raise exception 'Start the retest before recording a result' using errcode='P0002'; end if;
 select * into w from private.defect_work_items where id=t.work_item_id and user_id=auth.uid() for update;
 insert into private.retest_runs(retest_assignment_id,user_id,result,notes,evidence_reference) values(t.id,auth.uid(),p_result,trim(p_notes),coalesce(p_evidence_reference,''));
 if p_result='blocked' then
   update private.retest_assignments set status='blocked',updated_at=now() where id=t.id;
   update private.defect_work_items set status='ready_for_retest',updated_at=now() where id=w.id;
   update public.bug_reports set status='ready_for_retest' where id=w.report_id and user_id=auth.uid();
   insert into private.defect_activity_events(work_item_id,user_id,from_status,to_status,actor,note) values(w.id,auth.uid(),w.status,'ready_for_retest','learner','Retest blocked: '||left(trim(p_notes),800));
   return 'blocked';
 end if;
 old_state:=w.status; next_state:=case p_result when 'passed' then 'closed' else 'reopened' end;
 update private.defect_work_items set status=next_state,updated_at=now() where id=w.id;
 update private.retest_assignments set status=p_result,updated_at=now() where id=t.id;
 update public.bug_reports set status=next_state where id=w.report_id and user_id=auth.uid();
 insert into private.defect_activity_events(work_item_id,user_id,from_status,to_status,actor,note) values(w.id,auth.uid(),old_state,next_state,'learner','Retest result: '||p_result||'. '||left(trim(p_notes),800));
 return next_state;
end; $$;
revoke all on function public.qa_submit_retest(uuid,text,text,text) from public,anon;
grant execute on function public.qa_submit_retest(uuid,text,text,text) to authenticated;

create or replace function public.qa_get_regression_assignments()
returns table(id uuid,report_id uuid,title text,app_code text,module text,test_case_id uuid,test_case_title text,case_key text,status text,latest_result text,created_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 return query select a.id,w.report_id,a.title,a.app_code,a.module,a.test_case_id,c.title,c.case_key,a.status,
 (select rr.result from private.regression_runs rr where rr.assignment_id=a.id and rr.user_id=auth.uid() order by rr.created_at desc limit 1),a.created_at
 from private.regression_assignments a join private.defect_work_items w on w.id=a.work_item_id join public.bug_reports b on b.id=w.report_id and b.user_id=auth.uid() left join public.test_cases c on c.id=a.test_case_id and c.user_id=auth.uid()
 where a.user_id=auth.uid() order by a.created_at desc;
end; $$;
revoke all on function public.qa_get_regression_assignments() from public,anon;
grant execute on function public.qa_get_regression_assignments() to authenticated;

create or replace function public.qa_record_regression(p_assignment_id uuid,p_test_case_id uuid,p_result text,p_notes text,p_bug_report_id uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare a private.regression_assignments%rowtype; run_id uuid;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_result not in ('passed','failed','blocked','not_run') or length(coalesce(p_notes,''))>5000 or (p_result in ('passed','failed') and length(trim(coalesce(p_notes,'')))=0) then raise exception 'Invalid regression result' using errcode='22023'; end if;
 select * into a from private.regression_assignments where id=p_assignment_id and user_id=auth.uid() for update;
 if not found then raise exception 'Regression assignment not found' using errcode='P0002'; end if;
 if a.test_case_id is null and p_test_case_id is null then raise exception 'Select a test case for this module before recording an execution' using errcode='P0001'; end if;
 if coalesce(a.test_case_id,p_test_case_id) is distinct from p_test_case_id and p_test_case_id is not null then raise exception 'Test case does not match this regression assignment' using errcode='42501'; end if;
 if not exists(select 1 from public.test_cases c where c.id=coalesce(a.test_case_id,p_test_case_id) and c.user_id=auth.uid() and c.app_code=a.app_code and c.module=a.module) then raise exception 'Choose your own test case from the affected application module' using errcode='42501'; end if;
 if p_bug_report_id is not null and not exists(select 1 from public.bug_reports b where b.id=p_bug_report_id and b.user_id=auth.uid() and b.app_code=a.app_code) then raise exception 'Linked regression defect is not available' using errcode='42501'; end if;
 if a.test_case_id is null then update private.regression_assignments set test_case_id=p_test_case_id where id=a.id returning * into a; end if;
 insert into private.regression_runs(assignment_id,user_id,result,notes,bug_report_id) values(a.id,auth.uid(),p_result,coalesce(p_notes,''),p_bug_report_id) returning id into run_id;
 insert into public.test_executions(user_id,test_case_id,status,actual_result,bug_report_id)
 values(auth.uid(),coalesce(a.test_case_id,p_test_case_id),p_result,coalesce(p_notes,''),case when p_result='failed' then p_bug_report_id else null end);
 update private.regression_assignments set status=case when p_result='not_run' then status else 'completed' end,updated_at=now() where id=a.id;
 return run_id;
end; $$;
revoke all on function public.qa_record_regression(uuid,uuid,text,text,uuid) from public,anon;
grant execute on function public.qa_record_regression(uuid,uuid,text,text,uuid) to authenticated;

create or replace function public.qa_get_regression_history(p_assignment_id uuid)
returns table(result text,notes text,created_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from private.regression_assignments a where a.id=p_assignment_id and a.user_id=auth.uid()) then raise exception 'Regression assignment not found' using errcode='42501'; end if;
 return query select r.result,r.notes,r.created_at from private.regression_runs r where r.assignment_id=p_assignment_id and r.user_id=auth.uid() order by r.created_at desc;
end; $$;
revoke all on function public.qa_get_regression_history(uuid) from public,anon;
grant execute on function public.qa_get_regression_history(uuid) to authenticated;

create or replace function public.qa_get_release(p_release_id uuid)
returns table(id uuid,app_code text,release_version text,source_version text,created_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 return query select r.id,r.app_code,r.release_version,r.source_version,r.created_at
 from private.learner_app_releases r where r.id=p_release_id and r.user_id=auth.uid();
end; $$;
revoke all on function public.qa_get_release(uuid) from public,anon;
grant execute on function public.qa_get_release(uuid) to authenticated;

