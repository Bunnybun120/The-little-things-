-- Harden public profile search defaults and keep profile media paths private.
-- Also ensure the game-response visibility helper only evaluates the caller's own response.

create or replace function public.search_public_little_things_profiles(
  p_query text default ''::text,
  p_limit integer default 24
)
returns table(username text, profile jsonb)
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
set row_security to 'off'
as $function$
  with public_profiles as (
    select
      p.*,
      coalesce(
        p.profile->'privateFields',
        to_jsonb(array[
          'name','status','bio','displayName','photoPath','photoURL','bannerURL',
          'bannerPath','publicSocialLinks','highlights','pronouns','interests',
          'preferredName','birthday','importantDate','anniversary','age','location',
          'hobbies','favorites','personalityStyle','lifestyle','values','music',
          'filmsBooks','funFacts','thingsToKnow','bodyType','height','appearance',
          'style','loveLanguage','conflictStyle','affection','idealRelationship',
          'greenFlags','dealbreakers','boundaries','relationshipHistory','religion',
          'conversion','abortion','lgbtq','children','marriage','politicalValues',
          'photoPreferences','socialLinks'
        ]::text[])
      ) as hidden_fields
    from public.little_things_profiles p
    where p.visibility = 'public'
      and nullif(trim(p.profile->>'username'), '') is not null
  )
  select
    p.profile->>'username',
    jsonb_strip_nulls(jsonb_build_object(
      'username', p.profile->>'username',
      'displayName', case when not (p.hidden_fields ?| array['displayName','name','preferredName'])
        then coalesce(p.profile->>'displayName',p.profile->>'name',p.profile->>'preferredName') end,
      'bio', case when not (p.hidden_fields ? 'bio') then p.profile->>'bio' end,
      'status', case when not (p.hidden_fields ? 'status') then p.profile->>'status' end,
      'pronouns', case when not (p.hidden_fields ? 'pronouns') then p.profile->>'pronouns' end,
      'location', case when not (p.hidden_fields ? 'location') then p.profile->>'location' end,
      'photoURL', case when not (p.hidden_fields ? 'photoURL') then p.profile->>'photoURL' end,
      'photoPath', case when not (p.hidden_fields ? 'photoPath') then p.profile->>'photoPath' end,
      'bannerURL', case when not (p.hidden_fields ? 'bannerURL') then p.profile->>'bannerURL' end,
      'bannerPath', case when not (p.hidden_fields ? 'bannerPath') then p.profile->>'bannerPath' end,
      'profileTheme', p.profile->>'profileTheme',
      'profileLayout', p.profile->>'profileLayout',
      'interests', case when not (p.hidden_fields ? 'interests') then p.profile->'interests' end,
      'highlights', case when not (p.hidden_fields ? 'highlights') then p.profile->'highlights' end,
      'socialLinks', case when not (p.hidden_fields ? 'publicSocialLinks') then p.profile->'publicSocialLinks' end
    ))
  from public_profiles p
  where
    nullif(trim(coalesce(p_query, '')), '') is null
    or p.profile->>'username' ilike '%' || left(trim(p_query), 48) || '%'
    or (
      not (p.hidden_fields ?| array['displayName','name','preferredName'])
      and coalesce(p.profile->>'displayName',p.profile->>'name',p.profile->>'preferredName','')
        ilike '%' || left(trim(p_query), 48) || '%'
    )
    or (
      not (p.hidden_fields ? 'bio')
      and coalesce(p.profile->>'bio','') ilike '%' || left(trim(p_query), 48) || '%'
    )
  order by lower(
    case
      when not (p.hidden_fields ?| array['displayName','name','preferredName'])
        then coalesce(p.profile->>'displayName',p.profile->>'name',p.profile->>'username')
      else p.profile->>'username'
    end
  )
  limit greatest(1, least(coalesce(p_limit, 24), 48));
$function$;

create or replace function public.little_things_can_view_game_response(
  p_round_id uuid,
  p_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
set row_security to 'off'
as $function$
  select
    (select auth.uid()) is not null
    and p_user_id = (select auth.uid())
    and exists (
      select 1
      from public.little_things_game_rounds r
      join public.little_things_connections c on c.id = r.connection_id
      where r.id = p_round_id
        and c.status = 'accepted'
        and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
        and exists (
          select 1 from public.little_things_game_responses mine
          where mine.round_id = r.id and mine.user_id = (select auth.uid())
        )
        and exists (
          select 1 from public.little_things_game_responses partner
          where partner.round_id = r.id and partner.user_id <> (select auth.uid())
        )
    );
$function$;
