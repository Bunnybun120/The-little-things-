-- Add indexes for foreign-key columns that were not already covered by a
-- leading-column index. This keeps relationship lookups and parent-row
-- updates/deletes efficient as the social features accumulate data.

create index if not exists idx_ltt_answer_reactions_answer_id
  on public.little_things_answer_reactions (answer_id);
create index if not exists idx_ltt_calendar_events_creator_id
  on public.little_things_calendar_events (creator_id);
create index if not exists idx_ltt_daily_answers_user_id
  on public.little_things_daily_answers (user_id);
create index if not exists idx_ltt_daily_prompts_created_by
  on public.little_things_daily_prompts (created_by);
create index if not exists idx_ltt_delivered_letters_sender_id
  on public.little_things_delivered_letters (sender_id);
create index if not exists idx_ltt_direct_messages_recipient_id
  on public.little_things_direct_messages (recipient_id);
create index if not exists idx_ltt_direct_messages_sender_id
  on public.little_things_direct_messages (sender_id);
create index if not exists idx_ltt_game_responses_user_id
  on public.little_things_game_responses (user_id);
create index if not exists idx_ltt_game_rounds_connection_id
  on public.little_things_game_rounds (connection_id);
create index if not exists idx_ltt_game_rounds_created_by
  on public.little_things_game_rounds (created_by);
create index if not exists idx_ltt_garden_entries_author_id
  on public.little_things_garden_entries (author_id);
create index if not exists idx_ltt_inbox_events_user_id
  on public.little_things_inbox_events (user_id);
create index if not exists idx_ltt_journey_items_author_id
  on public.little_things_journey_items (author_id);
create index if not exists idx_ltt_journey_replies_author_id
  on public.little_things_journey_replies (author_id);
create index if not exists idx_ltt_scheduled_surprises_connection_id
  on public.little_things_scheduled_surprises (connection_id);
create index if not exists idx_ltt_scheduled_surprises_recipient_id
  on public.little_things_scheduled_surprises (recipient_id);
create index if not exists idx_ltt_scheduled_surprises_sender_id
  on public.little_things_scheduled_surprises (sender_id);
create index if not exists idx_ltt_scrapbook_entries_author_id
  on public.little_things_scrapbook_entries (author_id);
create index if not exists idx_ltt_scrapbook_entries_connection_id
  on public.little_things_scrapbook_entries (connection_id);
create index if not exists idx_ltt_secrets_sender_id
  on public.little_things_secrets (sender_id);
create index if not exists idx_ltt_shared_creations_creator_id
  on public.little_things_shared_creations (creator_id);
create index if not exists idx_ltt_stage_requests_requester_id
  on public.little_things_stage_requests (requester_id);
create index if not exists idx_studio_revisions_created_by
  on public.studio_revisions (created_by);
