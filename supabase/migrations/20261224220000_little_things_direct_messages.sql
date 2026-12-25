-- Private one-to-one inbox for accepted Little Things connections.
create table if not exists public.little_things_direct_messages (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.little_things_connections(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 8000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint little_things_direct_messages_not_self check (sender_id <> recipient_id)
);

create index if not exists little_things_direct_messages_connection_created_idx
  on public.little_things_direct_messages(connection_id, created_at asc);
create index if not exists little_things_direct_messages_recipient_unread_idx
  on public.little_things_direct_messages(recipient_id, created_at desc)
  where read_at is null;

alter table public.little_things_direct_messages enable row level security;
revoke all on public.little_things_direct_messages from anon, public;
grant select, insert on public.little_things_direct_messages to authenticated;
grant update (read_at) on public.little_things_direct_messages to authenticated;

create policy "connected participants read their direct messages"
on public.little_things_direct_messages for select to authenticated
using (
  (select auth.uid()) in (sender_id, recipient_id)
  and exists (
    select 1 from public.little_things_connections c
    where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  )
);

create policy "connected participants send direct messages"
on public.little_things_direct_messages for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and sender_id <> recipient_id
  and exists (
    select 1 from public.little_things_connections c
    where c.id = connection_id and c.status = 'accepted'
      and (
        (c.inviter_id = sender_id and c.invitee_id = recipient_id)
        or (c.invitee_id = sender_id and c.inviter_id = recipient_id)
      )
  )
);

create policy "recipients mark direct messages as read"
on public.little_things_direct_messages for update to authenticated
using (
  recipient_id = (select auth.uid())
  and exists (
    select 1 from public.little_things_connections c
    where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  )
)
with check (
  recipient_id = (select auth.uid())
  and exists (
    select 1 from public.little_things_connections c
    where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  )
);

do $$
begin
  alter publication supabase_realtime add table public.little_things_direct_messages;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
