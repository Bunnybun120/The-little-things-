create or replace function public.list_little_things_secrets(p_connection_id uuid)
returns table (
  id uuid,
  connection_id uuid,
  recipient_id uuid,
  title text,
  body text,
  anonymous boolean,
  reveal_at timestamptz,
  opened_at timestamptz,
  created_at timestamptz
)
language sql
security definer
set search_path = public, pg_temp
stable
as $$
  select
    s.id,
    s.connection_id,
    s.recipient_id,
    case when s.sender_id = (select auth.uid()) or s.reveal_at is null or s.reveal_at <= now() then s.title else null end,
    case when s.sender_id = (select auth.uid()) or s.reveal_at is null or s.reveal_at <= now() then s.body else null end,
    s.anonymous,
    s.reveal_at,
    s.opened_at,
    s.created_at
  from public.little_things_secrets s
  where s.connection_id = p_connection_id
    and exists (
      select 1 from public.little_things_connections c
      where c.id = p_connection_id
        and c.status = 'accepted'
        and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
    )
  order by s.created_at desc;
$$;

revoke all on function public.list_little_things_secrets(uuid) from public, anon;
grant execute on function public.list_little_things_secrets(uuid) to authenticated;
