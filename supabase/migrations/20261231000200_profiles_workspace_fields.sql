alter table public.profiles
  add column if not exists qa_experience_level text,
  add column if not exists github_url text,
  add column if not exists linkedin_url text;

alter table public.profiles
  drop constraint if exists profiles_qa_experience_level_check;
alter table public.profiles
  add constraint profiles_qa_experience_level_check
  check (qa_experience_level is null or qa_experience_level in ('beginner', 'some', 'experienced'));

grant update (full_name, qa_experience_level, github_url, linkedin_url) on table public.profiles to authenticated;

insert into public.profiles (id, full_name)
select u.id, coalesce(nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''), '')
from auth.users as u
on conflict (id) do nothing;
