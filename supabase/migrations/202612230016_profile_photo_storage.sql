insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('little-things-profile-media','little-things-profile-media',false,10485760,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;

create policy "owners upload profile portraits" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'little-things-profile-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "owners and connected viewers read permitted portraits" on storage.objects
  for select to authenticated using (
    bucket_id = 'little-things-profile-media'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or exists (
        select 1 from public.little_things_profiles p
        join public.little_things_connections c
          on c.status = 'accepted'
         and ((c.inviter_id = (select auth.uid()) and c.invitee_id = p.user_id)
           or (c.invitee_id = (select auth.uid()) and c.inviter_id = p.user_id))
        where p.user_id::text = (storage.foldername(name))[1]
          and p.visibility = 'connected'
      )
    )
  );
create policy "owners remove profile portraits" on storage.objects
  for delete to authenticated using (
    bucket_id = 'little-things-profile-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
