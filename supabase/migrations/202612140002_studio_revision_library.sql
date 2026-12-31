-- Durable, relational Creative Studio revision history.
-- The JSON settings record remains the published design; revisions are append-only rows.
create table if not exists public.studio_revisions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  design jsonb not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists studio_revisions_created_at_idx
  on public.studio_revisions (created_at desc);

alter table public.studio_revisions enable row level security;
grant select, insert, delete on public.studio_revisions to authenticated;
grant all on public.studio_revisions to service_role;

drop policy if exists "studio revisions admin read" on public.studio_revisions;
create policy "studio revisions admin read"
  on public.studio_revisions for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
drop policy if exists "studio revisions admin insert" on public.studio_revisions;
create policy "studio revisions admin insert"
  on public.studio_revisions for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
drop policy if exists "studio revisions admin delete" on public.studio_revisions;
create policy "studio revisions admin delete"
  on public.studio_revisions for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- One-time compatibility backfill from the previous JSON-array history.
insert into public.studio_revisions (id, name, design, created_at)
select
  coalesce(nullif(item->>'id', '')::uuid, gen_random_uuid()),
  coalesce(nullif(item->>'name', ''), 'Imported studio revision'),
  item->'design',
  coalesce(nullif(item->>'createdAt', '')::timestamptz, now())
from public.site_settings settings
cross join lateral jsonb_array_elements(
  case when jsonb_typeof(settings.value) = 'array' then settings.value else '[]'::jsonb end
) item
where settings.key = 'studio_revisions'
  and jsonb_typeof(item->'design') = 'object'
on conflict (id) do nothing;

-- Publish + snapshot are one transaction, so the live design and its history
-- cannot disagree if either write fails.
create or replace function public.publish_studio_design(p_design jsonb, p_name text default null)
returns public.studio_revisions
language plpgsql
security definer
set search_path = public
as $$
declare
  saved_revision public.studio_revisions;
begin
  if not coalesce(public.has_role(auth.uid(), 'admin'), false) then
    raise exception 'Administrator access is required to publish the studio design';
  end if;

  insert into public.site_settings (key, value, updated_at)
  values ('studio_design', p_design, now())
  on conflict (key) do update set value = excluded.value, updated_at = now();

  insert into public.studio_revisions (name, design, created_by)
  values (coalesce(nullif(trim(p_name), ''), 'Published design · ' || to_char(now(), 'YYYY-MM-DD HH24:MI')), p_design, auth.uid())
  returning * into saved_revision;

  return saved_revision;
end;
$$;

revoke all on function public.publish_studio_design(jsonb, text) from public;
grant execute on function public.publish_studio_design(jsonb, text) to authenticated;
