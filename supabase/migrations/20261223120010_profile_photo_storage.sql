insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('little-things-profile-media','little-things-profile-media',false,10485760,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;

create policy "owners upload profile portraits" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'little-things-profile-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
-- The stricter field-aware read policy is created in 20261223120004_relationship_hub_policy_hardening.sql.
create policy "owners remove profile portraits" on storage.objects
  for delete to authenticated using (
    bucket_id = 'little-things-profile-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
