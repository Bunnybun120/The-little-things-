-- Collapse overlapping UPDATE policies while preserving the owner/admin
-- authorization paths. Make profile SELECT access explicit so owners and
-- connected viewers share one policy without widening write permissions.

drop policy if exists "admins update respondent answers" on public.answers;
drop policy if exists "update own answers" on public.answers;
create policy "owners and admins update respondent answers"
  on public.answers
  for update
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select has_role((select auth.uid()), 'admin'::app_role))
  )
  with check (
    user_id = (select auth.uid())
    or (select has_role((select auth.uid()), 'admin'::app_role))
  );

drop policy if exists "admins update bonus game answers" on public.bonus_game_answers;
drop policy if exists "users update own bonus game answers" on public.bonus_game_answers;
create policy "owners and admins update bonus game answers"
  on public.bonus_game_answers
  for update
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select has_role((select auth.uid()), 'admin'::app_role))
  )
  with check (
    user_id = (select auth.uid())
    or (select has_role((select auth.uid()), 'admin'::app_role))
  );

drop policy if exists "connected people read shared profiles" on public.little_things_profiles;
drop policy if exists "owners manage their profile" on public.little_things_profiles;

create policy "owners and connected people read profiles"
  on public.little_things_profiles
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (
      visibility = 'connected'
      and exists (
        select 1
        from public.little_things_connections c
        where c.status = 'accepted'
          and (
            (c.inviter_id = (select auth.uid()) and c.invitee_id = little_things_profiles.user_id)
            or
            (c.invitee_id = (select auth.uid()) and c.inviter_id = little_things_profiles.user_id)
          )
      )
    )
  );

create policy "owners insert their profile"
  on public.little_things_profiles
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "owners update their profile"
  on public.little_things_profiles
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "owners delete their profile"
  on public.little_things_profiles
  for delete
  to authenticated
  using (user_id = (select auth.uid()));
