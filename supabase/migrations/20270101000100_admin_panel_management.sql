-- BF-29: secure admin operations over existing BugForge data.
-- Provision roles through trusted Supabase Auth app_metadata, never user_metadata.

create table if not exists private.admin_audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  action text not null check (length(action) between 1 and 80),
  target_type text not null check (length(target_type) between 1 and 80),
  target_id text not null default '' check (length(target_id) <= 160),
  details jsonb not null default '{}'::jsonb check (pg_column_size(details) <= 8192),
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_events_created_idx on private.admin_audit_events(created_at desc);
alter table private.admin_audit_events enable row level security;
revoke all on table private.admin_audit_events from public, anon, authenticated;

create table if not exists private.leaderboard_moderation (
  user_id uuid primary key references auth.users(id) on delete cascade,
  excluded boolean not null default true,
  reason text not null check (length(trim(reason)) between 3 and 1000),
  changed_by uuid not null references auth.users(id) on delete restrict,
  updated_at timestamptz not null default now()
);
alter table private.leaderboard_moderation enable row level security;
revoke all on table private.leaderboard_moderation from public, anon, authenticated;

alter table private.learner_app_releases add column if not exists revoked_at timestamptz;

create or replace function private.qa_admin_assert()
returns void language plpgsql stable security invoker set search_path='' as $$
begin
  if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'role','') <> 'admin' then
    raise exception 'Administrator access required' using errcode='42501';
  end if;
end; $$;
revoke all on function private.qa_admin_assert() from public, anon;
grant execute on function private.qa_admin_assert() to authenticated;

create or replace function private.qa_admin_overview()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  perform private.qa_admin_assert();
  select jsonb_build_object(
    'learners',(select count(*) from auth.users),
    'reports',(select count(*) from public.bug_reports),
    'reports_pending',(select count(*) from public.bug_reports where validation_outcome in ('under_review','revision_required')),
    'verified_reports',(select count(*) from public.bug_reports where validation_outcome='verified'),
    'points_awarded',(select coalesce(sum(points),0) from private.bug_score_ledger),
    'active_defects',(select count(*) from private.defect_catalogue where active),
    'assignments_open',(select count(*) from public.assignments where status <> 'completed'),
    'releases',(select count(*) from private.learner_app_releases where revoked_at is null),
    'retests_open',(select count(*) from private.retest_assignments where status in ('assigned','in_progress','blocked'))
  ) into result;
  return result;
end; $$;

create or replace function private.qa_admin_learners(p_search text default '',p_limit integer default 100,p_offset integer default 0)
returns table(user_id uuid,email text,full_name text,role text,created_at timestamptz,last_sign_in_at timestamptz,report_count bigint,verified_count bigint,pending_count bigint,points bigint,assignment_count bigint,open_assignments bigint,release_count bigint)
language plpgsql stable security definer set search_path='' as $$
begin
  perform private.qa_admin_assert();
  return query
  select u.id,u.email,coalesce(nullif(trim(p.full_name),''),'QA learner'),coalesce(u.raw_app_meta_data->>'role','learner'),u.created_at,u.last_sign_in_at,
    coalesce(b.total,0),coalesce(b.verified,0),coalesce(b.pending,0),coalesce(l.points,0),coalesce(a.total,0),coalesce(a.open_count,0),coalesce(r.total,0)
  from auth.users u left join public.profiles p on p.id=u.id
  left join lateral (select count(*) total,count(*) filter(where validation_outcome='verified') verified,count(*) filter(where validation_outcome in ('under_review','revision_required')) pending from public.bug_reports where user_id=u.id) b on true
  left join lateral (select coalesce(sum(points),0)::bigint points from private.bug_score_ledger where user_id=u.id) l on true
  left join lateral (select count(*) total,count(*) filter(where status <> 'completed') open_count from public.assignments where user_id=u.id) a on true
  left join lateral (select count(*) total from private.learner_app_releases where user_id=u.id) r on true
  where coalesce(p_search,'')='' or u.email ilike '%'||left(p_search,160)||'%' or p.full_name ilike '%'||left(p_search,160)||'%'
  order by u.created_at desc limit least(greatest(coalesce(p_limit,100),1),200) offset greatest(coalesce(p_offset,0),0);
end; $$;

create or replace function private.qa_admin_review_queue(p_outcome text default null,p_limit integer default 100)
returns table(id uuid,user_id uuid,email text,full_name text,title text,app_code text,app_version text,module text,category text,severity text,priority text,preconditions text,steps_to_reproduce text,expected_result text,actual_result text,additional_notes text,validation_outcome text,created_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
  perform private.qa_admin_assert();
  if p_outcome is not null and p_outcome not in ('under_review','revision_required') then raise exception 'Invalid review filter' using errcode='22023'; end if;
  return query select b.id,b.user_id,u.email,coalesce(nullif(trim(p.full_name),''),'QA learner'),b.title,b.app_code,b.app_version,b.module,b.category,b.severity,b.priority,b.preconditions,b.steps_to_reproduce,b.expected_result,b.actual_result,b.additional_notes,b.validation_outcome,b.created_at
  from public.bug_reports b join auth.users u on u.id=b.user_id left join public.profiles p on p.id=b.user_id
  where b.validation_outcome in ('under_review','revision_required') and (p_outcome is null or b.validation_outcome=p_outcome)
  order by b.created_at asc limit least(greatest(coalesce(p_limit,100),1),200);
end; $$;

create or replace function private.qa_admin_review_report(p_report_id uuid,p_outcome text,p_defect_id text default null,p_note text default '')
returns jsonb language plpgsql security definer set search_path='' as $$
declare b public.bug_reports%rowtype; d private.defect_catalogue%rowtype; earned integer:=0; duplicate_id uuid; final_outcome text:=p_outcome;
begin
  perform private.qa_admin_assert();
  if p_outcome is null or p_outcome not in ('verified','revision_required','rejected') or length(coalesce(p_note,''))>1000 then raise exception 'Invalid review decision' using errcode='22023'; end if;
  select * into b from public.bug_reports where id=p_report_id and validation_outcome in ('under_review','revision_required') for update;
  if not found then raise exception 'Reviewable report not found' using errcode='P0002'; end if;
  if p_outcome='verified' then
    if p_defect_id is null then raise exception 'Choose a matching catalogue defect to verify this report' using errcode='22023'; end if;
    select * into d from private.defect_catalogue c where c.defect_id=p_defect_id and c.active and c.app_code=b.app_code and c.app_version=b.app_version;
    if not found then raise exception 'Selected defect does not match this report application and version' using errcode='22023'; end if;
    perform pg_advisory_xact_lock(hashtextextended(b.user_id::text||':'||d.defect_id||':'||d.challenge_id,0));
    select l.report_id into duplicate_id from private.bug_score_ledger l where l.user_id=b.user_id and l.defect_id=d.defect_id and l.challenge_id=d.challenge_id;
    if duplicate_id is not null then
      final_outcome:='duplicate';
    else
      select s.points into earned from private.scoring_rules s where s.severity=d.severity;
      insert into private.bug_score_ledger(report_id,user_id,defect_id,challenge_id,app_code,severity,points)
      values(b.id,b.user_id,d.defect_id,d.challenge_id,b.app_code,d.severity,earned)
      on conflict(user_id,defect_id,challenge_id) do nothing;
      if not found then
        select l.report_id into duplicate_id from private.bug_score_ledger l where l.user_id=b.user_id and l.defect_id=d.defect_id and l.challenge_id=d.challenge_id;
        final_outcome:='duplicate'; earned:=0;
      end if;
    end if;
  else
    earned:=0;
  end if;
  update public.bug_reports set validation_outcome=final_outcome,status=case final_outcome when 'verified' then 'accepted' else final_outcome end,
    points_awarded=case when final_outcome='verified' then earned else 0 end,duplicate_of=case when final_outcome='duplicate' then duplicate_id else null end,validated_at=now(),updated_at=now()
  where id=b.id;
  insert into private.admin_audit_events(actor_user_id,action,target_type,target_id,details)
  values(auth.uid(),'review_bug_report','bug_report',b.id::text,jsonb_build_object('outcome',final_outcome,'defect_id',case when final_outcome='verified' then p_defect_id else null end,'note',left(coalesce(p_note,''),1000)));
  return jsonb_build_object('outcome',final_outcome,'points_awarded',case when final_outcome='verified' then earned else 0 end,'duplicate_of',duplicate_id);
end; $$;

create or replace function private.qa_admin_catalogue()
returns table(defect_id text,challenge_id text,app_code text,app_version text,module text,title text,description text,expected_behavior text,actual_behavior text,reproduction_conditions text,severity text,category text,points integer,match_terms text[],min_match_terms integer,active boolean)
language plpgsql stable security definer set search_path='' as $$
begin
  perform private.qa_admin_assert();
  return query select c.defect_id,c.challenge_id,c.app_code,c.app_version,c.module,c.title,c.description,c.expected_behavior,c.actual_behavior,c.reproduction_conditions,c.severity,c.category,s.points,c.match_terms,c.min_match_terms,c.active
  from private.defect_catalogue c join private.scoring_rules s using(severity) order by c.app_code,c.defect_id;
end; $$;

create or replace function private.qa_admin_save_defect(p_defect_id text,p_challenge_id text,p_app_code text,p_app_version text,p_module text,p_title text,p_description text,p_expected text,p_actual text,p_reproduction text,p_severity text,p_category text,p_match_terms text[],p_min_match_terms integer,p_active boolean)
returns text language plpgsql security definer set search_path='' as $$
declare points_value integer; terms text[];
begin
  perform private.qa_admin_assert();
  if p_defect_id is null or p_app_code is null or p_defect_id !~ '^(SF|TD|FD)-[0-9]{3}$' or p_app_code not in ('shopflow','tripdesk','findesk') or (p_app_code='shopflow' and p_defect_id not like 'SF-%') or (p_app_code='tripdesk' and p_defect_id not like 'TD-%') or (p_app_code='findesk' and p_defect_id not like 'FD-%') then raise exception 'Invalid application or defect ID' using errcode='22023'; end if;
  if length(trim(coalesce(p_challenge_id,''))) not between 1 and 80 or length(trim(coalesce(p_app_version,''))) not between 1 and 32 or length(trim(coalesce(p_module,''))) not between 1 and 100 or length(trim(coalesce(p_title,''))) not between 5 and 160 then raise exception 'Defect identity and title fields are invalid' using errcode='22023'; end if;
  if length(coalesce(p_description,'')) not between 1 and 5000 or length(coalesce(p_expected,'')) not between 1 and 5000 or length(coalesce(p_actual,'')) not between 1 and 5000 or length(coalesce(p_reproduction,'')) not between 1 and 5000 or length(trim(coalesce(p_category,''))) not between 1 and 80 then raise exception 'Defect description fields are invalid' using errcode='22023'; end if;
  select points into points_value from private.scoring_rules where severity=p_severity;
  if points_value is null then raise exception 'Unknown scoring severity' using errcode='22023'; end if;
  select array_agg(trim(term)) into terms from unnest(coalesce(p_match_terms,'{}'::text[])) as input_terms(term) where length(trim(term)) between 1 and 100;
  if coalesce(cardinality(terms),0)=0 or p_min_match_terms is null or p_min_match_terms not between 1 and cardinality(terms) then raise exception 'Add match terms and a valid minimum count' using errcode='22023'; end if;
  insert into private.defect_catalogue(defect_id,challenge_id,app_code,app_version,module,title,description,expected_behavior,actual_behavior,reproduction_conditions,severity,category,points,match_terms,min_match_terms,active)
  values(p_defect_id,p_challenge_id,p_app_code,p_app_version,p_module,trim(p_title),trim(p_description),trim(p_expected),trim(p_actual),trim(p_reproduction),p_severity,trim(p_category),points_value,terms,p_min_match_terms,coalesce(p_active,true))
  on conflict(defect_id) do update set challenge_id=excluded.challenge_id,app_code=excluded.app_code,app_version=excluded.app_version,module=excluded.module,title=excluded.title,description=excluded.description,expected_behavior=excluded.expected_behavior,actual_behavior=excluded.actual_behavior,reproduction_conditions=excluded.reproduction_conditions,severity=excluded.severity,category=excluded.category,points=excluded.points,match_terms=excluded.match_terms,min_match_terms=excluded.min_match_terms,active=excluded.active;
  insert into private.admin_audit_events(actor_user_id,action,target_type,target_id,details) values(auth.uid(),'save_defect_catalogue_entry','defect_catalogue',p_defect_id,jsonb_build_object('app_code',p_app_code,'severity',p_severity,'active',coalesce(p_active,true)));
  return p_defect_id;
end; $$;

create or replace function private.qa_admin_assignments()
returns table(id uuid,user_id uuid,email text,full_name text,title text,app_code text,status text,target_at timestamptz,created_at timestamptz,template_id text)
language plpgsql stable security definer set search_path='' as $$
begin
  perform private.qa_admin_assert();
  return query select a.id,a.user_id,u.email,coalesce(nullif(trim(p.full_name),''),'QA learner'),a.title,a.app_code,a.status,a.target_at,a.created_at,a.template_id
  from public.assignments a join auth.users u on u.id=a.user_id left join public.profiles p on p.id=a.user_id order by a.created_at desc limit 300;
end; $$;

create or replace function private.qa_admin_templates()
returns table(id text,title text,app_code text,app_version text,difficulty text,category text,active boolean)
language plpgsql stable security definer set search_path='' as $$
begin
  perform private.qa_admin_assert();
  return query select t.id,t.title,t.app_code,t.app_version,t.difficulty,t.category,t.active from public.assignment_templates t order by t.sort_order,t.title;
end; $$;

create or replace function private.qa_admin_assign_template(p_user_id uuid,p_template_id text,p_target_at timestamptz default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare t public.assignment_templates%rowtype; assignment_id uuid;
begin
  perform private.qa_admin_assert();
  if p_user_id is null or not exists(select 1 from auth.users where id=p_user_id) then raise exception 'Learner not found' using errcode='P0002'; end if;
  select * into t from public.assignment_templates where id=p_template_id and active;
  if not found then raise exception 'Active assignment template not found' using errcode='P0002'; end if;
  insert into public.assignments(user_id,template_id,title,description,app_code,app_version,difficulty,category,objectives,instructions,deliverables,estimated_minutes,status,target_at)
  values(p_user_id,t.id,t.title,t.description,t.app_code,t.app_version,t.difficulty,t.category,t.objectives,t.instructions,t.deliverables,t.estimated_minutes,'assigned',p_target_at)
  returning id into assignment_id;
  insert into private.admin_audit_events(actor_user_id,action,target_type,target_id,details) values(auth.uid(),'assign_qa_work','learner',p_user_id::text,jsonb_build_object('assignment_id',assignment_id,'template_id',t.id));
  return assignment_id;
end; $$;

create or replace function private.qa_admin_set_template_active(p_template_id text,p_active boolean)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  perform private.qa_admin_assert();
  if p_template_id is null or p_active is null then raise exception 'Template and availability are required' using errcode='22023'; end if;
  update public.assignment_templates set active=p_active where id=p_template_id;
  if not found then raise exception 'Assignment template not found' using errcode='P0002'; end if;
  insert into private.admin_audit_events(actor_user_id,action,target_type,target_id,details) values(auth.uid(),'set_assignment_template_active','assignment_template',p_template_id,jsonb_build_object('active',p_active));
  return true;
end; $$;

create or replace function private.qa_admin_releases()
returns table(id uuid,user_id uuid,email text,full_name text,app_code text,source_version text,release_version text,fix_count integer,based_on_report_id uuid,report_title text,workflow_status text,retest_status text,created_at timestamptz,revoked_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
  perform private.qa_admin_assert();
  return query select r.id,r.user_id,u.email,coalesce(nullif(trim(p.full_name),''),'QA learner'),r.app_code,r.source_version,r.release_version,cardinality(r.fixed_defect_ids),r.based_on_report_id,b.title,w.status,t.status,r.created_at,r.revoked_at
  from private.learner_app_releases r join auth.users u on u.id=r.user_id left join public.profiles p on p.id=r.user_id left join public.bug_reports b on b.id=r.based_on_report_id left join private.defect_work_items w on w.report_id=r.based_on_report_id left join private.retest_assignments t on t.release_id=r.id
  order by r.created_at desc limit 300;
end; $$;

create or replace function private.qa_admin_revoke_release(p_release_id uuid,p_reason text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  perform private.qa_admin_assert();
  if length(trim(coalesce(p_reason,''))) not between 3 and 1000 then raise exception 'A release revocation reason is required' using errcode='22023'; end if;
  update private.learner_app_releases set revoked_at=coalesce(revoked_at,now()) where id=p_release_id;
  if not found then raise exception 'Release not found' using errcode='P0002'; end if;
  insert into private.admin_audit_events(actor_user_id,action,target_type,target_id,details) values(auth.uid(),'revoke_release','release',p_release_id::text,jsonb_build_object('reason',left(trim(p_reason),1000)));
  return true;
end; $$;

create or replace function private.qa_admin_scoring_rules()
returns table(severity text,points integer) language plpgsql stable security definer set search_path='' as $$
begin
  perform private.qa_admin_assert();
  return query select s.severity,s.points from private.scoring_rules s order by case s.severity when 'critical' then 1 when 'high' then 2 when 'medium' then 3 else 4 end;
end; $$;

create or replace function private.qa_admin_set_scoring_rule(p_severity text,p_points integer)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  perform private.qa_admin_assert();
  if p_points is null or p_points not between 1 and 100 then raise exception 'Points must be between 1 and 100' using errcode='22023'; end if;
  update private.scoring_rules set points=p_points where severity=p_severity;
  if not found then raise exception 'Scoring rule not found' using errcode='P0002'; end if;
  update private.defect_catalogue set points=p_points where severity=p_severity;
  insert into private.admin_audit_events(actor_user_id,action,target_type,target_id,details) values(auth.uid(),'update_scoring_rule','scoring_rule',p_severity,jsonb_build_object('points',p_points));
  return true;
end; $$;

create or replace function private.qa_admin_leaderboard(p_limit integer default 100)
returns table(user_id uuid,email text,full_name text,total_points bigint,verified_bugs bigint,excluded boolean,moderation_reason text)
language plpgsql stable security definer set search_path='' as $$
begin
  perform private.qa_admin_assert();
  return query select l.user_id,u.email,coalesce(nullif(trim(p.full_name),''),'QA learner'),sum(l.points)::bigint,count(*)::bigint,coalesce(m.excluded,false),m.reason
  from private.bug_score_ledger l join auth.users u on u.id=l.user_id left join public.profiles p on p.id=l.user_id left join private.leaderboard_moderation m on m.user_id=l.user_id
  group by l.user_id,u.email,p.full_name,m.excluded,m.reason order by sum(l.points) desc,lower(coalesce(p.full_name,'')),l.user_id limit least(greatest(coalesce(p_limit,100),1),200);
end; $$;

create or replace function private.qa_admin_moderate_leaderboard(p_user_id uuid,p_excluded boolean,p_reason text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  perform private.qa_admin_assert();
  if p_user_id is null or p_excluded is null or not exists(select 1 from auth.users where id=p_user_id) or length(trim(coalesce(p_reason,''))) not between 3 and 1000 then raise exception 'Learner, visibility and moderation reason are required' using errcode='22023'; end if;
  if p_excluded then
    insert into private.leaderboard_moderation(user_id,excluded,reason,changed_by) values(p_user_id,true,trim(p_reason),auth.uid())
    on conflict(user_id) do update set excluded=true,reason=excluded.reason,changed_by=excluded.changed_by,updated_at=now();
  else
    delete from private.leaderboard_moderation where user_id=p_user_id;
  end if;
  insert into private.admin_audit_events(actor_user_id,action,target_type,target_id,details) values(auth.uid(),'moderate_leaderboard','learner',p_user_id::text,jsonb_build_object('excluded',p_excluded,'reason',left(trim(p_reason),1000)));
  return true;
end; $$;

create or replace function private.qa_admin_set_user_role(p_user_id uuid,p_role text)
returns boolean language plpgsql security definer set search_path='' as $$
declare metadata jsonb; old_role text;
begin
  perform private.qa_admin_assert();
  if p_user_id is null or p_user_id=auth.uid() then raise exception 'Choose another user; administrators cannot change their own role here' using errcode='42501'; end if;
  if p_role is null or p_role not in ('admin','qa_reviewer','learner') or not exists(select 1 from auth.users where id=p_user_id) then raise exception 'Invalid user or role' using errcode='22023'; end if;
  select raw_app_meta_data,raw_app_meta_data->>'role' into metadata,old_role from auth.users where id=p_user_id for update;
  if p_role='learner' then metadata:=coalesce(metadata,'{}'::jsonb)-'role'; else metadata:=jsonb_set(coalesce(metadata,'{}'::jsonb),'{role}',to_jsonb(p_role),true); end if;
  update auth.users set raw_app_meta_data=metadata where id=p_user_id;
  insert into private.admin_audit_events(actor_user_id,action,target_type,target_id,details) values(auth.uid(),'change_user_role','learner',p_user_id::text,jsonb_build_object('from',coalesce(old_role,'learner'),'to',p_role));
  return true;
end; $$;

create or replace function private.qa_admin_audit(p_limit integer default 100)
returns table(id uuid,actor_user_id uuid,actor_email text,action text,target_type text,target_id text,details jsonb,created_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
  perform private.qa_admin_assert();
  return query select a.id,a.actor_user_id,u.email,a.action,a.target_type,a.target_id,a.details,a.created_at from private.admin_audit_events a join auth.users u on u.id=a.actor_user_id order by a.created_at desc limit least(greatest(coalesce(p_limit,100),1),200);
end; $$;

-- Extend the existing release handoff to prevent new grants for revoked releases.
create or replace function public.qa_issue_release_handoff(p_release_id uuid)
returns table(handoff text,app_code text)
language plpgsql security definer set search_path='' as $$
declare r private.learner_app_releases%rowtype; token text;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select * into r from private.learner_app_releases x where x.id=p_release_id and x.user_id=auth.uid() and x.revoked_at is null
    and exists(select 1 from private.defect_work_items w where w.report_id=x.based_on_report_id and w.user_id=auth.uid() and w.app_code=x.app_code)
  for share;
  if not found then raise exception 'Release is not assigned or has been revoked' using errcode='42501'; end if;
  token:=encode(extensions.gen_random_bytes(32),'hex');
  insert into private.release_handoffs(token_hash,release_id,user_id,app_code,expires_at) values(encode(extensions.digest(convert_to(token,'UTF8'),'sha256'),'hex'),r.id,auth.uid(),r.app_code,now()+interval '90 seconds');
  return query select token,r.app_code;
end; $$;
revoke all on function public.qa_issue_release_handoff(uuid) from public,anon;
grant execute on function public.qa_issue_release_handoff(uuid) to authenticated;

-- Public-schema RPC wrappers are invoker functions; private implementations perform authorization.
grant usage on schema private to authenticated;

create or replace function public.qa_admin_overview() returns jsonb language sql security invoker set search_path='' as $$ select private.qa_admin_overview() $$;
create or replace function public.qa_admin_learners(p_search text default '',p_limit integer default 100,p_offset integer default 0) returns table(user_id uuid,email text,full_name text,role text,created_at timestamptz,last_sign_in_at timestamptz,report_count bigint,verified_count bigint,pending_count bigint,points bigint,assignment_count bigint,open_assignments bigint,release_count bigint) language sql security invoker set search_path='' as $$ select * from private.qa_admin_learners(p_search,p_limit,p_offset) $$;
create or replace function public.qa_admin_review_queue(p_outcome text default null,p_limit integer default 100) returns table(id uuid,user_id uuid,email text,full_name text,title text,app_code text,app_version text,module text,category text,severity text,priority text,preconditions text,steps_to_reproduce text,expected_result text,actual_result text,additional_notes text,validation_outcome text,created_at timestamptz) language sql security invoker set search_path='' as $$ select * from private.qa_admin_review_queue(p_outcome,p_limit) $$;
create or replace function public.qa_admin_review_report(p_report_id uuid,p_outcome text,p_defect_id text default null,p_note text default '') returns jsonb language sql security invoker set search_path='' as $$ select private.qa_admin_review_report(p_report_id,p_outcome,p_defect_id,p_note) $$;
create or replace function public.qa_admin_catalogue() returns table(defect_id text,challenge_id text,app_code text,app_version text,module text,title text,description text,expected_behavior text,actual_behavior text,reproduction_conditions text,severity text,category text,points integer,match_terms text[],min_match_terms integer,active boolean) language sql security invoker set search_path='' as $$ select * from private.qa_admin_catalogue() $$;
create or replace function public.qa_admin_save_defect(p_defect_id text,p_challenge_id text,p_app_code text,p_app_version text,p_module text,p_title text,p_description text,p_expected text,p_actual text,p_reproduction text,p_severity text,p_category text,p_match_terms text[],p_min_match_terms integer,p_active boolean) returns text language sql security invoker set search_path='' as $$ select private.qa_admin_save_defect(p_defect_id,p_challenge_id,p_app_code,p_app_version,p_module,p_title,p_description,p_expected,p_actual,p_reproduction,p_severity,p_category,p_match_terms,p_min_match_terms,p_active) $$;
create or replace function public.qa_admin_assignments() returns table(id uuid,user_id uuid,email text,full_name text,title text,app_code text,status text,target_at timestamptz,created_at timestamptz,template_id text) language sql security invoker set search_path='' as $$ select * from private.qa_admin_assignments() $$;
create or replace function public.qa_admin_templates() returns table(id text,title text,app_code text,app_version text,difficulty text,category text,active boolean) language sql security invoker set search_path='' as $$ select * from private.qa_admin_templates() $$;
create or replace function public.qa_admin_assign_template(p_user_id uuid,p_template_id text,p_target_at timestamptz default null) returns uuid language sql security invoker set search_path='' as $$ select private.qa_admin_assign_template(p_user_id,p_template_id,p_target_at) $$;
create or replace function public.qa_admin_set_template_active(p_template_id text,p_active boolean) returns boolean language sql security invoker set search_path='' as $$ select private.qa_admin_set_template_active(p_template_id,p_active) $$;
create or replace function public.qa_admin_releases() returns table(id uuid,user_id uuid,email text,full_name text,app_code text,source_version text,release_version text,fix_count integer,based_on_report_id uuid,report_title text,workflow_status text,retest_status text,created_at timestamptz,revoked_at timestamptz) language sql security invoker set search_path='' as $$ select * from private.qa_admin_releases() $$;
create or replace function public.qa_admin_revoke_release(p_release_id uuid,p_reason text) returns boolean language sql security invoker set search_path='' as $$ select private.qa_admin_revoke_release(p_release_id,p_reason) $$;
create or replace function public.qa_admin_scoring_rules() returns table(severity text,points integer) language sql security invoker set search_path='' as $$ select * from private.qa_admin_scoring_rules() $$;
create or replace function public.qa_admin_set_scoring_rule(p_severity text,p_points integer) returns boolean language sql security invoker set search_path='' as $$ select private.qa_admin_set_scoring_rule(p_severity,p_points) $$;
create or replace function public.qa_admin_leaderboard(p_limit integer default 100) returns table(user_id uuid,email text,full_name text,total_points bigint,verified_bugs bigint,excluded boolean,moderation_reason text) language sql security invoker set search_path='' as $$ select * from private.qa_admin_leaderboard(p_limit) $$;
create or replace function public.qa_admin_moderate_leaderboard(p_user_id uuid,p_excluded boolean,p_reason text) returns boolean language sql security invoker set search_path='' as $$ select private.qa_admin_moderate_leaderboard(p_user_id,p_excluded,p_reason) $$;
create or replace function public.qa_admin_set_user_role(p_user_id uuid,p_role text) returns boolean language sql security invoker set search_path='' as $$ select private.qa_admin_set_user_role(p_user_id,p_role) $$;
create or replace function public.qa_admin_audit(p_limit integer default 100) returns table(id uuid,actor_user_id uuid,actor_email text,action text,target_type text,target_id text,details jsonb,created_at timestamptz) language sql security invoker set search_path='' as $$ select * from private.qa_admin_audit(p_limit) $$;

revoke all on function private.qa_admin_overview() from public,anon,authenticated;
revoke all on function private.qa_admin_learners(text,integer,integer) from public,anon,authenticated;
revoke all on function private.qa_admin_review_queue(text,integer) from public,anon,authenticated;
revoke all on function private.qa_admin_review_report(uuid,text,text,text) from public,anon,authenticated;
revoke all on function private.qa_admin_catalogue() from public,anon,authenticated;
revoke all on function private.qa_admin_save_defect(text,text,text,text,text,text,text,text,text,text,text,text,text[],integer,boolean) from public,anon,authenticated;
revoke all on function private.qa_admin_assignments() from public,anon,authenticated;
revoke all on function private.qa_admin_templates() from public,anon,authenticated;
revoke all on function private.qa_admin_assign_template(uuid,text,timestamptz) from public,anon,authenticated;
revoke all on function private.qa_admin_set_template_active(text,boolean) from public,anon,authenticated;
revoke all on function private.qa_admin_releases() from public,anon,authenticated;
revoke all on function private.qa_admin_revoke_release(uuid,text) from public,anon,authenticated;
revoke all on function private.qa_admin_scoring_rules() from public,anon,authenticated;
revoke all on function private.qa_admin_set_scoring_rule(text,integer) from public,anon,authenticated;
revoke all on function private.qa_admin_leaderboard(integer) from public,anon,authenticated;
revoke all on function private.qa_admin_moderate_leaderboard(uuid,boolean,text) from public,anon,authenticated;
revoke all on function private.qa_admin_set_user_role(uuid,text) from public,anon,authenticated;
revoke all on function private.qa_admin_audit(integer) from public,anon,authenticated;
grant execute on function private.qa_admin_overview() to authenticated;
grant execute on function private.qa_admin_learners(text,integer,integer) to authenticated;
grant execute on function private.qa_admin_review_queue(text,integer) to authenticated;
grant execute on function private.qa_admin_review_report(uuid,text,text,text) to authenticated;
grant execute on function private.qa_admin_catalogue() to authenticated;
grant execute on function private.qa_admin_save_defect(text,text,text,text,text,text,text,text,text,text,text,text,text[],integer,boolean) to authenticated;
grant execute on function private.qa_admin_assignments() to authenticated;
grant execute on function private.qa_admin_templates() to authenticated;
grant execute on function private.qa_admin_assign_template(uuid,text,timestamptz) to authenticated;
grant execute on function private.qa_admin_set_template_active(text,boolean) to authenticated;
grant execute on function private.qa_admin_releases() to authenticated;
grant execute on function private.qa_admin_revoke_release(uuid,text) to authenticated;
grant execute on function private.qa_admin_scoring_rules() to authenticated;
grant execute on function private.qa_admin_set_scoring_rule(text,integer) to authenticated;
grant execute on function private.qa_admin_leaderboard(integer) to authenticated;
grant execute on function private.qa_admin_moderate_leaderboard(uuid,boolean,text) to authenticated;
grant execute on function private.qa_admin_set_user_role(uuid,text) to authenticated;
grant execute on function private.qa_admin_audit(integer) to authenticated;
revoke all on function public.qa_admin_overview() from public,anon;
revoke all on function public.qa_admin_learners(text,integer,integer) from public,anon;
revoke all on function public.qa_admin_review_queue(text,integer) from public,anon;
revoke all on function public.qa_admin_review_report(uuid,text,text,text) from public,anon;
revoke all on function public.qa_admin_catalogue() from public,anon;
revoke all on function public.qa_admin_save_defect(text,text,text,text,text,text,text,text,text,text,text,text,text[],integer,boolean) from public,anon;
revoke all on function public.qa_admin_assignments() from public,anon;
revoke all on function public.qa_admin_templates() from public,anon;
revoke all on function public.qa_admin_assign_template(uuid,text,timestamptz) from public,anon;
revoke all on function public.qa_admin_set_template_active(text,boolean) from public,anon;
revoke all on function public.qa_admin_releases() from public,anon;
revoke all on function public.qa_admin_revoke_release(uuid,text) from public,anon;
revoke all on function public.qa_admin_scoring_rules() from public,anon;
revoke all on function public.qa_admin_set_scoring_rule(text,integer) from public,anon;
revoke all on function public.qa_admin_leaderboard(integer) from public,anon;
revoke all on function public.qa_admin_moderate_leaderboard(uuid,boolean,text) from public,anon;
revoke all on function public.qa_admin_set_user_role(uuid,text) from public,anon;
revoke all on function public.qa_admin_audit(integer) from public,anon;
grant execute on function public.qa_admin_overview() to authenticated;
grant execute on function public.qa_admin_learners(text,integer,integer) to authenticated;
grant execute on function public.qa_admin_review_queue(text,integer) to authenticated;
grant execute on function public.qa_admin_review_report(uuid,text,text,text) to authenticated;
grant execute on function public.qa_admin_catalogue() to authenticated;
grant execute on function public.qa_admin_save_defect(text,text,text,text,text,text,text,text,text,text,text,text,text[],integer,boolean) to authenticated;
grant execute on function public.qa_admin_assignments() to authenticated;
grant execute on function public.qa_admin_templates() to authenticated;
grant execute on function public.qa_admin_assign_template(uuid,text,timestamptz) to authenticated;
grant execute on function public.qa_admin_set_template_active(text,boolean) to authenticated;
grant execute on function public.qa_admin_releases() to authenticated;
grant execute on function public.qa_admin_revoke_release(uuid,text) to authenticated;
grant execute on function public.qa_admin_scoring_rules() to authenticated;
grant execute on function public.qa_admin_set_scoring_rule(text,integer) to authenticated;
grant execute on function public.qa_admin_leaderboard(integer) to authenticated;
grant execute on function public.qa_admin_moderate_leaderboard(uuid,boolean,text) to authenticated;
grant execute on function public.qa_admin_set_user_role(uuid,text) to authenticated;
grant execute on function public.qa_admin_audit(integer) to authenticated;

-- Existing leaderboard and self-ranking APIs honor admin moderation; ledger values are never edited.
create or replace function public.qa_get_leaderboard(p_period text default 'all',p_app_code text default null,p_limit integer default 50)
returns table(user_id uuid,full_name text,avatar_url text,total_points bigint,verified_bugs bigint,user_rank bigint)
language plpgsql stable security definer set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_period not in ('all','weekly','monthly') or (p_app_code is not null and p_app_code not in ('shopflow','tripdesk','findesk')) then raise exception 'Invalid leaderboard filter' using errcode='22023'; end if;
  return query with totals as (
    select l.user_id,sum(l.points)::bigint points,count(*)::bigint bugs from private.bug_score_ledger l
    left join private.leaderboard_moderation m on m.user_id=l.user_id and m.excluded
    where m.user_id is null and (p_app_code is null or l.app_code=p_app_code)
      and (p_period='all' or (p_period='weekly' and l.awarded_at>=date_trunc('week',now())) or (p_period='monthly' and l.awarded_at>=date_trunc('month',now())))
    group by l.user_id
  ), ranked as (select t.*,dense_rank() over(order by t.points desc) rank from totals t)
  select x.user_id,coalesce(nullif(trim(p.full_name),''),'BugForge learner'),p.avatar_url,x.points,x.bugs,x.rank from ranked x join public.profiles p on p.id=x.user_id
  order by x.points desc,lower(p.full_name),x.user_id limit least(greatest(coalesce(p_limit,50),1),100);
end; $$;
revoke all on function public.qa_get_leaderboard(text,text,integer) from public,anon;
grant execute on function public.qa_get_leaderboard(text,text,integer) to authenticated;

create or replace function public.qa_get_my_stats(p_period text default 'all',p_app_code text default null)
returns table(total_points bigint,verified_bugs bigint,duplicate_submissions bigint,reports_under_review bigint,revision_required bigint,user_rank bigint)
language plpgsql stable security definer set search_path='' as $$
declare period_start timestamptz; is_excluded boolean;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_period not in ('all','weekly','monthly') or (p_app_code is not null and p_app_code not in ('shopflow','tripdesk','findesk')) then raise exception 'Invalid stats filter' using errcode='22023'; end if;
  period_start:=case p_period when 'weekly' then date_trunc('week',now()) when 'monthly' then date_trunc('month',now()) else '-infinity'::timestamptz end;
  select coalesce(m.excluded,false) into is_excluded from private.leaderboard_moderation m where m.user_id=auth.uid();
  return query with totals as (
    select l.user_id,sum(l.points)::bigint points from private.bug_score_ledger l left join private.leaderboard_moderation m on m.user_id=l.user_id and m.excluded
    where m.user_id is null and (p_app_code is null or l.app_code=p_app_code) and l.awarded_at>=period_start group by l.user_id
  ), me as (
    select coalesce(sum(l.points),0)::bigint points,count(*)::bigint bugs from private.bug_score_ledger l where l.user_id=auth.uid() and (p_app_code is null or l.app_code=p_app_code) and l.awarded_at>=period_start
  ), reports as (
    select count(*) filter(where b.validation_outcome='duplicate')::bigint dups,count(*) filter(where b.validation_outcome='under_review')::bigint reviews,count(*) filter(where b.validation_outcome='revision_required')::bigint revisions
    from public.bug_reports b where b.user_id=auth.uid() and (p_app_code is null or b.app_code=p_app_code)
  ), ranks as (select user_id,dense_rank() over(order by points desc) rank from totals)
  select me.points,me.bugs,reports.dups,reports.reviews,reports.revisions,case when coalesce(is_excluded,false) then 0 else coalesce(ranks.rank,0) end from me cross join reports left join ranks on ranks.user_id=auth.uid();
end; $$;
revoke all on function public.qa_get_my_stats(text,text) from public,anon;
grant execute on function public.qa_get_my_stats(text,text) to authenticated;
