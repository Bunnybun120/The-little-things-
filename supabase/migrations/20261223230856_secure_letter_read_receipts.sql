drop policy if exists "recipient marks delivered letter opened" on public.little_things_delivered_letters;
create policy "recipient marks delivered letter opened" on public.little_things_delivered_letters
  for update to authenticated using (
    recipient_id = (select auth.uid())
    and (reveal_at is null or reveal_at <= current_date)
    and exists (
      select 1 from public.little_things_connections c
      where c.status='accepted'
        and ((c.inviter_id=(select auth.uid()) and c.invitee_id=sender_id)
          or (c.invitee_id=(select auth.uid()) and c.inviter_id=sender_id))
    )
  )
  with check (
    recipient_id = (select auth.uid())
    and (reveal_at is null or reveal_at <= current_date)
    and exists (
      select 1 from public.little_things_connections c
      where c.status='accepted'
        and ((c.inviter_id=(select auth.uid()) and c.invitee_id=sender_id)
          or (c.invitee_id=(select auth.uid()) and c.inviter_id=sender_id))
    )
  );
