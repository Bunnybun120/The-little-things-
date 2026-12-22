create table if not exists public.little_things_spaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  vault jsonb not null default '[]'::jsonb check (jsonb_typeof(vault) = 'array'),
  letters jsonb not null default '[]'::jsonb check (jsonb_typeof(letters) = 'array'),
  timeline jsonb not null default '[]'::jsonb check (jsonb_typeof(timeline) = 'array'),
  reactions jsonb not null default '{}'::jsonb check (jsonb_typeof(reactions) = 'object'),
  challenges jsonb not null default '[]'::jsonb check (jsonb_typeof(challenges) = 'array'),
  constellations jsonb not null default '[]'::jsonb check (jsonb_typeof(constellations) = 'array'),
  discoveries jsonb not null default '[]'::jsonb check (jsonb_typeof(discoveries) = 'array'),
  updated_at timestamptz not null default now()
);
alter table public.little_things_spaces enable row level security;
grant select, insert, update, delete on public.little_things_spaces to authenticated;
create policy "users read own little things space" on public.little_things_spaces for select to authenticated using ((select auth.uid()) = user_id);
create policy "users create own little things space" on public.little_things_spaces for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "users update own little things space" on public.little_things_spaces for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "users delete own little things space" on public.little_things_spaces for delete to authenticated using ((select auth.uid()) = user_id);
