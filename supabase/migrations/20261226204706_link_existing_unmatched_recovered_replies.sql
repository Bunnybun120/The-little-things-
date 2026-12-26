with targets(app, archive_number, question_text) as (
  values
    ('romantic', 31, 'What’s your sense of humour like?'),
    ('romantic', 187, 'What behavior during arguments is unacceptable to you?'),
    ('romantic', 219, 'What are your views on contraception?'),
    ('romantic', 237, 'What behavior would make you lose respect for someone?'),
    ('romantic', 250, 'How would you handle a partner who didn’t get along with your family?'),
    ('romantic', 263, 'Do you want children?'),
    ('romantic', 268, 'Would you relocate for a relationship?'),
    ('romantic', 269, 'How important is career ambition?'),
    ('romantic', 514, 'What’s a behavior you’ve consciously worked to change?'),
    ('romantic', 13, 'What’s your natural hair color?'),
    ('romantic', 14, 'Do you currently have a different hair color or hairstyle?'),
    ('friendship', 587, 'What’s your sense of humour?'),
    ('friendship', 579, 'What’s your eye color?'),
    ('friendship', 580, 'What’s your natural hair color?'),
    ('friendship', 697, 'What behavior makes you lose respect for a friend?')
),
matches as (
  select
    t.app,
    t.archive_number,
    t.question_text,
    (array_agg(q.id))[1] as question_id,
    count(q.id) as match_count
  from targets t
  join public.chapters c on c.app = t.app
  join public.questions q on q.chapter_id = c.id
    and q.archived_at is null
    and lower(regexp_replace(q.text, '[^[:alnum:]'']', '', 'g')) =
        lower(regexp_replace(t.question_text, '[^[:alnum:]'']', '', 'g'))
  group by t.app, t.archive_number, t.question_text
)
insert into public.recovered_reply_matches (archive_number, app, question_id, question_text)
select m.archive_number, m.app, m.question_id, m.question_text
from matches m
where m.match_count = 1
  and exists (select 1 from public.published_replies pr where pr.question_id = m.question_id)
on conflict (app, archive_number) do update
set question_id = excluded.question_id,
    question_text = excluded.question_text;

do $$
declare linked_count integer;
begin
  select count(*) into linked_count
  from public.recovered_reply_matches
  where (app = 'romantic' and archive_number in (31,187,219,237,250,263,268,269,514,13,14))
     or (app = 'friendship' and archive_number in (587,579,580,697));
  if linked_count <> 15 then
    raise exception 'Expected 15 safe existing-reply archive links, found %', linked_count;
  end if;
end
$$;
