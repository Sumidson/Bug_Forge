-- BF-13 application launch authorization and learner-scoped release history.
-- The private release table and handoff capability are never directly readable by clients.
create extension if not exists pgcrypto with schema extensions;
create unique index if not exists learner_app_releases_id_user_unique on private.learner_app_releases(id,user_id);

create table if not exists private.release_handoffs (
  token_hash text primary key,
  release_id uuid not null references private.learner_app_releases(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  app_code text not null check (app_code in ('shopflow','tripdesk','findesk')),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (release_id,user_id) references private.learner_app_releases(id,user_id) on delete cascade
);
create index if not exists release_handoffs_expiry_idx on private.release_handoffs(expires_at) where consumed_at is null;
alter table private.release_handoffs enable row level security;
revoke all on table private.release_handoffs from public,anon,authenticated;

create or replace function public.qa_issue_release_handoff(p_release_id uuid)
returns table(handoff text,app_code text)
language plpgsql security definer set search_path='' as $$
declare r private.learner_app_releases%rowtype; token text;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select * into r from private.learner_app_releases x
  where x.id=p_release_id and x.user_id=auth.uid()
    and exists (select 1 from private.defect_work_items w where w.report_id=x.based_on_report_id and w.user_id=auth.uid() and w.app_code=x.app_code)
  for share;
  if not found then raise exception 'Release is not assigned to your active retest' using errcode='42501'; end if;
  token := encode(extensions.gen_random_bytes(32),'hex');
  insert into private.release_handoffs(token_hash,release_id,user_id,app_code,expires_at)
  values(encode(extensions.digest(convert_to(token,'UTF8'),'sha256'),'hex'),r.id,auth.uid(),r.app_code,now()+interval '90 seconds');
  return query select token,r.app_code;
end; $$;
revoke all on function public.qa_issue_release_handoff(uuid) from public,anon;
grant execute on function public.qa_issue_release_handoff(uuid) to authenticated;

-- One-time bearer exchange. The code is random, expires quickly, and is bound to one app.
create or replace function public.qa_consume_release_handoff(p_handoff text,p_app_code text)
returns table(release_id uuid,user_id uuid,app_code text,release_version text,source_version text,challenge_id text,fixed_defect_ids text[])
language plpgsql security definer set search_path='' as $$
declare h private.release_handoffs%rowtype;
begin
  if p_handoff is null or length(p_handoff)<>64 or p_app_code not in ('shopflow','tripdesk','findesk') then
    raise exception 'Invalid launch authorization' using errcode='42501';
  end if;
  update private.release_handoffs x set consumed_at=now()
  where x.token_hash=encode(extensions.digest(convert_to(p_handoff,'UTF8'),'sha256'),'hex')
    and x.app_code=p_app_code and x.consumed_at is null and x.expires_at>now()
  returning x.* into h;
  if not found then raise exception 'Launch authorization is expired, used, or out of scope' using errcode='42501'; end if;
  return query select r.id,r.user_id,r.app_code,r.release_version,r.source_version,r.challenge_id,r.fixed_defect_ids
  from private.learner_app_releases r where r.id=h.release_id and r.user_id=h.user_id and r.app_code=h.app_code;
end; $$;
revoke all on function public.qa_consume_release_handoff(text,text) from public;
grant execute on function public.qa_consume_release_handoff(text,text) to anon,authenticated;

create or replace function public.qa_get_release_history()
returns table(id uuid,app_code text,release_version text,source_version text,challenge_id text,created_at timestamptz,fix_count integer)
language plpgsql stable security definer set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
  return query select r.id,r.app_code,r.release_version,r.source_version,r.challenge_id,r.created_at,cardinality(r.fixed_defect_ids)
  from private.learner_app_releases r where r.user_id=auth.uid() order by r.created_at desc;
end; $$;
revoke all on function public.qa_get_release_history() from public,anon;
grant execute on function public.qa_get_release_history() to authenticated;
