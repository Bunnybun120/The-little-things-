-- Sync each signed-in visitor's Question Jar favorites, answers, and remaining deck.
CREATE TABLE IF NOT EXISTS public.question_jar_memories (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  favorites jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(favorites) = 'array'),
  answers jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(answers) = 'object'),
  remaining jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(remaining) = 'array'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.question_jar_memories ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.question_jar_memories TO authenticated;

CREATE POLICY "users read own question jar memory"
  ON public.question_jar_memories FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "users insert own question jar memory"
  ON public.question_jar_memories FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "users update own question jar memory"
  ON public.question_jar_memories FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "users delete own question jar memory"
  ON public.question_jar_memories FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));
