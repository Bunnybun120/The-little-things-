-- Tighten write permissions and keep all mutable rows inside their accepted connection.
revoke update on public.little_things_scheduled_surprises from anon, authenticated;
grant update (opened_at) on public.little_things_scheduled_surprises to authenticated;

drop policy if exists "authors manage calendar events" on public.little_things_calendar_events;
create policy "authors manage calendar events" on public.little_things_calendar_events
  for update to authenticated using (creator_id = (select auth.uid()))
  with check (creator_id = (select auth.uid()) and exists (
    select 1 from public.little_things_connections c where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  ));

drop policy if exists "authors edit scrapbook entries" on public.little_things_scrapbook_entries;
create policy "authors edit scrapbook entries" on public.little_things_scrapbook_entries
  for update to authenticated using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()) and exists (
    select 1 from public.little_things_connections c where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  ));

drop policy if exists "owners update daily answers" on public.little_things_daily_answers;
create policy "owners update daily answers" on public.little_things_daily_answers
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.little_things_daily_prompts p
    join public.little_things_connections c on c.id = p.connection_id
    where p.id = prompt_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  ));

drop policy if exists "players edit their own response" on public.little_things_game_responses;
create policy "players edit their own response" on public.little_things_game_responses
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.little_things_game_rounds r
    join public.little_things_connections c on c.id = r.connection_id
    where r.id = round_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  ));
