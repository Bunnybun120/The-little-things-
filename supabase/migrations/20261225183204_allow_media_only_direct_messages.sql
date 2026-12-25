alter table public.little_things_direct_messages
  drop constraint if exists little_things_direct_messages_body_check,
  add constraint little_things_direct_messages_body_check
    check (
      (char_length(trim(body)) between 1 and 8000)
      or (char_length(trim(body)) = 0 and (voice_path is not null or attachment_path is not null))
    );
