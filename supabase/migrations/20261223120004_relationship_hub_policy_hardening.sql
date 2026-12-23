-- Tighten write permissions and keep all mutable rows inside their accepted connection.
revoke update on public.little_things_scheduled_surprises from anon, authenticated;
grant update (opened_at) on public.little_things_scheduled_surprises to authenticated;

drop policy if exists "authors manage calendar events" on public.little_things_calendar_events;
create policy "authors manage calendar events" on public.little_things_calendar_events
  for update to authenticated using (creator_id = (select auth.uid()))
  with check (creator_id = (select auth.uid()) and exists (
    select 1 from public.little_things_connections c where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  ));

drop policy if exists "authors edit scrapbook entries" on public.little_things_scrapbook_entries;
create policy "authors edit scrapbook entries" on public.little_things_scrapbook_entries
  for update to authenticated using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()) and exists (
    select 1 from public.little_things_connections c where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  ));

drop policy if exists "owners update daily answers" on public.little_things_daily_answers;
create policy "owners update daily answers" on public.little_things_daily_answers
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.little_things_daily_prompts p
    join public.little_things_connections c on c.id = p.connection_id
    where p.id = prompt_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  ));

drop policy if exists "players edit their own response" on public.little_things_game_responses;
create policy "players edit their own response" on public.little_things_game_responses
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.little_things_game_rounds r
    join public.little_things_connections c on c.id = r.connection_id
    where r.id = round_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  ));


-- Field-level profile privacy must be enforced by PostgreSQL, not by client-side filtering.
-- The RPC returns the full profile to its owner and a sanitized profile to an
-- accepted connection. Direct API reads cannot retrieve the JSON document.
create or replace function public.get_little_things_profile(p_user_id uuid)
returns table(profile jsonb, visibility text)
language sql
security definer
set search_path = public, pg_temp
set row_security = off
stable
as $$
  select
    case
      when p.user_id = (select auth.uid()) then p.profile
      else
        (p.profile
          - coalesce(array(
              select jsonb_array_elements_text(case when jsonb_typeof(p.profile->'privateFields') = 'array' then p.profile->'privateFields' else '[]'::jsonb end)
            ), array[]::text[])
          - 'privateFields'
          - case
              when coalesce(p.profile->'privateFields', '[]'::jsonb) ? 'galleryPaths'
                then array['galleryCaptions']::text[]
              else array[]::text[]
            end)
    end,
    p.visibility
  from public.little_things_profiles p
  where p.user_id = p_user_id
    and (select auth.uid()) is not null
    and (
      p.user_id = (select auth.uid())
      or (
        p.visibility = 'connected'
        and exists (
          select 1
          from public.little_things_connections c
          where c.status = 'accepted'
            and (
              (c.inviter_id = (select auth.uid()) and c.invitee_id = p.user_id)
              or (c.invitee_id = (select auth.uid()) and c.inviter_id = p.user_id)
            )
        )
      )
    );
$$;

revoke all on function public.get_little_things_profile(uuid) from public, anon;
grant execute on function public.get_little_things_profile(uuid) to authenticated;

-- A connected person can see only media paths explicitly shared in the profile.
-- This SECURITY DEFINER helper keeps the profile JSON itself out of direct reads.
create or replace function public.can_view_little_things_profile_media(p_owner_id text, p_path text)
returns boolean
language sql
security definer
set search_path = public, pg_temp
set row_security = off
stable
as $$
  select
    (select auth.uid()) is not null
    and (
      (select auth.uid())::text = p_owner_id
      or exists (
        select 1
        from public.little_things_profiles p
        join public.little_things_connections c
          on c.status = 'accepted'
         and (
           (c.inviter_id = (select auth.uid()) and c.invitee_id = p.user_id)
           or (c.invitee_id = (select auth.uid()) and c.inviter_id = p.user_id)
         )
        where p.user_id::text = p_owner_id
          and p.visibility = 'connected'
          and (
            (
              p.profile->>'photoPath' = p_path
              and not (coalesce(p.profile->'privateFields', '[]'::jsonb) ? 'photoPath')
            )
            or (
              coalesce(p.profile->'galleryPaths', '[]'::jsonb) ? p_path
              and not (coalesce(p.profile->'privateFields', '[]'::jsonb) ? 'galleryPaths')
            )
          )
      )
    );
$$;

revoke all on function public.can_view_little_things_profile_media(text, text) from public, anon;
grant execute on function public.can_view_little_things_profile_media(text, text) to authenticated;

drop policy if exists "owners and connected viewers read permitted portraits" on storage.objects;
create policy "owners and connected viewers read permitted portraits"
  on storage.objects for select to authenticated using (
    bucket_id = 'little-things-profile-media'
    and public.can_view_little_things_profile_media((storage.foldername(name))[1], name)
  );

-- Keep only the conflict key readable for profile upserts. The JSON document
-- (including every field marked private) is available only through the RPC.
revoke select on public.little_things_profiles from anon, authenticated;
grant select (user_id) on public.little_things_profiles to authenticated;
