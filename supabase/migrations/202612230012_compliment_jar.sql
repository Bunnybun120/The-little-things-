alter table public.little_things_scrapbook_entries
  drop constraint if exists little_things_scrapbook_entries_entry_type_check;
alter table public.little_things_scrapbook_entries
  add constraint little_things_scrapbook_entries_entry_type_check
  check (entry_type in ('note','photo','voice','video','inside_joke','drawing','compliment'));
