alter table public.little_things_direct_messages
  add column if not exists voice_path text,
  add column if not exists voice_duration_ms integer,
  add column if not exists attachment_path text,
  add column if not exists attachment_name text,
  add column if not exists attachment_mime text,
  add column if not exists attachment_size bigint;

alter table public.little_things_direct_messages
  drop constraint if exists little_things_direct_messages_payload_check,
  add constraint little_things_direct_messages_payload_check
    check (length(trim(body)) > 0 or voice_path is not null or attachment_path is not null),
  drop constraint if exists little_things_direct_messages_voice_duration_check,
  add constraint little_things_direct_messages_voice_duration_check
    check (voice_duration_ms is null or voice_duration_ms between 1 and 600000),
  drop constraint if exists little_things_direct_messages_attachment_size_check,
  add constraint little_things_direct_messages_attachment_size_check
    check (attachment_size is null or attachment_size between 1 and 52428800),
  drop constraint if exists little_things_direct_messages_voice_path_check,
  add constraint little_things_direct_messages_voice_path_check
    check (voice_path is null or voice_path like connection_id::text || '/' || sender_id::text || '/%'),
  drop constraint if exists little_things_direct_messages_attachment_path_check,
  add constraint little_things_direct_messages_attachment_path_check
    check (attachment_path is null or attachment_path like connection_id::text || '/' || sender_id::text || '/%'),
  drop constraint if exists little_things_direct_messages_attachment_metadata_check,
  add constraint little_things_direct_messages_attachment_metadata_check
    check (
      (attachment_path is null and attachment_name is null and attachment_mime is null and attachment_size is null)
      or (attachment_path is not null and attachment_name is not null and attachment_mime is not null and attachment_size is not null)
    );
