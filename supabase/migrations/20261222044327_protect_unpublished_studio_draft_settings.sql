-- The live visitor settings are public, but the in-progress Studio draft is private.
-- Keep draft reads available to administrators only.
DROP POLICY IF EXISTS "anon read settings" ON public.site_settings;
CREATE POLICY "anon read public settings"
  ON public.site_settings
  FOR SELECT
  TO anon
  USING (key <> 'studio_draft');

DROP POLICY IF EXISTS "auth read settings" ON public.site_settings;
CREATE POLICY "auth read public settings or admin drafts"
  ON public.site_settings
  FOR SELECT
  TO authenticated
  USING (
    key <> 'studio_draft'
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );
