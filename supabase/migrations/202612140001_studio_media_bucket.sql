-- Shared media library for owner-managed website artwork.
-- Public reads are intentional because uploaded decorations are displayed to visitors.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('studio-media', 'studio-media', true, 12582912, array['image/png','image/jpeg','image/webp','image/gif','image/svg+xml'])
on conflict (id) do update set public = true, file_size_limit = 12582912,
  allowed_mime_types = excluded.allowed_mime_types;

-- Visitors may read published decorative assets; only site administrators may mutate them.
drop policy if exists "studio media public read" on storage.objects;
create policy "studio media public read" on storage.objects
for select to anon, authenticated
using (bucket_id = 'studio-media');

drop policy if exists "studio media admin upload" on storage.objects;
create policy "studio media admin upload" on storage.objects
for insert to authenticated
with check (bucket_id = 'studio-media' and (select public.has_role((select auth.uid()), 'admin')));

drop policy if exists "studio media admin update" on storage.objects;
create policy "studio media admin update" on storage.objects
for update to authenticated
using (bucket_id = 'studio-media' and (select public.has_role((select auth.uid()), 'admin')))
with check (bucket_id = 'studio-media' and (select public.has_role((select auth.uid()), 'admin')));

drop policy if exists "studio media admin delete" on storage.objects;
create policy "studio media admin delete" on storage.objects
for delete to authenticated
using (bucket_id = 'studio-media' and (select public.has_role((select auth.uid()), 'admin')));
