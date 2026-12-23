do $$
declare
  table_name text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach table_name in array array[
      'little_things_secrets',
      'little_things_scheduled_surprises',
      'little_things_scrapbook_entries',
      'little_things_calendar_events',
      'little_things_daily_prompts',
      'little_things_daily_answers',
      'little_things_game_rounds',
      'little_things_game_responses'
    ] loop
      if to_regclass('public.' || table_name) is not null
        and not exists (
          select 1 from pg_publication_tables
          where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = table_name
        ) then
        execute format('alter publication supabase_realtime add table public.%I', table_name);
      end if;
    end loop;
  end if;
end
$$;
