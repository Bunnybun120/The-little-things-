-- Bonus Game answers are separate from the romantic and friendship applications.
-- The round archive is generated from the recovered DOCX during the app build.
CREATE TABLE IF NOT EXISTS public.bonus_game_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.respondents(user_id) ON DELETE CASCADE,
  round_number integer NOT NULL CHECK (round_number BETWEEN 1 AND 322),
  selected_option text,
  answer text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, round_number)
);

CREATE INDEX IF NOT EXISTS bonus_game_answers_user_idx
  ON public.bonus_game_answers(user_id, round_number);

ALTER TABLE public.bonus_game_answers ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bonus_game_answers TO authenticated;
GRANT ALL ON public.bonus_game_answers TO service_role;

CREATE POLICY "users read own bonus game answers"
  ON public.bonus_game_answers FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "users insert own bonus game answers"
  ON public.bonus_game_answers FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "users update own bonus game answers"
  ON public.bonus_game_answers FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "users delete own bonus game answers"
  ON public.bonus_game_answers FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));
