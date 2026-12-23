alter table public.bonus_game_answers add column if not exists voice_path text, add column if not exists voice_duration_ms integer;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('little-things-personal-voice','little-things-personal-voice',false,20971520,array['audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav','audio/aac'])
on conflict (id) do update set public=false,file_size_limit=20971520,allowed_mime_types=excluded.allowed_mime_types;
create policy "users read their own personal voice notes" on storage.objects for select to authenticated using (bucket_id='little-things-personal-voice' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "users upload their own personal voice notes" on storage.objects for insert to authenticated with check (bucket_id='little-things-personal-voice' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "users delete their own personal voice notes" on storage.objects for delete to authenticated using (bucket_id='little-things-personal-voice' and (storage.foldername(name))[1]=(select auth.uid())::text);
