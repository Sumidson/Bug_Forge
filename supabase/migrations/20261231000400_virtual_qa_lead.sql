-- Virtual QA Lead: owner-scoped assignments, conversations, feedback, and usage limits.
create table if not exists public.assignment_templates (
  id text primary key,
  title text not null check (length(trim(title)) between 5 and 160),
  description text not null check (length(trim(description)) between 1 and 3000),
  app_code text not null check (app_code in ('shopflow','tripdesk','findesk')),
  app_version text not null default '1.0.0',
  difficulty text not null check (difficulty in ('beginner','intermediate','advanced')),
  category text not null check (category in ('exploratory','functional','ui','api','boundary','negative','accessibility','test_case','bug_report','retest','regression')),
  objectives text[] not null default '{}',
  instructions text[] not null default '{}',
  deliverables text[] not null default '{}',
  estimated_minutes integer not null check (estimated_minutes between 5 and 600),
  sort_order integer not null unique,
  active boolean not null default true
);
alter table public.assignment_templates enable row level security;
revoke all on table public.assignment_templates from anon,authenticated;
grant select on table public.assignment_templates to authenticated;
drop policy if exists assignment_templates_read_active on public.assignment_templates;
create policy assignment_templates_read_active on public.assignment_templates for select to authenticated using(active);

insert into public.assignment_templates(id,title,description,app_code,difficulty,category,objectives,instructions,deliverables,estimated_minutes,sort_order) values
('shopflow-search','Explore ShopFlow search','Exercise search with ordinary, empty, and unusual terms, then describe the observed behavior.','shopflow','beginner','exploratory',array['Explore product search','Capture repeatable evidence'],array['Open ShopFlow','Try valid, empty, and unusual terms','Compare expected and observed results'],array['One test case and any genuine defect report'],25,10),
('tripdesk-filters','Check TripDesk search filters','Test flight search filters with valid and boundary inputs.','tripdesk','beginner','boundary',array['Exercise filter boundaries','Check invalid inputs'],array['Open TripDesk','Try valid and invalid dates and passenger counts','Compare results with selected filters'],array['A reproducible test case'],30,20),
('findesk-accounts','Review FinDesk accounts','Explore fictional balances, account details, and activity.','findesk','beginner','functional',array['Verify displayed account information','Review basic navigation'],array['Open FinDesk','Review account and activity panels','Record actionable discrepancies'],array['One concise report or verification summary'],25,30),
('shopflow-checkout','Test checkout validation','Exercise checkout validation and recovery with negative inputs.','shopflow','intermediate','negative',array['Cover missing and invalid values','Check error recovery'],array['Open ShopFlow','Try missing, malformed, and boundary values','Check error clarity and retained valid data'],array['Two negative cases and any genuine defect reports'],40,40),
('tripdesk-api','Inspect TripDesk API','Review documented API routes and safe validation behavior.','tripdesk','intermediate','api',array['Check request validation','Record status and response shape'],array['Review route inventory','Use safe requests and validation cases','Do not use personal or payment data'],array['One API case with request and expected response'],45,50),
('findesk-boundaries','Test transfer boundaries','Test fictional transfer amount boundaries and validation.','findesk','intermediate','boundary',array['Identify useful boundary values','Check failed attempts'],array['Open FinDesk','Try zero, minimum, maximum, and over-limit values','Review the simulated balance and activity'],array['Boundary cases and a short summary'],45,60),
('shopflow-accessibility','Review ShopFlow accessibility','Check keyboard access, labels, focus, and status messages.','shopflow','advanced','accessibility',array['Check keyboard-only navigation','Inspect control labels and focus'],array['Navigate key flows without a mouse','Check focus visibility and accessible names','Document impact and steps'],array['Accessibility findings with impact'],50,70),
('tripdesk-test-design','Prepare booking test cases','Prepare positive, negative, and boundary cases for booking.','tripdesk','intermediate','test_case',array['Cover varied risks','Keep cases reproducible'],array['Choose a booking flow','Add preconditions, data, ordered actions, and expected results','Run a case and record actual results'],array['Three cases and one execution'],45,80),
('findesk-regression','Plan a FinDesk regression pass','Select and run a small regression set for account and transfer behavior.','findesk','advanced','regression',array['Select high-risk behavior','Explain regression coverage'],array['Review account and transfer flows','Create or reuse test cases','Record outcomes honestly'],array['Regression test set and run summary'],60,90),
('shopflow-ui','Review ShopFlow interface feedback','Check layout, control labels, and clear validation feedback across a core product flow.','shopflow','intermediate','ui',array['Review interface consistency','Record observable UI outcomes'],array['Open ShopFlow','Inspect product and cart flow','Check labels, focus, and validation messages'],array['A UI test case and actionable findings'],35,100),
('tripdesk-reporting','Write an actionable TripDesk report','Practice turning an observed booking-flow issue into a clear report.','tripdesk','beginner','bug_report',array['Separate expected and actual results','Explain user impact'],array['Explore a TripDesk booking flow','Report only behavior you observed','Include exact steps and environment'],array['One complete draft report'],30,110),
('findesk-retest','Prepare a FinDesk retest check','Create a retest case for a reported behavior without release-specific fixtures.','findesk','advanced','retest',array['Target one reported behavior','Define a repeatable retest and nearby regression check'],array['Choose behavior from your own report or case','Document retest input and expected result','Add one nearby regression scenario'],array['One retest case and one regression check'],45,120)
on conflict(id) do update set title=excluded.title,description=excluded.description,app_code=excluded.app_code,difficulty=excluded.difficulty,category=excluded.category,objectives=excluded.objectives,instructions=excluded.instructions,deliverables=excluded.deliverables,estimated_minutes=excluded.estimated_minutes,sort_order=excluded.sort_order,active=true;

create table if not exists public.assignments(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 template_id text not null references public.assignment_templates(id), title text not null, description text not null,
 app_code text not null check(app_code in ('shopflow','tripdesk','findesk')), app_version text not null,
 difficulty text not null check(difficulty in ('beginner','intermediate','advanced')), category text not null,
 objectives text[] not null default '{}', instructions text[] not null default '{}', deliverables text[] not null default '{}',
 estimated_minutes integer not null, status text not null default 'assigned' check(status in ('assigned','in_progress','submitted','under_review','revision_required','completed')),
 created_at timestamptz not null default now(), target_at timestamptz not null default(now()+interval '7 days'), updated_at timestamptz not null default now(),
 unique(user_id,template_id), unique(id,user_id)
);
create index if not exists assignments_owner_status_idx on public.assignments(user_id,status,created_at desc);
alter table public.assignments enable row level security;
revoke all on table public.assignments from anon,authenticated;
grant select on table public.assignments to authenticated;
drop policy if exists assignments_select_own on public.assignments;
create policy assignments_select_own on public.assignments for select to authenticated using((select auth.uid())=user_id);
drop trigger if exists assignments_touch_updated_at on public.assignments;
create trigger assignments_touch_updated_at before update on public.assignments for each row execute function public.touch_qa_record();

create or replace function public.ensure_qa_assignments()
returns integer language plpgsql security definer set search_path='' as $$
declare learner_id uuid; level text; inserted_count integer; completed_count integer;
begin
 learner_id:=auth.uid();
 if learner_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
 select p.qa_experience_level into level from public.profiles p where p.id=learner_id;
 select count(*) into completed_count from public.assignments a where a.user_id=learner_id and a.status='completed';
 insert into public.assignments(user_id,template_id,title,description,app_code,app_version,difficulty,category,objectives,instructions,deliverables,estimated_minutes)
 select learner_id,t.id,t.title,t.description,t.app_code,t.app_version,t.difficulty,t.category,t.objectives,t.instructions,t.deliverables,t.estimated_minutes
 from public.assignment_templates t where t.active and
 (case coalesce(level,'beginner') when 'experienced' then true when 'some' then t.difficulty in ('beginner','intermediate') else t.difficulty='beginner' or (completed_count>=3 and t.difficulty='intermediate') or (completed_count>=6 and t.difficulty='advanced') end)
 on conflict(user_id,template_id) do nothing;
 get diagnostics inserted_count=row_count;
 return inserted_count;
end;
$$;
revoke all on function public.ensure_qa_assignments() from public,anon;
grant execute on function public.ensure_qa_assignments() to authenticated;

create table if not exists public.assignment_submissions(
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 assignment_id uuid not null, summary text not null check(length(trim(summary)) between 1 and 5000),
 bug_report_id uuid, test_case_id uuid, submitted_at timestamptz not null default now(),
 foreign key(assignment_id,user_id) references public.assignments(id,user_id) on delete cascade,
 foreign key(bug_report_id,user_id) references public.bug_reports(id,user_id) on delete cascade,
 foreign key(test_case_id,user_id) references public.test_cases(id,user_id) on delete cascade,
 test_execution_id uuid references public.test_executions(id) on delete cascade,
 check(bug_report_id is not null or test_case_id is not null or test_execution_id is not null or length(trim(summary))>=20)
);
create index if not exists assignment_submissions_owner_idx on public.assignment_submissions(user_id,submitted_at desc);
alter table public.assignment_submissions enable row level security;
revoke all on table public.assignment_submissions from anon,authenticated;
grant select,insert on table public.assignment_submissions to authenticated;
drop policy if exists assignment_submissions_select_own on public.assignment_submissions;
create policy assignment_submissions_select_own on public.assignment_submissions for select to authenticated using((select auth.uid())=user_id);
drop policy if exists assignment_submissions_insert_own on public.assignment_submissions;
create policy assignment_submissions_insert_own on public.assignment_submissions for insert to authenticated with check((select auth.uid())=user_id and exists(select 1 from public.assignments a where a.id=assignment_id and a.user_id=(select auth.uid()) and a.status='in_progress') and (test_execution_id is null or exists(select 1 from public.test_executions e where e.id=test_execution_id and e.user_id=(select auth.uid()))));

create or replace function public.qa_lead_start_assignment(p_assignment_id uuid)
returns text language plpgsql security definer set search_path='' as $$
declare current_status text;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 update public.assignments set status='in_progress'
 where id=p_assignment_id and user_id=auth.uid() and status in ('assigned','revision_required')
 returning status into current_status;
 if current_status is null then raise exception 'Assignment cannot be started from its current status' using errcode='P0001'; end if;
 return current_status;
end;
$$;
revoke all on function public.qa_lead_start_assignment(uuid) from public,anon;
grant execute on function public.qa_lead_start_assignment(uuid) to authenticated;

create or replace function public.qa_lead_submit_assignment(p_assignment_id uuid,p_summary text,p_bug_report_id uuid,p_test_case_id uuid,p_test_execution_id uuid)
returns text language plpgsql security definer set search_path='' as $$
declare current_status text;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if length(trim(coalesce(p_summary,''))) not between 1 and 5000 then raise exception 'Add an assignment summary' using errcode='22023'; end if;
 if p_bug_report_id is null and p_test_case_id is null and p_test_execution_id is null and length(trim(p_summary))<20 then
   raise exception 'Add linked QA work or a summary of at least 20 characters' using errcode='22023';
 end if;
 select status into current_status from public.assignments where id=p_assignment_id and user_id=auth.uid() for update;
 if current_status is distinct from 'in_progress' then raise exception 'Only an in-progress assignment can be submitted' using errcode='P0001'; end if;
 if p_test_execution_id is not null and not exists(select 1 from public.test_executions e where e.id=p_test_execution_id and e.user_id=auth.uid()) then raise exception 'Test execution not found' using errcode='P0002'; end if;
 if p_test_execution_id is not null and not exists(select 1 from public.test_executions e where e.id=p_test_execution_id and e.user_id=auth.uid()) then raise exception 'Test execution not found' using errcode='P0002'; end if;
 insert into public.assignment_submissions(user_id,assignment_id,summary,bug_report_id,test_case_id,test_execution_id)
 values(auth.uid(),p_assignment_id,trim(p_summary),p_bug_report_id,p_test_case_id,p_test_execution_id);
 update public.assignments set status='submitted' where id=p_assignment_id and user_id=auth.uid();
 return 'submitted';
end;
$$;
revoke all on function public.qa_lead_submit_assignment(uuid,text,uuid,uuid,uuid) from public,anon;
grant execute on function public.qa_lead_submit_assignment(uuid,text,uuid,uuid,uuid) to authenticated;

create table if not exists public.qa_lead_conversations(
 id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 title text not null default 'QA mentoring conversation' check(length(trim(title)) between 1 and 160),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,user_id)
);
create index if not exists qa_lead_conversations_owner_idx on public.qa_lead_conversations(user_id,updated_at desc);
alter table public.qa_lead_conversations enable row level security;
revoke all on table public.qa_lead_conversations from anon,authenticated;
grant select,insert,update on table public.qa_lead_conversations to authenticated;
drop policy if exists qa_lead_conversations_own on public.qa_lead_conversations;
create policy qa_lead_conversations_own on public.qa_lead_conversations for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);

create table if not exists public.qa_lead_messages(
 id uuid primary key default gen_random_uuid(), conversation_id uuid not null, user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 role text not null check(role in ('user','assistant')), content text not null check(length(trim(content)) between 1 and 6000),
 source text not null default 'groq' check(source in ('groq','gemini','rules')), created_at timestamptz not null default now(),
 foreign key(conversation_id,user_id) references public.qa_lead_conversations(id,user_id) on delete cascade
);
create index if not exists qa_lead_messages_conversation_idx on public.qa_lead_messages(user_id,conversation_id,created_at);
alter table public.qa_lead_messages enable row level security;
revoke all on table public.qa_lead_messages from anon,authenticated;
grant select,insert on table public.qa_lead_messages to authenticated;
drop policy if exists qa_lead_messages_own on public.qa_lead_messages;
create policy qa_lead_messages_own on public.qa_lead_messages for all to authenticated using((select auth.uid())=user_id and exists(select 1 from public.qa_lead_conversations c where c.id=conversation_id and c.user_id=(select auth.uid()))) with check((select auth.uid())=user_id and exists(select 1 from public.qa_lead_conversations c where c.id=conversation_id and c.user_id=(select auth.uid())));
create or replace function public.qa_lead_touch_conversation()
returns trigger language plpgsql security definer set search_path='' as $$
begin update public.qa_lead_conversations set updated_at=now() where id=new.conversation_id; return new; end;
$$;
drop trigger if exists qa_lead_messages_touch_conversation on public.qa_lead_messages;
create trigger qa_lead_messages_touch_conversation after insert on public.qa_lead_messages for each row execute function public.qa_lead_touch_conversation();

create table if not exists public.qa_feedback(
 id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 assignment_id uuid, bug_report_id uuid, test_case_id uuid,
 kind text not null check(kind in ('bug_report','test_case')), provider text not null check(provider in ('groq','gemini','rules')),
 quality_score integer check(quality_score between 0 and 100), feedback jsonb not null check(jsonb_typeof(feedback)='object'),
 created_at timestamptz not null default now(),
 check((kind='bug_report' and bug_report_id is not null and test_case_id is null) or (kind='test_case' and test_case_id is not null and bug_report_id is null))
);
create index if not exists qa_feedback_owner_idx on public.qa_feedback(user_id,created_at desc);
alter table public.qa_feedback enable row level security;
revoke all on table public.qa_feedback from anon,authenticated;
grant select,insert on table public.qa_feedback to authenticated;
drop policy if exists qa_feedback_select_own on public.qa_feedback;
drop policy if exists qa_feedback_insert_own on public.qa_feedback;
create policy qa_feedback_select_own on public.qa_feedback for select to authenticated using((select auth.uid())=user_id);
create policy qa_feedback_insert_own on public.qa_feedback for insert to authenticated with check((select auth.uid())=user_id and (assignment_id is null or exists(select 1 from public.assignments a where a.id=assignment_id and a.user_id=(select auth.uid()))) and (bug_report_id is null or exists(select 1 from public.bug_reports b where b.id=bug_report_id and b.user_id=(select auth.uid()))) and (test_case_id is null or exists(select 1 from public.test_cases t where t.id=test_case_id and t.user_id=(select auth.uid()))));

create table if not exists public.ai_usage_logs(
 id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 request_id uuid not null, provider text not null check(provider in ('groq','gemini','rules')),
 feature text not null check(feature in ('chat','bug_report_feedback','test_case_feedback')),
 input_chars integer not null check(input_chars between 0 and 30000), output_chars integer not null check(output_chars between 0 and 6000),
 created_at timestamptz not null default now(), unique(user_id,request_id)
);
create index if not exists ai_usage_logs_user_daily_idx on public.ai_usage_logs(user_id,created_at desc);
alter table public.ai_usage_logs enable row level security;
revoke all on table public.ai_usage_logs from anon,authenticated;
grant select on table public.ai_usage_logs to authenticated;
drop policy if exists ai_usage_logs_select_own on public.ai_usage_logs;
create policy ai_usage_logs_select_own on public.ai_usage_logs for select to authenticated using((select auth.uid())=user_id);

create or replace function public.qa_lead_claim_request(p_request_id uuid,p_feature text,p_input_chars integer)
returns boolean language plpgsql security definer set search_path='' as $$
declare learner_id uuid; recent_count integer; daily_count integer;
begin
 learner_id:=auth.uid();
 if learner_id is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if p_request_id is null or p_feature is null or p_feature not in ('chat','bug_report_feedback','test_case_feedback') or p_input_chars is null or p_input_chars not between 0 and 30000 then raise exception 'Invalid request' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(learner_id::text,0));
 if exists(select 1 from public.ai_usage_logs l where l.user_id=learner_id and l.request_id=p_request_id) then return false; end if;
 select count(*) into recent_count from public.ai_usage_logs l where l.user_id=learner_id and l.created_at>now()-interval '1 minute';
 select count(*) into daily_count from public.ai_usage_logs l where l.user_id=learner_id and l.created_at>date_trunc('day',now());
 if recent_count>=5 or daily_count>=40 then raise exception 'Virtual QA Lead usage limit reached; try again later.' using errcode='P0001'; end if;
 insert into public.ai_usage_logs(user_id,request_id,provider,feature,input_chars,output_chars) values(learner_id,p_request_id,'rules',p_feature,p_input_chars,0);
 return true;
end;
$$;
revoke all on function public.qa_lead_claim_request(uuid,text,integer) from public,anon;
grant execute on function public.qa_lead_claim_request(uuid,text,integer) to authenticated;

create or replace function public.qa_lead_finish_request(p_request_id uuid,p_provider text,p_output_chars integer)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_provider not in ('groq','gemini','rules') or p_output_chars not between 0 and 6000 then raise exception 'Invalid request' using errcode='42501'; end if;
 update public.ai_usage_logs set provider=p_provider,output_chars=p_output_chars where user_id=auth.uid() and request_id=p_request_id;
end;
$$;
revoke all on function public.qa_lead_finish_request(uuid,text,integer) from public,anon;
grant execute on function public.qa_lead_finish_request(uuid,text,integer) to authenticated;
