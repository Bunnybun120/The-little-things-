-- Extend the public profile allowlist while enforcing each field's privacy toggle.
-- Only explicitly shared fields are returned to anonymous visitors.
create or replace function public.get_public_little_things_profile(p_username text)
returns table(username text, profile jsonb)
language sql security definer set search_path=public,pg_temp set row_security=off stable
as $$
select p.profile->>'username', jsonb_strip_nulls(jsonb_build_object(
'username',p.profile->>'username',
'displayName',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ?| array['displayName','name','preferredName']) then coalesce(p.profile->>'displayName',p.profile->>'name',p.profile->>'preferredName') end,
'bio',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bio') then p.profile->>'bio' end,
'status',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'status') then p.profile->>'status' end,
'pronouns',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'pronouns') then p.profile->>'pronouns' end,
'location',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'location') then p.profile->>'location' end,
'photoURL',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoURL') then p.profile->>'photoURL' end,
'bannerURL',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerURL') then p.profile->>'bannerURL' end,
'bannerPosition',p.profile->>'bannerPosition',
'profileTheme',p.profile->>'profileTheme','profileLayout',p.profile->>'profileLayout',
'profileBackgroundColor',p.profile->>'profileBackgroundColor',
'profileSurfaceColor',p.profile->>'profileSurfaceColor',
'profileAccentColor',p.profile->>'profileAccentColor',
'profileTextColor',p.profile->>'profileTextColor',
'interests',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'interests') then p.profile->'interests' end,
'highlights',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'highlights') then p.profile->'highlights' end,
'socialLinks',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'publicSocialLinks') then p.profile->'publicSocialLinks' end,
'age',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'age') then p.profile->>'age' end,
'birthday',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'birthday') then p.profile->>'birthday' end,
'importantDate',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'importantDate') then p.profile->>'importantDate' end,
'hobbies',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'hobbies') then p.profile->>'hobbies' end,
'favorites',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'favorites') then p.profile->>'favorites' end,
'personalityStyle',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'personalityStyle') then p.profile->>'personalityStyle' end,
'lifestyle',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'lifestyle') then p.profile->>'lifestyle' end,
'values',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'values') then p.profile->>'values' end,
'music',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'music') then p.profile->>'music' end,
'filmsBooks',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'filmsBooks') then p.profile->>'filmsBooks' end,
'funFacts',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'funFacts') then p.profile->>'funFacts' end,
'thingsToKnow',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'thingsToKnow') then p.profile->>'thingsToKnow' end,
'appearance',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'appearance') then p.profile->>'appearance' end,
'bodyType',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bodyType') then p.profile->>'bodyType' end,
'height',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'height') then p.profile->>'height' end,
'style',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'style') then p.profile->>'style' end,
'loveLanguage',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'loveLanguage') then p.profile->>'loveLanguage' end,
'conflictStyle',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'conflictStyle') then p.profile->>'conflictStyle' end,
'affection',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'affection') then p.profile->>'affection' end,
'idealRelationship',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'idealRelationship') then p.profile->>'idealRelationship' end,
'greenFlags',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'greenFlags') then p.profile->>'greenFlags' end,
'dealbreakers',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'dealbreakers') then p.profile->>'dealbreakers' end,
'boundaries',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'boundaries') then p.profile->>'boundaries' end,
'relationshipHistory',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'relationshipHistory') then p.profile->>'relationshipHistory' end,
'religion',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'religion') then p.profile->>'religion' end,
'children',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'children') then p.profile->>'children' end,
'marriage',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'marriage') then p.profile->>'marriage' end,
'politicalValues',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'politicalValues') then p.profile->>'politicalValues' end,
'photoPreferences',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoPreferences') then p.profile->>'photoPreferences' end
))
from public.little_things_profiles p
where p.visibility='public' and lower(p.profile->>'username')=lower(trim(p_username)) limit 1;
$$;

create or replace function public.search_public_little_things_profiles(p_query text default '',p_limit integer default 24)
returns table(username text,profile jsonb)
language sql security definer set search_path=public,pg_temp set row_security=off stable
as $$
select p.profile->>'username', jsonb_strip_nulls(jsonb_build_object(
'username',p.profile->>'username',
'displayName',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ?| array['displayName','name','preferredName']) then coalesce(p.profile->>'displayName',p.profile->>'name',p.profile->>'preferredName') end,
'bio',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bio') then p.profile->>'bio' end,
'pronouns',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'pronouns') then p.profile->>'pronouns' end,
'location',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'location') then p.profile->>'location' end,
'photoURL',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoURL') then p.profile->>'photoURL' end,
'bannerURL',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerURL') then p.profile->>'bannerURL' end,
'bannerPosition',p.profile->>'bannerPosition',
'profileTheme',p.profile->>'profileTheme','profileLayout',p.profile->>'profileLayout',
'profileBackgroundColor',p.profile->>'profileBackgroundColor',
'profileSurfaceColor',p.profile->>'profileSurfaceColor',
'profileAccentColor',p.profile->>'profileAccentColor',
'profileTextColor',p.profile->>'profileTextColor',
'interests',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'interests') then p.profile->'interests' end,
'status',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'status') then p.profile->>'status' end,
'highlights',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'highlights') then p.profile->'highlights' end,
'socialLinks',case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'publicSocialLinks') then p.profile->'publicSocialLinks' end
))
from public.little_things_profiles p where p.visibility='public' and nullif(trim(p.profile->>'username'),'') is not null
and (nullif(trim(coalesce(p_query,'')),'') is null
or coalesce(p.profile->>'username','') ilike '%'||left(trim(p_query),48)||'%'
or (not (coalesce(p.profile->'privateFields','[]'::jsonb) ?| array['displayName','name','preferredName']) and coalesce(p.profile->>'displayName',p.profile->>'name',p.profile->>'preferredName','') ilike '%'||left(trim(p_query),48)||'%')
or (not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bio') and coalesce(p.profile->>'bio','') ilike '%'||left(trim(p_query),48)||'%'))
order by lower(coalesce(p.profile->>'displayName',p.profile->>'name',p.profile->>'username'))
limit greatest(1,least(coalesce(p_limit,24),48));
$$;
revoke all on function public.get_public_little_things_profile(text) from public;
grant execute on function public.get_public_little_things_profile(text) to anon,authenticated;
revoke all on function public.search_public_little_things_profiles(text,integer) from public;
grant execute on function public.search_public_little_things_profiles(text,integer) to anon,authenticated;
