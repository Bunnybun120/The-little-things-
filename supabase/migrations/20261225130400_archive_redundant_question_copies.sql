update public.questions q
set archived_at = coalesce(q.archived_at, now()),
    updated_at = now()
from public.chapters c
where c.id = q.chapter_id
  and (
    (c.app = 'jar' and c.title = 'The Relationship Reality Check' and q.source_number = 1 and q.text = 'What does commitment mean to you?')
    or
    (c.app = 'friendship' and c.title = 'The Family & Personal Life Files' and q.source_number = 7 and q.text = 'Do you have pets?')
    or
    (c.app = 'friendship' and c.title = 'The Friendship Red Flag Department' and q.source_number = 2 and q.text = 'Have you ever felt replaced by a friend?')
    or
    (c.app = 'friendship' and c.title = 'The Family & Personal Boundaries Files' and q.source_number = 1 and q.text = 'Are you close with your family?')
  );
