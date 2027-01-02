-- Expose presence presentation only alongside a publicly shared status.
-- The visual indicator's visibility is independent from the user's presence state.
create or replace function public.get_public_little_things_profile_presence(p_username text)
returns table(presence jsonb)
language sql
security definer
set search_path=public,pg_temp
set row_security=off
stable
as $$
  select jsonb_build_object(
    'statusPresenceShape', coalesce(nullif(p.profile->>'statusPresenceShape',''), 'dot'),
    'statusPresenceColor', p.profile->>'statusPresenceColor',
    'statusPresenceVisible', case
      when p.profile->>'statusPresenceVisible' in ('true','false')
      then (p.profile->>'statusPresenceVisible')::boolean
      else true
    end
  )
  from public.little_things_profiles p
  where p.visibility='public'
    and lower(p.profile->>'username')=lower(trim(p_username))
    and not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'status')
  limit 1;
$$;
revoke all on function public.get_public_little_things_profile_presence(text) from public;
grant execute on function public.get_public_little_things_profile_presence(text) to anon,authenticated;
