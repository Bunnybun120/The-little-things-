-- Remove only the published replies attached to the five later, already-archived
-- romantic question duplicates. Keep the original earlier questions and replies.
DELETE FROM public.published_replies p
USING public.questions q
JOIN public.chapters c ON c.id = q.chapter_id
WHERE p.question_id = q.id
  AND c.app = 'romantic'
  AND q.archived_at IS NOT NULL
  AND q.id IN (
    '92b208f5-22b0-4e3e-8ac6-81c57627a83c', -- archive #551: duplicate of #219
    '97deb3a0-bf19-48a3-bf55-776b076a7e84', -- archive #527: duplicate of #250
    '35f2f2ff-e13f-458c-bfb6-336ff4fe4006', -- archive #547: duplicate of #263
    'f7270ddc-b896-47fb-a967-27544411de66', -- archive #491: duplicate of #268
    'e645d1ca-49e3-43bc-8916-da72807ade93'  -- archive #555: duplicate of #269
  );
