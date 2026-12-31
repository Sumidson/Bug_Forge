-- Switch QA Lead provider attribution from Gemini to Groq while preserving old history.
alter table public.qa_lead_messages
  alter column source set default 'groq';
alter table public.qa_lead_messages
  drop constraint if exists qa_lead_messages_source_check;
alter table public.qa_lead_messages
  add constraint qa_lead_messages_source_check check (source in ('groq', 'gemini', 'rules'));

alter table public.qa_feedback
  drop constraint if exists qa_feedback_provider_check;
alter table public.qa_feedback
  add constraint qa_feedback_provider_check check (provider in ('groq', 'gemini', 'rules'));

alter table public.ai_usage_logs
  drop constraint if exists ai_usage_logs_provider_check;
alter table public.ai_usage_logs
  add constraint ai_usage_logs_provider_check check (provider in ('groq', 'gemini', 'rules'));

create or replace function public.qa_lead_finish_request(p_request_id uuid,p_provider text,p_output_chars integer)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or p_provider not in ('groq','gemini','rules') or p_output_chars not between 0 and 6000 then raise exception 'Invalid request' using errcode='42501'; end if;
 update public.ai_usage_logs set provider=p_provider,output_chars=p_output_chars where user_id=auth.uid() and request_id=p_request_id;
end;
$$;
revoke all on function public.qa_lead_finish_request(uuid,text,integer) from public,anon;
grant execute on function public.qa_lead_finish_request(uuid,text,integer) to authenticated;
