-- Content-free inbox events let the app show realtime notifications and
-- read receipts without streaming sealed letter/secret bodies.
create table if not exists public.little_things_inbox_events (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.little_things_connections(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in ('letter','secret','surprise','letter_read','secret_read','surprise_read')),
  event_subtype text,
  message_id uuid not null,
  reveal_at timestamptz,
  reveal_date date,
  created_at timestamptz not null default now(),
  opened_at timestamptz,
  unique(event_type,message_id)
);
create index if not exists little_things_inbox_events_user_idx
  on public.little_things_inbox_events(connection_id,user_id,created_at desc);
alter table public.little_things_inbox_events enable row level security;
revoke all on public.little_things_inbox_events from anon, authenticated;
grant select on public.little_things_inbox_events to authenticated;
grant update (opened_at) on public.little_things_inbox_events to authenticated;
create policy "users read their content-free inbox events" on public.little_things_inbox_events
  for select to authenticated using (
    user_id = (select auth.uid()) and exists (
      select 1 from public.little_things_connections c
      where c.id = connection_id and c.status = 'accepted'
        and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
    )
  );
create policy "users mark their inbox events read" on public.little_things_inbox_events
  for update to authenticated using (user_id = (select auth.uid()) and exists (
    select 1 from public.little_things_connections c where c.id=connection_id and c.status='accepted'
      and (c.inviter_id=(select auth.uid()) or c.invitee_id=(select auth.uid()))
  ))
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.little_things_connections c where c.id=connection_id and c.status='accepted'
      and (c.inviter_id=(select auth.uid()) or c.invitee_id=(select auth.uid()))
  ));

create or replace function public.sync_little_things_letter_event()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_connection_id uuid;
begin
  if tg_op = 'DELETE' then
    delete from public.little_things_inbox_events where message_id=old.id and event_type in ('letter','letter_read');
    return old;
  end if;
  if tg_op = 'INSERT' then
    select c.id into v_connection_id from public.little_things_connections c
    where c.status='accepted' and ((c.inviter_id=new.sender_id and c.invitee_id=new.recipient_id)
      or (c.invitee_id=new.sender_id and c.inviter_id=new.recipient_id)) limit 1;
    if v_connection_id is not null then
      insert into public.little_things_inbox_events(connection_id,user_id,event_type,message_id,reveal_date,created_at)
      values(v_connection_id,new.recipient_id,'letter',new.id,new.reveal_at,new.created_at)
      on conflict(event_type,message_id) do update set reveal_date=excluded.reveal_date;
    end if;
  else
    select c.id into v_connection_id from public.little_things_connections c
    where c.status='accepted' and ((c.inviter_id=new.sender_id and c.invitee_id=new.recipient_id)
      or (c.invitee_id=new.sender_id and c.inviter_id=new.recipient_id)) limit 1;
    update public.little_things_inbox_events set opened_at=new.opened_at
      where user_id=new.recipient_id and event_type='letter' and message_id=new.id;
    if new.opened_at is not null and old.opened_at is null then
      update public.little_things_inbox_events set opened_at=null
        where user_id=new.sender_id and event_type='letter_read' and message_id=new.id;
      insert into public.little_things_inbox_events(connection_id,user_id,event_type,message_id,created_at)
      values(v_connection_id,new.sender_id,'letter_read',new.id,now())
      on conflict(event_type,message_id) do nothing;
    end if;
  end if;
  return new;
end $$;

create or replace function public.sync_little_things_secret_event()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'DELETE' then
    delete from public.little_things_inbox_events where message_id=old.id and event_type in ('secret','secret_read');
    return old;
  end if;
  if tg_op = 'INSERT' then
    insert into public.little_things_inbox_events(connection_id,user_id,event_type,message_id,reveal_at,created_at)
    values(new.connection_id,new.recipient_id,'secret',new.id,new.reveal_at,new.created_at)
    on conflict(event_type,message_id) do update set reveal_at=excluded.reveal_at;
  else
    update public.little_things_inbox_events set opened_at=new.opened_at
      where user_id=new.recipient_id and event_type='secret' and message_id=new.id;
    if new.opened_at is not null and old.opened_at is null then
      insert into public.little_things_inbox_events(connection_id,user_id,event_type,message_id,created_at)
      values(new.connection_id,new.sender_id,'secret_read',new.id,now())
      on conflict(event_type,message_id) do nothing;
    end if;
  end if;
  return new;
end $$;

create or replace function public.sync_little_things_surprise_event()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'DELETE' then
    delete from public.little_things_inbox_events where message_id=old.id and event_type in ('surprise','surprise_read');
    return old;
  end if;
  if tg_op = 'INSERT' then
    insert into public.little_things_inbox_events(connection_id,user_id,event_type,event_subtype,message_id,reveal_at,created_at)
    values(new.connection_id,new.recipient_id,'surprise',new.surprise_type,new.id,new.deliver_at,new.created_at)
    on conflict(event_type,message_id) do update set reveal_at=excluded.reveal_at,event_subtype=excluded.event_subtype;
  else
    update public.little_things_inbox_events set opened_at=new.opened_at
      where user_id=new.recipient_id and event_type='surprise' and message_id=new.id;
    if new.opened_at is not null and old.opened_at is null then
      insert into public.little_things_inbox_events(connection_id,user_id,event_type,event_subtype,message_id,created_at)
      values(new.connection_id,new.sender_id,'surprise_read',new.surprise_type,new.id,now())
      on conflict(event_type,message_id) do nothing;
    end if;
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

-- Never stream private message rows themselves; only safe inbox metadata.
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
