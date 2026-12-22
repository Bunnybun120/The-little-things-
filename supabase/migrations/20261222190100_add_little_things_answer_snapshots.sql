alter table public.little_things_spaces
  add column if not exists answer_snapshots jsonb not null default '[]'::jsonb
  check (jsonb_typeof(answer_snapshots) = 'array');
