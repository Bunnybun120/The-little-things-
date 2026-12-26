create or replace function private.get_public_little_things_profile_media(p_username text)
returns table(photo_path text, banner_path text)
language sql stable security definer
set search_path = public, pg_temp
set row_security = off
as $$
  select
    case when not (coalesce(p.profile->'privateFields', '[]'::jsonb) ? 'photoURL') then nullif(p.profile->>'photoPath', '') end,
    case when not (coalesce(p.profile->'privateFields', '[]'::jsonb) ? 'bannerURL') then nullif(p.profile->>'bannerPath', '') end
  from public.little_things_profiles p
  where p.visibility = 'public' and lower(p.profile->>'username') = lower(trim(p_username))
  limit 1;
$$;
revoke all on function private.get_public_little_things_profile_media(text) from public;
grant execute on function private.get_public_little_things_profile_media(text) to anon, authenticated;

create or replace function public.get_public_little_things_profile_media(p_username text)
returns table(photo_path text, banner_path text)
language sql stable security invoker
set search_path = public, private, pg_temp
as $$
  select * from private.get_public_little_things_profile_media(p_username);
$$;
revoke all on function public.get_public_little_things_profile_media(text) from public;
grant execute on function public.get_public_little_things_profile_media(text) to anon, authenticated;
