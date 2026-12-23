alter table public.little_things_journey_items
  drop constraint if exists little_things_journey_items_item_type_check;
alter table public.little_things_journey_items
  add constraint little_things_journey_items_item_type_check
  check (item_type in ('confession','noticed','tradition','time_capsule','postcard','inside_joke','case_file','interrogation','challenge','then_now'));
