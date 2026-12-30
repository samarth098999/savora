-- Enforce premium entitlement at the Storage layer as well as the episode_videos table.
-- Public/free episodes remain playable without an account. Premium videos require
-- an active subscription via the private.has_premium() security-definer helper.
drop policy if exists watch_videos on storage.objects;

create policy watch_videos on storage.objects
for select to public
using (
  bucket_id = 'videos'
  and exists (
    select 1
    from public.episode_videos v
    join public.episodes e on e.id = v.episode_id
    join public.dramas d on d.id = e.drama_id
    where v.provider = 'supabase'
      and v.video_ref = objects.name
      and e.is_published = true
      and d.is_published = true
      and (e.is_premium = false or private.has_premium())
  )
);
