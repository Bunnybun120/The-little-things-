-- Enable realtime events for rows the app already protects with RLS.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'answers') then
      execute 'alter publication supabase_realtime add table public.answers';
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'little_things_delivered_letters') then
      execute 'alter publication supabase_realtime add table public.little_things_delivered_letters';
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'little_things_answer_reactions') then
      execute 'alter publication supabase_realtime add table public.little_things_answer_reactions';
    end if;
  end if;
end
$$;
