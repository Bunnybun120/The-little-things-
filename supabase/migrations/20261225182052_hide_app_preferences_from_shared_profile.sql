create or replace function public.get_little_things_profile(p_user_id uuid)
returns table(profile jsonb, visibility text)
language sql stable security definer
set search_path = public, pg_temp
set row_security = off
as $function$
  select
    case
      when p.user_id = (select auth.uid()) then p.profile
      else
        (p.profile
          - coalesce(array(
              select jsonb_array_elements_text(
                case when jsonb_typeof(p.profile->'privateFields') = 'array'
                  then p.profile->'privateFields' else '[]'::jsonb end
              )
            ), array[]::text[])
          - 'privateFields'
          - array['appAccentColor','appContentWidth','appDensity','appMotion','appNavOrder']::text[]
          - case
              when coalesce(p.profile->'privateFields', '[]'::jsonb) ? 'galleryPaths'
                then array['galleryCaptions']::text[]
              else array[]::text[]
            end
          - case
              when p.profile->>'shareGallery' = 'true'
                then array[]::text[]
              else array['galleryPaths','galleryCaptions']::text[]
            end)
    end,
    p.visibility
  from public.little_things_profiles p
  where p.user_id = p_user_id
    and (select auth.uid()) is not null
    and (
      p.user_id = (select auth.uid())
      or (
        p.visibility = 'connected'
        and exists (
          select 1
          from public.little_things_connections c
          where c.status = 'accepted'
            and (
              (c.inviter_id = (select auth.uid()) and c.invitee_id = p.user_id)
              or (c.invitee_id = (select auth.uid()) and c.inviter_id = p.user_id)
            )
        )
      )
    );
$function$;
