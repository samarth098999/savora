-- Story chat request throttling. Client roles cannot read or execute the limiter.
create table if not exists public.story_chat_rate_limits (
  user_id uuid not null references auth.users(id) on delete cascade,
  window_type text not null check (window_type in ('minute', 'day')),
  window_start timestamptz not null,
  request_count integer not null default 0 check (request_count >= 0),
  primary key (user_id, window_type, window_start)
);
alter table public.story_chat_rate_limits enable row level security;
revoke all on table public.story_chat_rate_limits from public, anon, authenticated;
grant all on table public.story_chat_rate_limits to service_role;

create or replace function public.savora_check_story_rate_limit(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_minute integer;
  v_day integer;
  v_minute_start timestamptz := date_trunc('minute', now());
  v_day_start timestamptz := date_trunc('day', now());
begin
  if p_user_id is null then raise exception 'User id required'; end if;
  insert into public.story_chat_rate_limits(user_id, window_type, window_start, request_count)
  values (p_user_id, 'minute', v_minute_start, 1)
  on conflict (user_id, window_type, window_start)
  do update set request_count = public.story_chat_rate_limits.request_count + 1
  returning request_count into v_minute;
  insert into public.story_chat_rate_limits(user_id, window_type, window_start, request_count)
  values (p_user_id, 'day', v_day_start, 1)
  on conflict (user_id, window_type, window_start)
  do update set request_count = public.story_chat_rate_limits.request_count + 1
  returning request_count into v_day;
  if v_day = 1 then
    delete from public.story_chat_rate_limits where user_id = p_user_id and window_start < now() - interval '2 days';
  end if;
  return jsonb_build_object('allowed', (v_minute <= 10 and v_day <= 100),
    'minute_count', v_minute, 'daily_count', v_day, 'minute_limit', 10, 'daily_limit', 100);
end;
$function$;

revoke all on function public.savora_check_story_rate_limit(uuid) from public, anon, authenticated;
grant execute on function public.savora_check_story_rate_limit(uuid) to service_role;
