-- Allow animated GIFs in both private profile media (legacy avatar/gallery)
-- and public profile media (profile builder avatar/banner). Existing images and
-- storage access policies remain unchanged.
update storage.buckets
set allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif']
where id = 'little-things-profile-media';

update storage.buckets
set allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif']
where id = 'little-things-public-profile-media';
