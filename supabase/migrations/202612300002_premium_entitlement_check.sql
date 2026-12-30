-- Ensure premium episode access uses the verified SAVORA payment entitlements.
create or replace function private.has_premium()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.savora_subscriptions s
    where s.user_id = auth.uid()
      and s.status = 'active'
      and s.current_period_end > now()
  );
$$;
