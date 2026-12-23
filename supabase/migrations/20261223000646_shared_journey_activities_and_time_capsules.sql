create table if not exists public.little_things_journey_items (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.little_things_connections(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  item_type text not null check (item_type in ('confession','noticed','tradition','time_capsule','postcard','inside_joke','case_file','interrogation','challenge')),
  title text not null,
  body text not null default '',
  reveal_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists little_things_journey_connection_idx on public.little_things_journey_items(connection_id,created_at desc);
alter table public.little_things_journey_items enable row level security;
grant select,insert,update,delete on public.little_things_journey_items to authenticated;
create policy "connected people read journey keepsakes" on public.little_things_journey_items for select to authenticated
using (exists (select 1 from public.little_things_connections c where c.id=connection_id and c.status='accepted' and ((select auth.uid())=c.inviter_id or (select auth.uid())=c.invitee_id)));
create policy "connected people add journey keepsakes" on public.little_things_journey_items for insert to authenticated
with check (author_id=(select auth.uid()) and exists (select 1 from public.little_things_connections c where c.id=connection_id and c.status='accepted' and ((select auth.uid())=c.inviter_id or (select auth.uid())=c.invitee_id)));
create policy "authors edit journey keepsakes" on public.little_things_journey_items for update to authenticated
using (author_id=(select auth.uid()) and exists (select 1 from public.little_things_connections c where c.id=connection_id and c.status='accepted' and ((select auth.uid())=c.inviter_id or (select auth.uid())=c.invitee_id)))
with check (author_id=(select auth.uid()));
create policy "authors remove journey keepsakes" on public.little_things_journey_items for delete to authenticated
using (author_id=(select auth.uid()));
