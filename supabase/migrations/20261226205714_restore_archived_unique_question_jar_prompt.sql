do $$
declare restored_count integer;
begin
  update public.questions q
  set archived_at = null
  from public.chapters c
  where c.id = q.chapter_id
    and c.app = 'jar'
    and q.archived_at is not null
    and q.text = 'What does commitment mean to you?'
    and exists (select 1 from public.published_replies pr where pr.question_id = q.id);
  get diagnostics restored_count = row_count;
  if restored_count <> 1 then
    raise exception 'Expected to restore the single archived question-jar prompt with its existing reply; restored %', restored_count;
  end if;
end
$$;
