-- Serve uploaded profile media to public viewers only when the owner explicitly made
-- that exact media field public. Connected-only access remains authenticated.
create or replace function public.can_view_little_things_profile_media(p_owner_id text, p_path text)
returns boolean
language sql
security definer
set search_path = public, pg_temp
set row_security = off
stable
as $$
  select
    ((select auth.uid()) is not null and (
      (select auth.uid())::text = p_owner_id
      or exists (
        select 1
        from public.little_things_profiles p
        join public.little_things_connections c
          on c.status = 'accepted'
         and ((c.inviter_id = (select auth.uid()) and c.invitee_id = p.user_id)
           or (c.invitee_id = (select auth.uid()) and c.inviter_id = p.user_id))
        where p.user_id::text = p_owner_id
          and p.visibility = 'connected'
          and (
            (p.profile->>'photoPath' = p_path and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoPath'))
            or (p.profile->>'bannerPath' = p_path and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerPath'))
            or (coalesce(p.profile->'galleryPaths','[]'::jsonb) ? p_path and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'galleryPaths'))
          )
      )
    ))
    or exists (
      select 1 from public.little_things_profiles p
      where p.user_id::text = p_owner_id
        and p.visibility = 'public'
        and (
          (p.profile->>'photoPath' = p_path and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoPath'))
          or (p.profile->>'bannerPath' = p_path and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerPath'))
          or (coalesce(p.profile->'galleryPaths','[]'::jsonb) ? p_path and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'galleryPaths'))
        )
    );
$$;

revoke all on function public.can_view_little_things_profile_media(text,text) from public;
grant execute on function public.can_view_little_things_profile_media(text,text) to anon, authenticated;

drop policy if exists "owners and connected viewers read permitted portraits" on storage.objects;
create policy "owners and permitted viewers read profile media"
  on storage.objects for select to anon, authenticated using (
    bucket_id = 'little-things-profile-media'
    and public.can_view_little_things_profile_media((storage.foldername(name))[1], name)
  );

create or replace function public.get_public_little_things_profile(p_username text)
returns table(username text, profile jsonb)
language sql
security definer
set search_path = public, pg_temp
set row_security = off
stable
as $$
  select p.profile->>'username',
    jsonb_strip_nulls(jsonb_build_object(
      'username', p.profile->>'username',
      'displayName', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ?| array['displayName','name','preferredName']) then coalesce(p.profile->>'displayName',p.profile->>'name',p.profile->>'preferredName') end,
      'bio', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bio') then p.profile->>'bio' end,
      'pronouns', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'pronouns') then p.profile->>'pronouns' end,
      'location', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'location') then p.profile->>'location' end,
      'photoURL', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoURL') then p.profile->>'photoURL' end,
      'photoPath', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoPath') then p.profile->>'photoPath' end,
      'bannerURL', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerURL') then p.profile->>'bannerURL' end,
      'bannerPath', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerPath') then p.profile->>'bannerPath' end,
      'profileTheme', p.profile->>'profileTheme',
      'profileAccent', p.profile->>'profileAccent',
      'profileLayout', p.profile->>'profileLayout',
      'interests', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'interests') then p.profile->'interests' end,
      'highlights', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'highlights') then p.profile->'highlights' end,
      'socialLinks', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'publicSocialLinks') then p.profile->'publicSocialLinks' end
    ))
  from public.little_things_profiles p
  where p.visibility = 'public'
    and lower(p.profile->>'username') = lower(trim(p_username))
  limit 1;
$$;
revoke all on function public.get_public_little_things_profile(text) from public;
grant execute on function public.get_public_little_things_profile(text) to anon, authenticated;

create or replace function public.search_public_little_things_profiles(p_query text default '', p_limit integer default 24)
returns table(username text, profile jsonb)
language sql
security definer
set search_path = public, pg_temp
set row_security = off
stable
as $$
  select p.profile->>'username',
    jsonb_strip_nulls(jsonb_build_object(
      'username', p.profile->>'username',
      'displayName', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ?| array['displayName','name','preferredName']) then coalesce(p.profile->>'displayName',p.profile->>'name',p.profile->>'preferredName') end,
      'bio', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bio') then p.profile->>'bio' end,
      'pronouns', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'pronouns') then p.profile->>'pronouns' end,
      'location', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'location') then p.profile->>'location' end,
      'photoURL', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoURL') then p.profile->>'photoURL' end,
      'photoPath', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoPath') then p.profile->>'photoPath' end,
      'bannerURL', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerURL') then p.profile->>'bannerURL' end,
      'bannerPath', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerPath') then p.profile->>'bannerPath' end,
      'profileTheme', p.profile->>'profileTheme',
      'profileAccent', p.profile->>'profileAccent',
      'profileLayout', p.profile->>'profileLayout',
      'interests', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'interests') then p.profile->'interests' end,
      'highlights', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'highlights') then p.profile->'highlights' end,
      'socialLinks', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'publicSocialLinks') then p.profile->'publicSocialLinks' end
    ))
  from public.little_things_profiles p
  where p.visibility = 'public'
    and nullif(trim(p.profile->>'username'),'') is not null
    and (
      nullif(trim(coalesce(p_query,'')),'') is null
      or coalesce(p.profile->>'username','') ilike '%'||left(trim(p_query),48)||'%'
      or coalesce(p.profile->>'displayName',p.profile->>'name',p.profile->>'preferredName','') ilike '%'||left(trim(p_query),48)||'%'
      or coalesce(p.profile->>'bio','') ilike '%'||left(trim(p_query),48)||'%'
    )
  order by lower(coalesce(p.profile->>'displayName',p.profile->>'name',p.profile->>'username'))
  limit greatest(1,least(coalesce(p_limit,24),48));
$$;
revoke all on function public.search_public_little_things_profiles(text,integer) from public;
grant execute on function public.search_public_little_things_profiles(text,integer) to anon, authenticated;
