-- Remember recovered archive-to-question assignments across imports and devices.
create table if not exists public.recovered_reply_matches (
  id uuid primary key default gen_random_uuid(),
  archive_number integer not null check (archive_number > 0),
  app text not null check (app in ('romantic', 'friendship', 'jar')),
  question_id uuid not null references public.questions(id) on delete cascade,
  question_text text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (app, archive_number)
);
create index if not exists recovered_reply_matches_question_idx on public.recovered_reply_matches(question_id);
alter table public.recovered_reply_matches enable row level security;
grant select, insert, update, delete on public.recovered_reply_matches to authenticated;
grant all on public.recovered_reply_matches to service_role;
create policy "admins manage recovered reply matches" on public.recovered_reply_matches for all to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));