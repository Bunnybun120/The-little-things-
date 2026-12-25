-- Persist user-created Question Jar prompts across devices for signed-in accounts.
ALTER TABLE public.question_jar_memories
  ADD COLUMN IF NOT EXISTS custom_questions jsonb NOT NULL DEFAULT '[]'::jsonb
  CHECK (jsonb_typeof(custom_questions) = 'array');
