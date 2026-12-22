-- has_role only checks the caller's own role, and now runs with invoker privileges.
-- The user_roles table already permits authenticated users to read their own role row.
-- This avoids exposing a SECURITY DEFINER RPC while preserving RLS policy checks.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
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
