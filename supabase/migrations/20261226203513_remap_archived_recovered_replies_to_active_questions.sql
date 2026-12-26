with replacements as (
  select
    rm.app,
    rm.archive_number,
    rm.question_id as archived_question_id,
    (array_agg(active.id))[1] as active_question_id,
    (array_agg(active.text))[1] as active_question_text
  from public.recovered_reply_matches rm
  join public.questions archived on archived.id = rm.question_id and archived.archived_at is not null
  join public.chapters chapter on chapter.app = rm.app
  join public.questions active on active.chapter_id = chapter.id
    and active.archived_at is null
    and lower(trim(active.text)) = lower(trim(archived.text))
  group by rm.app, rm.archive_number, rm.question_id
  having count(active.id) = 1
),
copied_replies as (
  insert into public.published_replies (question_id, body, reveal_mode, follow_up_prompt, published_at)
  select r.active_question_id, old_reply.body, old_reply.reveal_mode, old_reply.follow_up_prompt, old_reply.published_at
  from replacements r
  join public.published_replies old_reply on old_reply.question_id = r.archived_question_id
  where not exists (
    select 1 from public.published_replies current_reply
    where current_reply.question_id = r.active_question_id
  )
  on conflict (question_id) do nothing
  returning question_id
)
update public.recovered_reply_matches rm
set question_id = r.active_question_id,
    question_text = r.active_question_text
from replacements r
where rm.app = r.app
  and rm.archive_number = r.archive_number
  and rm.question_id = r.archived_question_id;
