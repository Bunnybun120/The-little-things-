-- Restrict role helper checks to the caller's own user id.
-- This keeps the helper safe for RLS policies while preventing role enumeration.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT COALESCE(_user_id = (SELECT auth.uid()), false)
    AND EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role = _role
    );
$function$;

-- Let the administrator review Bonus Game answers in the respondent desk.
CREATE POLICY "admins read all bonus game answers"
  ON public.bonus_game_answers
  FOR SELECT
  TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
