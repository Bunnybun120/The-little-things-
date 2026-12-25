create or replace function public.get_public_little_things_profile(p_username text)
returns table(username text, profile jsonb)
language sql security definer set search_path = public, pg_temp set row_security = off stable
as $$
  select p.profile->>'username',
    jsonb_strip_nulls(jsonb_build_object(
      'username', p.profile->>'username',
      'displayName', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ?| array['displayName','name','preferredName']) then coalesce(p.profile->>'displayName', p.profile->>'name', p.profile->>'preferredName') end,
      'bio', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bio') then p.profile->>'bio' end,
      'pronouns', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'pronouns') then p.profile->>'pronouns' end,
      'location', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'location') then p.profile->>'location' end,
      'photoURL', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoURL') then p.profile->>'photoURL' end,
      'bannerURL', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerURL') then p.profile->>'bannerURL' end,
      'profileTheme', p.profile->>'profileTheme',
      'profileLayout', p.profile->>'profileLayout',
      'interests', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'interests') then p.profile->'interests' end,
      'highlights', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'highlights') then p.profile->'highlights' end,
      'socialLinks', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'publicSocialLinks') then p.profile->'publicSocialLinks' end
    ))
  from public.little_things_profiles p
  where p.visibility = 'public' and lower(p.profile->>'username') = lower(trim(p_username))
  limit 1;
$$;

create or replace function public.search_public_little_things_profiles(p_query text default '', p_limit integer default 24)
returns table(username text, profile jsonb)
language sql security definer set search_path = public, pg_temp set row_security = off stable
as $$
  select p.profile->>'username',
    jsonb_strip_nulls(jsonb_build_object(
      'username', p.profile->>'username',
      'displayName', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ?| array['displayName','name','preferredName']) then coalesce(p.profile->>'displayName', p.profile->>'name', p.profile->>'preferredName') end,
      'bio', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bio') then p.profile->>'bio' end,
      'pronouns', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'pronouns') then p.profile->>'pronouns' end,
      'location', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'location') then p.profile->>'location' end,
      'photoURL', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoURL') then p.profile->>'photoURL' end,
      'bannerURL', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerURL') then p.profile->>'bannerURL' end,
      'profileTheme', p.profile->>'profileTheme',
      'profileLayout', p.profile->>'profileLayout',
      'interests', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'interests') then p.profile->'interests' end,
      'highlights', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'highlights') then p.profile->'highlights' end,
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
grant execute on function public.get_public_little_things_profile(text) to anon, authenticated;
revoke all on function public.search_public_little_things_profiles(text, integer) from public;
grant execute on function public.search_public_little_things_profiles(text, integer) to anon, authenticated;
