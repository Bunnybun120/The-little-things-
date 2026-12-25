create or replace function public.get_public_little_things_profile(p_username text)
returns table(username text, profile jsonb)
language sql stable security definer
set search_path = public, pg_temp
set row_security = off
as $function$
select p.profile->>'username', jsonb_strip_nulls(jsonb_build_object(
  'username',p.profile->>'username',
  'displayName',case
    when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'displayName') then nullif(trim(p.profile->>'displayName'),'')
    when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'name') then nullif(trim(p.profile->>'name'),'')
    when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'preferredName') then nullif(trim(p.profile->>'preferredName'),'')
    else null end,
  'bio',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bio') then p.profile->>'bio' end,
  'pronouns',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'pronouns') then p.profile->>'pronouns' end,
  'location',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'location') then p.profile->>'location' end,
  'photoURL',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoURL') then p.profile->>'photoURL' end,
  'bannerURL',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerURL') then p.profile->>'bannerURL' end,
  'bannerPosition',p.profile->>'bannerPosition',
  'profileTheme',p.profile->>'profileTheme',
  'profileLayout',p.profile->>'profileLayout',
  'interests',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'interests') then p.profile->'interests' end,
  'highlights',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'highlights') then p.profile->'highlights' end,
  'socialLinks',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'publicSocialLinks') then p.profile->'publicSocialLinks' end))
from public.little_things_profiles p
where p.visibility='public' and lower(p.profile->>'username')=lower(trim(p_username))
limit 1;
$function$;

create or replace function public.search_public_little_things_profiles(p_query text default '',p_limit integer default 24)
returns table(username text, profile jsonb)
language sql stable security definer
set search_path = public, pg_temp
set row_security = off
as $function$
select p.profile->>'username',jsonb_strip_nulls(jsonb_build_object(
  'username',p.profile->>'username',
  'displayName',case
    when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'displayName') then nullif(trim(p.profile->>'displayName'),'')
    when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'name') then nullif(trim(p.profile->>'name'),'')
    when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'preferredName') then nullif(trim(p.profile->>'preferredName'),'')
    else null end,
  'bio',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bio') then p.profile->>'bio' end,
  'pronouns',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'pronouns') then p.profile->>'pronouns' end,
  'location',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'location') then p.profile->>'location' end,
  'photoURL',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoURL') then p.profile->>'photoURL' end,
  'bannerURL',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerURL') then p.profile->>'bannerURL' end,
  'bannerPosition',p.profile->>'bannerPosition',
  'profileTheme',p.profile->>'profileTheme','profileLayout',p.profile->>'profileLayout',
  'interests',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'interests') then p.profile->'interests' end,
  'highlights',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'highlights') then p.profile->'highlights' end,
  'socialLinks',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'publicSocialLinks') then p.profile->'publicSocialLinks' end))
from public.little_things_profiles p
where p.visibility='public' and nullif(trim(p.profile->>'username'),'') is not null
and (
  nullif(trim(coalesce(p_query,'')),'') is null
  or coalesce(p.profile->>'username','') ilike '%'||left(trim(p_query),48)||'%'
  or (not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'displayName') and coalesce(p.profile->>'displayName','') ilike '%'||left(trim(p_query),48)||'%')
  or (not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'name') and coalesce(p.profile->>'name','') ilike '%'||left(trim(p_query),48)||'%')
  or (not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'preferredName') and coalesce(p.profile->>'preferredName','') ilike '%'||left(trim(p_query),48)||'%')
  or (not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bio') and coalesce(p.profile->>'bio','') ilike '%'||left(trim(p_query),48)||'%'))
order by lower(coalesce(
  case
    when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'displayName') then nullif(trim(p.profile->>'displayName'),'')
    when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'name') then nullif(trim(p.profile->>'name'),'')
    when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'preferredName') then nullif(trim(p.profile->>'preferredName'),'')
    else null end,
  p.profile->>'username'))
limit greatest(1,least(coalesce(p_limit,24),48));
$function$;
