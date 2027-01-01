-- Durable shared creations for the mixtape, virtual bedroom, branching story,
-- memory quiz and private dictionary. Every row belongs to one accepted connection.
create table if not exists public.little_things_shared_creations (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.little_things_connections(id) on delete cascade,
  creator_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('mixtape','bedroom','story','dictionary','memory_quiz')),
  title text not null check (char_length(trim(title)) between 1 and 120),
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object' and pg_column_size(content) <= 65536),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists little_things_shared_creations_connection_kind_idx
  on public.little_things_shared_creations(connection_id,kind,updated_at desc);

alter table public.little_things_shared_creations enable row level security;
revoke all on public.little_things_shared_creations from anon, public;
grant select, insert, update, delete on public.little_things_shared_creations to authenticated;

create policy "connected people read their shared creations"
on public.little_things_shared_creations for select to authenticated
using (
  exists (
    select 1 from public.little_things_connections c
    where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  )
);

create policy "connected people create shared creations"
on public.little_things_shared_creations for insert to authenticated
with check (
  creator_id = (select auth.uid())
  and exists (
    select 1 from public.little_things_connections c
    where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  )
);

create policy "connected people update shared creations"
on public.little_things_shared_creations for update to authenticated
using (
  creator_id = (select auth.uid())
  and exists (
    select 1 from public.little_things_connections c
    where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  )
)
with check (
  creator_id = (select auth.uid())
  and exists (
    select 1 from public.little_things_connections c
    where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  )
);

create policy "creators remove their shared creations"
on public.little_things_shared_creations for delete to authenticated
using (
  creator_id = (select auth.uid())
  and exists (
    select 1 from public.little_things_connections c
    where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  )
);

do $$
begin
  alter publication supabase_realtime add table public.little_things_shared_creations;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
