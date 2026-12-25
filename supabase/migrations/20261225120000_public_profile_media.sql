-- Allow opted-in public profile image paths to be signed by anonymous visitors.
-- The object remains in the private bucket; access is limited to image paths explicitly
-- exposed by a public profile and not marked private by its owner.
create or replace function public.can_read_public_profile_media(p_path text)
returns boolean
language sql
security definer
set search_path = public, storage, pg_temp
set row_security = off
stable
as $$
  select exists (
    select 1
    from public.little_things_profiles p
    where p.visibility = 'public'
      and p.profile->>'sharePortrait' is distinct from 'false'
      and p.user_id::text = (storage.foldername(p_path))[1]
      and (
        ((p.profile->'galleryPaths') ? p_path
          and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'galleryPaths'))
        or (p_path like '%/banner-%'
          and p.profile->>'bannerPath' = p_path
          and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerPath'))
        or (p_path like '%/photo-%'
          and p.profile->>'photoPath' = p_path
          and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoPath'))
      )
  );
$$;
revoke all on function public.can_read_public_profile_media(text) from public;
grant execute on function public.can_read_public_profile_media(text) to anon, authenticated;

drop policy if exists "visitors read public profile images" on storage.objects;
create policy "visitors read public profile images" on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'little-things-profile-media'
    and public.can_read_public_profile_media(name)
  );

create or replace function public.get_public_little_things_profile(p_username text)
returns table(username text, profile jsonb)
language sql
security definer
set search_path = public, pg_temp
set row_security = off
stable
as $$
  select
    p.profile->>'username',
    jsonb_strip_nulls(jsonb_build_object(
      'username', p.profile->>'username',
      'displayName', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ?| array['displayName','name','preferredName']) then coalesce(p.profile->>'displayName', p.profile->>'name', p.profile->>'preferredName') end,
      'bio', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bio') then p.profile->>'bio' end,
      'pronouns', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'pronouns') then p.profile->>'pronouns' end,
      'photoURL', case when p.profile->>'sharePortrait' is distinct from 'false' and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoURL') then p.profile->>'photoURL' end,
      'bannerURL', case when p.profile->>'sharePortrait' is distinct from 'false' and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerURL') then p.profile->>'bannerURL' end,
      'photoPath', case when p.profile->>'sharePortrait' is distinct from 'false' and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoPath') then p.profile->>'photoPath' end,
      'bannerPath', case when p.profile->>'sharePortrait' is distinct from 'false' and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerPath') then p.profile->>'bannerPath' end,
      'profileTheme', p.profile->>'profileTheme',
      'profileLayout', p.profile->>'profileLayout',
      'profileAccentColor', p.profile->>'profileAccentColor',
      'introduction', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'introduction') then p.profile->>'introduction' end,
      'location', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'location') then p.profile->>'location' end,
      'hobbies', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'hobbies') then p.profile->>'hobbies' end,
      'favorites', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'favorites') then p.profile->>'favorites' end,
      'music', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'music') then p.profile->>'music' end,
      'filmsBooks', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'filmsBooks') then p.profile->>'filmsBooks' end,
      'personalityStyle', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'personalityStyle') then p.profile->>'personalityStyle' end,
      'lifestyle', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'lifestyle') then p.profile->>'lifestyle' end,
      'values', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'values') then p.profile->>'values' end,
      'funFacts', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'funFacts') then p.profile->>'funFacts' end,
      'birthday', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'birthday') then p.profile->>'birthday' end,
      'importantDates', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'importantDates') then p.profile->>'importantDates' end,
      'interests', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'interests') then p.profile->'interests' end,
      'highlights', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'highlights') then p.profile->'highlights' end,
      'galleryPaths', case when p.profile->>'sharePortrait' is distinct from 'false' and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'galleryPaths') then p.profile->'galleryPaths' end,
      'galleryPaths', case when p.profile->>'sharePortrait' is distinct from 'false' and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'galleryPaths') then p.profile->'galleryPaths' end,
      'socialLinks', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'publicSocialLinks') then p.profile->'publicSocialLinks' end
    ))
  from public.little_things_profiles p
  where p.visibility = 'public'
    and lower(p.profile->>'username') = lower(trim(p_username))
  limit 1;
$$;

create or replace function public.search_public_little_things_profiles(p_query text default '', p_limit integer default 24)
returns table(username text, profile jsonb)
language sql
security definer
set search_path = public, pg_temp
set row_security = off
stable
as $$
  select
    p.profile->>'username',
    jsonb_strip_nulls(jsonb_build_object(
      'username', p.profile->>'username',
      'displayName', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ?| array['displayName','name','preferredName']) then coalesce(p.profile->>'displayName', p.profile->>'name', p.profile->>'preferredName') end,
      'bio', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bio') then p.profile->>'bio' end,
      'pronouns', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'pronouns') then p.profile->>'pronouns' end,
      'photoURL', case when p.profile->>'sharePortrait' is distinct from 'false' and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoURL') then p.profile->>'photoURL' end,
      'bannerURL', case when p.profile->>'sharePortrait' is distinct from 'false' and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerURL') then p.profile->>'bannerURL' end,
      'photoPath', case when p.profile->>'sharePortrait' is distinct from 'false' and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoPath') then p.profile->>'photoPath' end,
      'bannerPath', case when p.profile->>'sharePortrait' is distinct from 'false' and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerPath') then p.profile->>'bannerPath' end,
      'profileTheme', p.profile->>'profileTheme',
      'profileLayout', p.profile->>'profileLayout',
      'profileAccentColor', p.profile->>'profileAccentColor',
      'introduction', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'introduction') then p.profile->>'introduction' end,
      'location', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'location') then p.profile->>'location' end,
      'hobbies', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'hobbies') then p.profile->>'hobbies' end,
      'favorites', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'favorites') then p.profile->>'favorites' end,
      'music', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'music') then p.profile->>'music' end,
      'filmsBooks', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'filmsBooks') then p.profile->>'filmsBooks' end,
      'personalityStyle', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'personalityStyle') then p.profile->>'personalityStyle' end,
      'lifestyle', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'lifestyle') then p.profile->>'lifestyle' end,
      'values', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'values') then p.profile->>'values' end,
      'funFacts', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'funFacts') then p.profile->>'funFacts' end,
      'birthday', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'birthday') then p.profile->>'birthday' end,
      'importantDates', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'importantDates') then p.profile->>'importantDates' end,
      'interests', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'interests') then p.profile->'interests' end,
      'highlights', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'highlights') then p.profile->'highlights' end,
      'galleryPaths', case when p.profile->>'sharePortrait' is distinct from 'false' and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'galleryPaths') then p.profile->'galleryPaths' end,
      'socialLinks', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'publicSocialLinks') then p.profile->'publicSocialLinks' end
    ))
  from public.little_things_profiles p
  where p.visibility = 'public'
    and nullif(trim(p.profile->>'username'), '') is not null
    and (
      nullif(trim(coalesce(p_query, '')), '') is null
      or coalesce(p.profile->>'username', '') ilike '%' || left(trim(p_query), 48) || '%'
      or coalesce(p.profile->>'displayName', p.profile->>'name', p.profile->>'preferredName', '') ilike '%' || left(trim(p_query), 48) || '%'
      or coalesce(p.profile->>'bio', '') ilike '%' || left(trim(p_query), 48) || '%'
    )
  order by lower(coalesce(p.profile->>'displayName', p.profile->>'name', p.profile->>'username'))
  limit greatest(1, least(coalesce(p_limit, 24), 48));
$$;

revoke all on function public.get_public_little_things_profile(text) from public;
revoke all on function public.search_public_little_things_profiles(text, integer) from public;
grant execute on function public.get_public_little_things_profile(text) to anon, authenticated;
grant execute on function public.search_public_little_things_profiles(text, integer) to anon, authenticated;
