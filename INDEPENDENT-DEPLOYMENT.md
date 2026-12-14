# Independent deployment and ownership checklist

This project is source code, not a hosted Lovable site. The application source contains no Lovable runtime dependency or injected watermark component. A preview badge supplied by a hosting platform is outside the application and disappears only when the project is deployed to a host that does not inject one.

## Before deployment

1. Create or select the Supabase project that will own the database, authentication and uploaded artwork.
2. Configure the environment variables listed in `.env.example`. Do not commit a real `.env` file or expose a Supabase service-role key through any `VITE_` variable.
3. Apply the existing database migration(s) in the order documented by the project. Preserve the question and chapter rows when migrating an existing database.
4. Apply `supabase/migrations/202612140001_studio_media_bucket.sql` to create the shared `studio-media` bucket and its policies.
5. Apply `supabase/migrations/202612140002_studio_revision_library.sql` to create the durable revision library and atomic publish function. This migration also imports the older JSON-array revision history once.
6. Configure Supabase Auth redirect URLs for the independent production domain and local development URL.
7. Confirm the initial owner account has the `admin` role in `public.user_roles`. Do not make the Creative Studio public.
8. Install dependencies using Node 22+ and `npm ci`, run `npm test`, `npm run lint`, and `npm run build` before publishing.

## Production host

Use a Node-compatible host that supports the TanStack Start/Nitro server output. Configure the same server and public Supabase variables in the host's secret/environment settings. Build with `npm run build`; start with `npm start` according to the generated Nitro output and host requirements.

## Moving an existing Supabase database

The question bank, replies, respondent records and answers live in Supabase, not in this ZIP. Export/migrate the database separately. Keep the existing question/chapter IDs stable so published replies and saved answers continue to point to the correct records. Copy the `studio-media` bucket objects if moving storage projects, then preserve their object paths or update the asset URLs in `site_settings.studio_design`.

## Watermark and attribution audit

- No Lovable runtime package or script is required by the app.
- No Lovable watermark component is included in the source.
- The favicon is an original site-specific envelope/heart mark.
- The source and public asset directory were searched for platform watermark/branding strings.
- The visible Studio rail note is authored site copy, not platform attribution.

A hosting provider may display its own free-tier preview badge independently of the website. Choose a host/domain arrangement without provider branding if a completely unbranded public site is required.

## Current verification status

TypeScript/TSX syntax transpilation passed for all 88 source files in the available environment. A complete dependency-backed type check, test run, production build, database migration and live Storage upload could not be executed here because dependency installation timed out and no target Supabase credentials were supplied. Run the commands above in the deployment environment before launch.
