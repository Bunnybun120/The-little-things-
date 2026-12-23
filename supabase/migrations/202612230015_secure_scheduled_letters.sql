-- Scheduled letters must not be readable through the table API before their reveal date.
revoke select on public.little_things_delivered_letters from anon, authenticated;
grant select (id, sender_id, recipient_id, open_when, reveal_at, opened_at, created_at)
  on public.little_things_delivered_letters to authenticated;

create or replace function public.list_little_things_delivered_letters()
returns table (
  id uuid,
  sender_id uuid,
  recipient_id uuid,
  title text,
  open_when text,
  body text,
  reveal_at date,
  opened_at timestamptz,
  created_at timestamptz
)
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select
    l.id,
    l.sender_id,
    l.recipient_id,
    case when l.sender_id = (select auth.uid()) or l.reveal_at is null or l.reveal_at <= current_date then l.title else null end,
    l.open_when,
    case when l.sender_id = (select auth.uid()) or l.reveal_at is null or l.reveal_at <= current_date then l.body else null end,
    l.reveal_at,
    l.opened_at,
    l.created_at
  from public.little_things_delivered_letters l
  where ((l.sender_id = (select auth.uid()) and exists (
      select 1 from public.little_things_connections c where c.status = 'accepted'
        and ((c.inviter_id = (select auth.uid()) and c.invitee_id = l.recipient_id)
          or (c.invitee_id = (select auth.uid()) and c.inviter_id = l.recipient_id))
    ))
    or (l.recipient_id = (select auth.uid()) and exists (
      select 1 from public.little_things_connections c where c.status = 'accepted'
        and ((c.inviter_id = (select auth.uid()) and c.invitee_id = l.sender_id)
          or (c.invitee_id = (select auth.uid()) and c.inviter_id = l.sender_id))
    )))
  order by l.created_at desc;
$$;
revoke all on function public.list_little_things_delivered_letters() from public, anon;
grant execute on function public.list_little_things_delivered_letters() to authenticated;
