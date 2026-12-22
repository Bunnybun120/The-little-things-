-- Publishing is protected by RLS policies and the caller-only has_role helper.
-- SECURITY INVOKER is sufficient and avoids exposing an unnecessary definer RPC.
CREATE OR REPLACE FUNCTION public.publish_studio_design(p_design jsonb, p_name text DEFAULT NULL::text)
RETURNS public.studio_revisions
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  saved_revision public.studio_revisions;
BEGIN
  IF NOT COALESCE(public.has_role((SELECT auth.uid()), 'admin'::public.app_role), false) THEN
    RAISE EXCEPTION 'Administrator access is required to publish the studio design';
  END IF;

  INSERT INTO public.site_settings (key, value, updated_at)
  VALUES ('studio_design', p_design, now())
  ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = now();

  INSERT INTO public.studio_revisions (name, design, created_by)
  VALUES (COALESCE(NULLIF(trim(p_name), ''), 'Published design · ' || to_char(now(), 'YYYY-MM-DD HH24:MI')), p_design, (SELECT auth.uid()))
  RETURNING * INTO saved_revision;

  RETURN saved_revision;
END;
$function$;

-- This function is called only by the database event trigger, not through the API.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
