alter table public.little_things_journey_items
  add column if not exists voice_path text,
  add column if not exists voice_duration_ms integer;
create table if not exists public.little_things_journey_replies (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.little_things_journey_items(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null default '',
  voice_path text,
  voice_duration_ms integer,
  created_at timestamptz not null default now(),
  constraint journey_reply_has_content check (length(trim(body)) > 0 or voice_path is not null)
);
create index if not exists little_things_journey_replies_item_idx on public.little_things_journey_replies(item_id,created_at);
alter table public.little_things_journey_replies enable row level security;
grant select,insert on public.little_things_journey_replies to authenticated;
create policy "participants read journey replies" on public.little_things_journey_replies for select to authenticated
using (exists (select 1 from public.little_things_journey_items i join public.little_things_connections c on c.id=i.connection_id where i.id=item_id and c.status='accepted' and ((select auth.uid())=c.inviter_id or (select auth.uid())=c.invitee_id)));
create policy "participants reply to shared activities" on public.little_things_journey_replies for insert to authenticated
with check (author_id=(select auth.uid()) and exists (select 1 from public.little_things_journey_items i join public.little_things_connections c on c.id=i.connection_id where i.id=item_id and c.status='accepted' and ((select auth.uid())=c.inviter_id or (select auth.uid())=c.invitee_id)));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('little-things-voice','little-things-voice',false,20971520,array['audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav','audio/aac'])
on conflict (id) do update set public=false,file_size_limit=20971520,allowed_mime_types=excluded.allowed_mime_types;
create policy "connection participants can read voice notes" on storage.objects for select to authenticated
using (bucket_id='little-things-voice' and exists (select 1 from public.little_things_connections c where c.id::text=(storage.foldername(name))[1] and c.status='accepted' and ((select auth.uid())=c.inviter_id or (select auth.uid())=c.invitee_id)));
create policy "participants upload their own voice notes" on storage.objects for insert to authenticated
with check (bucket_id='little-things-voice' and (storage.foldername(name))[2]=(select auth.uid())::text and exists (select 1 from public.little_things_connections c where c.id::text=(storage.foldername(name))[1] and c.status='accepted' and ((select auth.uid())=c.inviter_id or (select auth.uid())=c.invitee_id)));
create policy "authors delete their own voice notes" on storage.objects for delete to authenticated
using (bucket_id='little-things-voice' and (storage.foldername(name))[2]=(select auth.uid())::text);
