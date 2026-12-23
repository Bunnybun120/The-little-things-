alter table public.little_things_connections
  add column if not exists relationship_stage text not null default 'strangers'
  check (relationship_stage in ('strangers','acquaintances','friends','something_more','our_world'));

create table if not exists public.little_things_stage_requests (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.little_things_connections(id) on delete cascade,
  requester_id uuid not null references auth.users(id) on delete cascade,
  target_stage text not null check (target_stage in ('acquaintances','friends','something_more','our_world')),
  status text not null default 'pending' check (status in ('pending','accepted','declined','withdrawn')),
  created_at timestamptz not null default now(),
  responded_at timestamptz
);
create index if not exists little_things_stage_requests_connection_idx on public.little_things_stage_requests(connection_id, created_at desc);
alter table public.little_things_stage_requests enable row level security;
grant select, insert on public.little_things_stage_requests to authenticated;
grant update(status) on public.little_things_stage_requests to authenticated;
create policy "connected participants read stage requests" on public.little_things_stage_requests for select to authenticated
using (exists (select 1 from public.little_things_connections c where c.id=connection_id and c.status='accepted' and ((select auth.uid())=c.inviter_id or (select auth.uid())=c.invitee_id)));
create policy "participants request a stage change" on public.little_things_stage_requests for insert to authenticated
with check (requester_id=(select auth.uid()) and exists (select 1 from public.little_things_connections c where c.id=connection_id and c.status='accepted' and ((select auth.uid())=c.inviter_id or (select auth.uid())=c.invitee_id)));
create policy "recipient responds to stage request" on public.little_things_stage_requests for update to authenticated
using (status='pending' and requester_id<>(select auth.uid()) and exists (select 1 from public.little_things_connections c where c.id=connection_id and c.status='accepted' and ((select auth.uid())=c.inviter_id or (select auth.uid())=c.invitee_id)))
with check (status in ('accepted','declined') and requester_id<>(select auth.uid()) and exists (select 1 from public.little_things_connections c where c.id=connection_id and c.status='accepted' and ((select auth.uid())=c.inviter_id or (select auth.uid())=c.invitee_id)));

create or replace function public.apply_little_things_stage_request()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
  if new.status='accepted' and old.status='pending' then
    update public.little_things_connections set relationship_stage=new.target_stage where id=new.connection_id and status='accepted';
    new.responded_at=now();
  elsif new.status='declined' and old.status='pending' then
    new.responded_at=now();
  end if;
  return new;
end;
$$;
revoke all on function public.apply_little_things_stage_request() from public,anon,authenticated;
drop trigger if exists apply_little_things_stage_request on public.little_things_stage_requests;
create trigger apply_little_things_stage_request before update of status on public.little_things_stage_requests for each row execute function public.apply_little_things_stage_request();

create table if not exists public.little_things_garden_entries (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.little_things_connections(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  entry_type text not null check (entry_type in ('seed','leaf','flower','memory','inside_joke','milestone')),
  title text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists little_things_garden_connection_idx on public.little_things_garden_entries(connection_id, created_at);
alter table public.little_things_garden_entries enable row level security;
grant select, insert, update, delete on public.little_things_garden_entries to authenticated;
create policy "connected people share their garden" on public.little_things_garden_entries for select to authenticated
using (exists (select 1 from public.little_things_connections c where c.id=connection_id and c.status='accepted' and ((select auth.uid())=c.inviter_id or (select auth.uid())=c.invitee_id)));
create policy "connected people add to their garden" on public.little_things_garden_entries for insert to authenticated
with check (author_id=(select auth.uid()) and exists (select 1 from public.little_things_connections c where c.id=connection_id and c.status='accepted' and ((select auth.uid())=c.inviter_id or (select auth.uid())=c.invitee_id)));
create policy "authors edit their garden entries" on public.little_things_garden_entries for update to authenticated
using (author_id=(select auth.uid()) and exists (select 1 from public.little_things_connections c where c.id=connection_id and c.status='accepted' and ((select auth.uid())=c.inviter_id or (select auth.uid())=c.invitee_id)))
with check (author_id=(select auth.uid()));
create policy "authors remove their garden entries" on public.little_things_garden_entries for delete to authenticated
using (author_id=(select auth.uid()));
