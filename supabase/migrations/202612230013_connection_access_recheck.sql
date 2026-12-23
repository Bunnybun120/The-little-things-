-- Keep read receipts and game responses scoped to a currently accepted connection.
drop policy if exists "recipients mark revealed secrets opened" on public.little_things_secrets;
create policy "recipients mark revealed secrets opened" on public.little_things_secrets
  for update to authenticated using (
    recipient_id = (select auth.uid())
    and (reveal_at is null or reveal_at <= now())
    and exists (
      select 1 from public.little_things_connections c
      where c.id = connection_id and c.status = 'accepted'
        and ((c.inviter_id = (select auth.uid()) and c.invitee_id = sender_id)
          or (c.invitee_id = (select auth.uid()) and c.inviter_id = sender_id))
    )
  )
  with check (recipient_id = (select auth.uid()));

drop policy if exists "recipients mark surprises opened" on public.little_things_scheduled_surprises;
create policy "recipients mark surprises opened" on public.little_things_scheduled_surprises
  for update to authenticated using (
    recipient_id = (select auth.uid()) and deliver_at <= now()
    and exists (
      select 1 from public.little_things_connections c
      where c.id = connection_id and c.status = 'accepted'
        and ((c.inviter_id = (select auth.uid()) and c.invitee_id = sender_id)
          or (c.invitee_id = (select auth.uid()) and c.inviter_id = sender_id))
    )
  )
  with check (recipient_id = (select auth.uid()));

drop policy if exists "players see own or completed round responses" on public.little_things_game_responses;
create policy "players see own or completed round responses" on public.little_things_game_responses
  for select to authenticated using (
    user_id = (select auth.uid()) or exists (
      select 1 from public.little_things_game_rounds r
      join public.little_things_connections c on c.id = r.connection_id
      join public.little_things_game_responses other on other.round_id = r.id
        and other.user_id <> (select auth.uid())
      where r.id = round_id and c.status = 'accepted'
        and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
    )
  );
