create table if not exists public.little_things_secrets (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.little_things_connections(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null,
  anonymous boolean not null default false,
  reveal_at timestamptz,
  opened_at timestamptz,
  created_at timestamptz not null default now(),
  constraint little_things_secrets_not_self check (sender_id <> recipient_id),
  constraint little_things_secrets_content check (length(trim(title)) > 0 and length(trim(body)) > 0)
);

create index if not exists little_things_secrets_recipient_idx
  on public.little_things_secrets(recipient_id, created_at desc);
create index if not exists little_things_secrets_connection_idx
  on public.little_things_secrets(connection_id, created_at desc);

alter table public.little_things_secrets enable row level security;

-- Do not expose sender_id to recipients: anonymous notes must remain anonymous
-- at the database permission layer, not merely be hidden by the interface.
revoke all on public.little_things_secrets from anon, authenticated;
grant select (id, connection_id, recipient_id, title, body, anonymous, reveal_at, opened_at, created_at)
  on public.little_things_secrets to authenticated;
grant insert (connection_id, sender_id, recipient_id, title, body, anonymous, reveal_at)
  on public.little_things_secrets to authenticated;
grant update (opened_at) on public.little_things_secrets to authenticated;
grant delete on public.little_things_secrets to authenticated;

create policy "connected participants read their secret notes"
  on public.little_things_secrets for select to authenticated
  using (
    (select auth.uid()) = sender_id
    or (
      (select auth.uid()) = recipient_id
      and exists (
        select 1 from public.little_things_connections c
        where c.id = connection_id and c.status = 'accepted'
          and ((c.inviter_id = (select auth.uid()) and c.invitee_id = sender_id)
            or (c.invitee_id = (select auth.uid()) and c.inviter_id = sender_id))
      )
    )
  );

create policy "connected people send secret notes"
  on public.little_things_secrets for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and recipient_id <> (select auth.uid())
    and exists (
      select 1 from public.little_things_connections c
      where c.id = connection_id and c.status = 'accepted'
        and ((c.inviter_id = (select auth.uid()) and c.invitee_id = recipient_id)
          or (c.invitee_id = (select auth.uid()) and c.inviter_id = recipient_id))
    )
  );

create policy "recipients mark revealed secrets opened"
  on public.little_things_secrets for update to authenticated
  using (
    recipient_id = (select auth.uid())
    and (reveal_at is null or reveal_at <= now())
  )
  with check (recipient_id = (select auth.uid()));

create policy "senders remove their own secret notes"
  on public.little_things_secrets for delete to authenticated
  using (sender_id = (select auth.uid()));
