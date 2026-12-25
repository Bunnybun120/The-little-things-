insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('little-things-public-profile-media','little-things-public-profile-media',true,10485760,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;

create policy "owners upload public profile images" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'little-things-public-profile-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "owners replace public profile images" on storage.objects
  for update to authenticated using (
    bucket_id = 'little-things-public-profile-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  ) with check (
    bucket_id = 'little-things-public-profile-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "owners remove public profile images" on storage.objects
  for delete to authenticated using (
    bucket_id = 'little-things-public-profile-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "public can view profile images" on storage.objects
  for select to public using (bucket_id = 'little-things-public-profile-media');
