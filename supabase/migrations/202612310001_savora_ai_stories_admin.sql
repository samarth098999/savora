-- SAVORA AI Stories admin controls.
-- Privileged access is checked in Postgres, not trusted from client-side UI.
create policy "Admins read all profiles"
on public.profiles for select to authenticated
using (private.is_admin());

create policy "Admins manage story worlds"
on public.story_worlds for all to authenticated
using (private.is_admin())
with check (private.is_admin());

create policy "Admins manage story characters"
on public.story_characters for all to authenticated
using (private.is_admin())
with check (private.is_admin());

create or replace function public.savora_admin_dashboard_stats()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Administrator access required';
  end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'stories', (select count(*) from public.story_worlds),
    'published_stories', (select count(*) from public.story_worlds where status = 'published'),
    'draft_stories', (select count(*) from public.story_worlds where status = 'draft'),
    'archived_stories', (select count(*) from public.story_worlds where status = 'archived'),
    'sessions', (select count(*) from public.story_sessions),
    'messages', (select count(*) from public.story_messages),
    'choices', (select count(*) from public.story_choices)
  );
end;
$$;
revoke all on function public.savora_admin_dashboard_stats() from public, anon;
grant execute on function public.savora_admin_dashboard_stats() to authenticated;
