drop policy if exists "admins update respondent answers" on public.answers;
create policy "admins update respondent answers" on public.answers
for update to authenticated
using ((select has_role((select auth.uid()), 'admin'::app_role)))
with check ((select has_role((select auth.uid()), 'admin'::app_role)));

drop policy if exists "admins update bonus game answers" on public.bonus_game_answers;
create policy "admins update bonus game answers" on public.bonus_game_answers
for update to authenticated
using ((select has_role((select auth.uid()), 'admin'::app_role)))
with check ((select has_role((select auth.uid()), 'admin'::app_role)));
