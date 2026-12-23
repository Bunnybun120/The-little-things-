-- Safe, content-free inbox events let the app show realtime badges without
-- exposing sealed letter/secret bodies through Postgres Changes.
create table if not exists public.little_things_inbox_events (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.little_things_connections(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in ('letter','secret','surprise')),
  message_id uuid not null,
  reveal_at timestamptz,
  reveal_date date,
  created_at timestamptz not null default now(),
  opened_at timestamptz,
  unique(event_type,message_id)
);
create index if not exists little_things_inbox_events_recipient_idx
  on public.little_things_inbox_events(connection_id,recipient_id,created_at desc);
alter table public.little_things_inbox_events enable row level security;
grant select on public.little_things_inbox_events to authenticated;
create policy "recipients read their content-free inbox events" on public.little_things_inbox_events
  for select to authenticated using (
    recipient_id = (select auth.uid()) and exists (
      select 1 from public.little_things_connections c
      where c.id = connection_id and c.status = 'accepted'
        and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
    )
  );

create or replace function public.sync_little_things_letter_event()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_connection_id uuid;
begin
  if tg_op = 'DELETE' then
    delete from public.little_things_inbox_events where event_type='letter' and message_id=old.id;
    return old;
  end if;
  if tg_op = 'INSERT' then
    select c.id into v_connection_id from public.little_things_connections c
    where c.status='accepted' and ((c.inviter_id=new.sender_id and c.invitee_id=new.recipient_id)
      or (c.invitee_id=new.sender_id and c.inviter_id=new.recipient_id)) limit 1;
    if v_connection_id is not null then
      insert into public.little_things_inbox_events(connection_id,recipient_id,event_type,message_id,reveal_date,created_at)
      values(v_connection_id,new.recipient_id,'letter',new.id,new.reveal_at,new.created_at)
      on conflict(event_type,message_id) do update set reveal_date=excluded.reveal_date;
    end if;
  else
    update public.little_things_inbox_events set opened_at=new.opened_at
      where event_type='letter' and message_id=new.id;
  end if;
  return new;
end $$;

create or replace function public.sync_little_things_secret_event()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'DELETE' then
    delete from public.little_things_inbox_events where event_type='secret' and message_id=old.id;
    return old;
  end if;
  if tg_op = 'INSERT' then
    insert into public.little_things_inbox_events(connection_id,recipient_id,event_type,message_id,reveal_at,created_at)
    values(new.connection_id,new.recipient_id,'secret',new.id,new.reveal_at,new.created_at)
    on conflict(event_type,message_id) do update set reveal_at=excluded.reveal_at;
  else
    update public.little_things_inbox_events set opened_at=new.opened_at
      where event_type='secret' and message_id=new.id;
  end if;
  return new;
end $$;

create or replace function public.sync_little_things_surprise_event()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'DELETE' then
    delete from public.little_things_inbox_events where event_type='surprise' and message_id=old.id;
    return old;
  end if;
  if tg_op = 'INSERT' then
    insert into public.little_things_inbox_events(connection_id,recipient_id,event_type,message_id,reveal_at,created_at)
    values(new.connection_id,new.recipient_id,'surprise',new.id,new.deliver_at,new.created_at)
    on conflict(event_type,message_id) do update set reveal_at=excluded.reveal_at;
  else
    update public.little_things_inbox_events set opened_at=new.opened_at
      where event_type='surprise' and message_id=new.id;
  end if;
  return new;
end $$;

revoke all on function public.sync_little_things_letter_event() from public,anon,authenticated;
revoke all on function public.sync_little_things_secret_event() from public,anon,authenticated;
revoke all on function public.sync_little_things_surprise_event() from public,anon,authenticated;

drop trigger if exists little_things_letter_inbox_event on public.little_things_delivered_letters;
create trigger little_things_letter_inbox_event after insert or update of opened_at or delete
  on public.little_things_delivered_letters for each row execute function public.sync_little_things_letter_event();
drop trigger if exists little_things_secret_inbox_event on public.little_things_secrets;
create trigger little_things_secret_inbox_event after insert or update of opened_at or delete
  on public.little_things_secrets for each row execute function public.sync_little_things_secret_event();
drop trigger if exists little_things_surprise_inbox_event on public.little_things_scheduled_surprises;
create trigger little_things_surprise_inbox_event after insert or update of opened_at or delete
  on public.little_things_scheduled_surprises for each row execute function public.sync_little_things_surprise_event();

-- Never stream sealed message rows themselves; only the safe inbox metadata table.
do $$
begin
  if exists (select 1 from pg_publication where pubname='supabase_realtime') then
    if exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='little_things_delivered_letters') then
      execute 'alter publication supabase_realtime drop table public.little_things_delivered_letters';
    end if;
    if exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='little_things_secrets') then
      execute 'alter publication supabase_realtime drop table public.little_things_secrets';
    end if;
    if exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='little_things_scheduled_surprises') then
      execute 'alter publication supabase_realtime drop table public.little_things_scheduled_surprises';
    end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='little_things_inbox_events') then
      execute 'alter publication supabase_realtime add table public.little_things_inbox_events';
    end if;
  end if;
end
$$;
