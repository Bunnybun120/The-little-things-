create or replace function private.can_view_public_profile_media(p_owner_id text, p_path text)
returns boolean language sql stable security definer
set search_path = public, pg_temp set row_security = off
as $$
  select exists (
    select 1 from public.little_things_profiles p
    where p.user_id::text = p_owner_id and p.visibility = 'public'
      and (
        (not (coalesce(p.profile->'privateFields', '[]'::jsonb) ? 'photoURL') and nullif(p.profile->>'photoPath', '') = p_path)
        or
        (not (coalesce(p.profile->'privateFields', '[]'::jsonb) ? 'bannerURL') and nullif(p.profile->>'bannerPath', '') = p_path)
      )
  );
$$;
revoke all on function private.can_view_public_profile_media(text, text) from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.can_view_public_profile_media(text, text) to anon, authenticated;

create or replace function public.get_public_little_things_profile_media(p_username text)
returns table(photo_path text, banner_path text)
language sql stable security definer
set search_path = public, pg_temp set row_security = off
as $$
  select
    case when not (coalesce(p.profile->'privateFields', '[]'::jsonb) ? 'photoURL') then nullif(p.profile->>'photoPath', '') end,
    case when not (coalesce(p.profile->'privateFields', '[]'::jsonb) ? 'bannerURL') then nullif(p.profile->>'bannerPath', '') end
  from public.little_things_profiles p
  where p.visibility = 'public' and lower(p.profile->>'username') = lower(trim(p_username))
  limit 1;
$$;
revoke all on function public.get_public_little_things_profile_media(text) from public;
grant execute on function public.get_public_little_things_profile_media(text) to anon, authenticated;

create or replace function public.search_public_little_things_profiles(p_query text default '', p_limit integer default 24)
returns table(username text, profile jsonb)
language sql security definer
set search_path = public, pg_temp set row_security = off stable
as $$
  select p.profile->>'username',
    jsonb_strip_nulls(jsonb_build_object(
      'username', p.profile->>'username',
      'displayName', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ?| array['displayName','name','preferredName']) then coalesce(p.profile->>'displayName',p.profile->>'name',p.profile->>'preferredName') end,
      'bio', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bio') then p.profile->>'bio' end,
      'pronouns', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'pronouns') then p.profile->>'pronouns' end,
      'location', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'location') then p.profile->>'location' end,
      'photoURL', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoURL') then p.profile->>'photoURL' end,
      'photoPath', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'photoURL') then p.profile->>'photoPath' end,
      'bannerURL', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerURL') then p.profile->>'bannerURL' end,
      'bannerPath', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bannerURL') then p.profile->>'bannerPath' end,
      'profileTheme', p.profile->>'profileTheme',
      'profileLayout', p.profile->>'profileLayout',
      'interests', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'interests') then p.profile->'interests' end,
      'highlights', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'highlights') then p.profile->'highlights' end,
      'socialLinks', case when not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'publicSocialLinks') then p.profile->'publicSocialLinks' end
    ))
  from public.little_things_profiles p
  where p.visibility = 'public' and nullif(trim(p.profile->>'username'), '') is not null
    and (
      nullif(trim(coalesce(p_query, '')), '') is null
      or coalesce(p.profile->>'username', '') ilike '%' || left(trim(p_query), 48) || '%'
      or (not (coalesce(p.profile->'privateFields','[]'::jsonb) ?| array['displayName','name','preferredName']) and coalesce(p.profile->>'displayName',p.profile->>'name',p.profile->>'preferredName','') ilike '%' || left(trim(p_query), 48) || '%')
      or (not (coalesce(p.profile->'privateFields','[]'::jsonb) ? 'bio') and coalesce(p.profile->>'bio','') ilike '%' || left(trim(p_query), 48) || '%')
    )
  order by lower(coalesce(p.profile->>'displayName',p.profile->>'name',p.profile->>'username'))
  limit greatest(1, least(coalesce(p_limit, 24), 48));
$$;
revoke all on function public.search_public_little_things_profiles(text, integer) from public;
grant execute on function public.search_public_little_things_profiles(text, integer) to anon, authenticated;

update storage.buckets set public = false where id = 'little-things-public-profile-media';

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='owners read legacy public profile images for migration') then
    create policy "owners read legacy public profile images for migration" on storage.objects for select to authenticated
    using (bucket_id='little-things-public-profile-media' and (storage.foldername(name))[1]=(select auth.uid())::text);
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='public visitors read explicitly shared private profile images') then
    create policy "public visitors read explicitly shared private profile images" on storage.objects for select to anon, authenticated
    using (bucket_id='little-things-profile-media' and private.can_view_public_profile_media((storage.foldername(name))[1], name));
  end if;
end
$$;
