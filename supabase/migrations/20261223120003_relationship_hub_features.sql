-- Relationship hub: profiles, shared calendar, daily questions, scrapbook,
-- scheduled in-app surprises, private game guesses, and notification preferences.
create table if not exists public.little_things_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  profile jsonb not null default '{}'::jsonb,
  visibility text not null default 'private' check (visibility in ('private','connected')),
  updated_at timestamptz not null default now()
);
alter table public.little_things_profiles enable row level security;
create policy "owners manage their profile" on public.little_things_profiles
  for all to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "connected people read shared profiles" on public.little_things_profiles
  for select to authenticated using (
    visibility = 'connected' and exists (
      select 1 from public.little_things_connections c
      where c.status = 'accepted'
        and ((c.inviter_id = (select auth.uid()) and c.invitee_id = user_id)
          or (c.invitee_id = (select auth.uid()) and c.inviter_id = user_id))
    )
  );

create table if not exists public.little_things_calendar_events (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.little_things_connections(id) on delete cascade,
  creator_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  event_type text not null default 'moment',
  event_date date not null,
  reminder_days integer not null default 0 check (reminder_days between 0 and 30),
  note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists little_things_calendar_date_idx on public.little_things_calendar_events(connection_id,event_date);
alter table public.little_things_calendar_events enable row level security;
create policy "connected people read shared calendar" on public.little_things_calendar_events
  for select to authenticated using (exists (
    select 1 from public.little_things_connections c where c.id = connection_id and c.status = 'accepted'
      and ((c.inviter_id = (select auth.uid()) and c.invitee_id = creator_id)
        or (c.invitee_id = (select auth.uid()) and c.inviter_id = creator_id)
        or creator_id = (select auth.uid()))
  ));
create policy "connected people add calendar events" on public.little_things_calendar_events
  for insert to authenticated with check (
    creator_id = (select auth.uid()) and exists (
      select 1 from public.little_things_connections c where c.id = connection_id and c.status = 'accepted'
        and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
    )
  );
create policy "authors manage calendar events" on public.little_things_calendar_events
  for update to authenticated using (creator_id = (select auth.uid()))
  with check (creator_id = (select auth.uid()));
create policy "authors delete calendar events" on public.little_things_calendar_events
  for delete to authenticated using (creator_id = (select auth.uid()));

create table if not exists public.little_things_daily_prompts (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.little_things_connections(id) on delete cascade,
  prompt_date date not null,
  prompt text not null,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(connection_id,prompt_date)
);
alter table public.little_things_daily_prompts enable row level security;
create policy "connected people read daily prompts" on public.little_things_daily_prompts
  for select to authenticated using (exists (
    select 1 from public.little_things_connections c where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  ));
create policy "connected people create daily prompts" on public.little_things_daily_prompts
  for insert to authenticated with check (created_by = (select auth.uid()) and exists (
    select 1 from public.little_things_connections c where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  ));

create table if not exists public.little_things_daily_answers (
  id uuid primary key default gen_random_uuid(),
  prompt_id uuid not null references public.little_things_daily_prompts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  answer text not null,
  visibility text not null default 'private' check (visibility in ('private','shared')),
  updated_at timestamptz not null default now(),
  unique(prompt_id,user_id)
);
alter table public.little_things_daily_answers enable row level security;
create policy "owners and permitted partner read daily answers" on public.little_things_daily_answers
  for select to authenticated using (
    user_id = (select auth.uid()) or (
      visibility = 'shared' and exists (
        select 1 from public.little_things_daily_prompts p
        join public.little_things_connections c on c.id = p.connection_id
        where p.id = prompt_id and c.status = 'accepted'
          and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
      )
    )
  );
create policy "owners write daily answers" on public.little_things_daily_answers
  for insert to authenticated with check (user_id = (select auth.uid()) and exists (
    select 1 from public.little_things_daily_prompts p join public.little_things_connections c on c.id = p.connection_id
    where p.id = prompt_id and c.status = 'accepted' and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  ));
create policy "owners update daily answers" on public.little_things_daily_answers
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owners delete daily answers" on public.little_things_daily_answers
  for delete to authenticated using (user_id = (select auth.uid()));

create table if not exists public.little_things_scheduled_surprises (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.little_things_connections(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  surprise_type text not null default 'note',
  title text not null,
  body text not null,
  deliver_at timestamptz not null,
  opened_at timestamptz,
  created_at timestamptz not null default now(),
  check (sender_id <> recipient_id)
);
alter table public.little_things_scheduled_surprises enable row level security;
create policy "senders and due recipients read surprises" on public.little_things_scheduled_surprises
  for select to authenticated using (
    sender_id = (select auth.uid()) or (
      recipient_id = (select auth.uid()) and deliver_at <= now() and exists (
        select 1 from public.little_things_connections c where c.id = connection_id and c.status = 'accepted'
          and ((c.inviter_id = (select auth.uid()) and c.invitee_id = sender_id)
            or (c.invitee_id = (select auth.uid()) and c.inviter_id = sender_id))
      )
    )
  );
create policy "connected people schedule surprises" on public.little_things_scheduled_surprises
  for insert to authenticated with check (
    sender_id = (select auth.uid()) and recipient_id <> (select auth.uid()) and exists (
      select 1 from public.little_things_connections c where c.id = connection_id and c.status = 'accepted'
        and ((c.inviter_id = (select auth.uid()) and c.invitee_id = recipient_id)
          or (c.invitee_id = (select auth.uid()) and c.inviter_id = recipient_id))
    )
  );
create policy "recipients mark surprises opened" on public.little_things_scheduled_surprises
  for update to authenticated using (recipient_id = (select auth.uid()) and deliver_at <= now())
  with check (recipient_id = (select auth.uid()));
create policy "senders cancel scheduled surprises" on public.little_things_scheduled_surprises
  for delete to authenticated using (sender_id = (select auth.uid()));

create table if not exists public.little_things_scrapbook_entries (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.little_things_connections(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  entry_type text not null default 'note' check (entry_type in ('note','photo','voice','video','inside_joke','drawing')),
  title text not null default '',
  body text not null default '',
  media_path text,
  created_at timestamptz not null default now()
);
alter table public.little_things_scrapbook_entries enable row level security;
create policy "connected people read scrapbook" on public.little_things_scrapbook_entries
  for select to authenticated using (exists (
    select 1 from public.little_things_connections c where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  ));
create policy "connected people add scrapbook entries" on public.little_things_scrapbook_entries
  for insert to authenticated with check (author_id = (select auth.uid()) and exists (
    select 1 from public.little_things_connections c where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  ));
create policy "authors edit scrapbook entries" on public.little_things_scrapbook_entries
  for update to authenticated using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "authors remove scrapbook entries" on public.little_things_scrapbook_entries
  for delete to authenticated using (author_id = (select auth.uid()));

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('little-things-shared-media','little-things-shared-media',false,52428800,
  array['image/jpeg','image/png','image/webp','image/gif','audio/webm','audio/mp4','audio/ogg','video/mp4','video/webm'])
on conflict (id) do update set public=false, file_size_limit=52428800,
  allowed_mime_types=excluded.allowed_mime_types;
create policy "connected people read shared scrapbook media" on storage.objects
  for select to authenticated using (
    bucket_id = 'little-things-shared-media' and exists (
      select 1 from public.little_things_connections c
      where c.id::text = (storage.foldername(name))[1] and c.status = 'accepted'
        and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
    )
  );
create policy "connected people upload their shared media" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'little-things-shared-media'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and exists (
      select 1 from public.little_things_connections c
      where c.id::text = (storage.foldername(name))[1] and c.status = 'accepted'
        and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
    )
  );
create policy "owners delete their shared media" on storage.objects
  for delete to authenticated using (
    bucket_id = 'little-things-shared-media' and (storage.foldername(name))[2] = (select auth.uid())::text
  );

create table if not exists public.little_things_game_rounds (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.little_things_connections(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  game_type text not null,
  prompt text not null,
  options jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.little_things_game_rounds enable row level security;
create policy "connected people read game rounds" on public.little_things_game_rounds
  for select to authenticated using (exists (
    select 1 from public.little_things_connections c where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  ));
create policy "connected people create game rounds" on public.little_things_game_rounds
  for insert to authenticated with check (created_by = (select auth.uid()) and exists (
    select 1 from public.little_things_connections c where c.id = connection_id and c.status = 'accepted'
      and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
  ));
create policy "authors remove game rounds" on public.little_things_game_rounds
  for delete to authenticated using (created_by = (select auth.uid()));

create table if not exists public.little_things_game_responses (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.little_things_game_rounds(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  response text not null,
  created_at timestamptz not null default now(),
  unique(round_id,user_id)
);
alter table public.little_things_game_responses enable row level security;
create policy "players see own or completed round responses" on public.little_things_game_responses
  for select to authenticated using (
    user_id = (select auth.uid()) or exists (
      select 1 from public.little_things_game_rounds r
      join public.little_things_game_responses other on other.round_id = r.id and other.user_id <> (select auth.uid())
      where r.id = round_id
    )
  );
create policy "players submit their own response" on public.little_things_game_responses
  for insert to authenticated with check (
    user_id = (select auth.uid()) and exists (
      select 1 from public.little_things_game_rounds r
      join public.little_things_connections c on c.id = r.connection_id
      where r.id = round_id and c.status = 'accepted'
        and (c.inviter_id = (select auth.uid()) or c.invitee_id = (select auth.uid()))
    )
  );
create policy "players edit their own response" on public.little_things_game_responses
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table if not exists public.little_things_notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferences jsonb not null default '{"daily_question":false,"surprises":true,"calendar":true,"compliments":false}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.little_things_notification_preferences enable row level security;
create policy "owners manage notification preferences" on public.little_things_notification_preferences
  for all to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Explicit API privileges; row-level policies below remain the authorization boundary.
revoke all on public.little_things_profiles,
  public.little_things_calendar_events,
  public.little_things_daily_prompts,
  public.little_things_daily_answers,
  public.little_things_scrapbook_entries,
  public.little_things_scheduled_surprises,
  public.little_things_game_rounds,
  public.little_things_game_responses,
  public.little_things_notification_preferences
from anon, authenticated;

grant select, insert, update, delete on public.little_things_profiles to authenticated;
grant select, insert, update, delete on public.little_things_calendar_events to authenticated;
grant select, insert on public.little_things_daily_prompts to authenticated;
grant select, insert, update, delete on public.little_things_daily_answers to authenticated;
grant select, insert, update, delete on public.little_things_scrapbook_entries to authenticated;
grant select, insert, delete on public.little_things_scheduled_surprises to authenticated;
grant select, insert, delete on public.little_things_game_rounds to authenticated;
grant select, insert, update on public.little_things_game_responses to authenticated;
grant select, insert, update, delete on public.little_things_notification_preferences to authenticated;
