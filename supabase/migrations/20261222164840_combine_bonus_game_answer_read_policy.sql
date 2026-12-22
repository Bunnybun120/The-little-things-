-- Keep the same ownership/admin access while evaluating one SELECT policy.
DROP POLICY IF EXISTS "admins read all bonus game answers" ON public.bonus_game_answers;
DROP POLICY IF EXISTS "users read own bonus game answers" ON public.bonus_game_answers;

CREATE POLICY "users and admins read bonus game answers"
  ON public.bonus_game_answers
  FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (SELECT has_role((SELECT auth.uid()), 'admin'::app_role))
  );
