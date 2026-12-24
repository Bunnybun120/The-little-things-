-- Public profile directory: opt-in public visibility with a deliberately small safe-field allowlist.
alter table public.little_things_profiles
  drop constraint if exists little_things_profiles_visibility_check;
alter table public.little_things_profiles
  add constraint little_things_profiles_visibility_check
  check (visibility in ('private','connected','public'));

create unique index if not exists little_things_profiles_public_username_idx
  on public.little_things_profiles (lower(profile->>'username'))
  where visibility = 'public'
    and nullif(trim(profile->>'username'), '') is not null;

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
      'displayName', coalesce(p.profile->>'displayName', p.profile->>'name', p.profile->>'preferredName'),
      'bio', p.profile->>'bio',
      'pronouns', p.profile->>'pronouns',
      'photoURL', p.profile->>'photoURL',
      'bannerURL', p.profile->>'bannerURL',
      'profileTheme', p.profile->>'profileTheme',
      'profileLayout', p.profile->>'profileLayout',
      'interests', p.profile->'interests',
      'highlights', p.profile->'highlights',
      'socialLinks', p.profile->'publicSocialLinks'
    ))
  from public.little_things_profiles p
  where p.visibility = 'public'
    and lower(p.profile->>'username') = lower(trim(p_username))
  limit 1;
$$;

revoke all on function public.get_public_little_things_profile(text) from public;
grant execute on function public.get_public_little_things_profile(text) to anon, authenticated;


-- Searchable public directory. Only the same allowlisted fields as the single-profile
-- endpoint are returned; private answers and account identifiers are never exposed.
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
      'displayName', coalesce(p.profile->>'displayName', p.profile->>'name', p.profile->>'preferredName'),
      'bio', p.profile->>'bio',
      'pronouns', p.profile->>'pronouns',
      'photoURL', p.profile->>'photoURL',
      'bannerURL', p.profile->>'bannerURL',
      'profileTheme', p.profile->>'profileTheme',
      'profileLayout', p.profile->>'profileLayout',
      'interests', p.profile->'interests',
      'highlights', p.profile->'highlights',
      'socialLinks', p.profile->'publicSocialLinks'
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

revoke all on function public.search_public_little_things_profiles(text, integer) from public;
grant execute on function public.search_public_little_things_profiles(text, integer) to anon, authenticated;
