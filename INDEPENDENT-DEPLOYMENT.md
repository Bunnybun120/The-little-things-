# Independent deployment and ownership checklist

This project is source code, not a hosted Lovable site. The application source contains no Lovable runtime dependency or injected watermark component. A preview badge supplied by a hosting platform is outside the application and disappears only when the project is deployed to a host that does not inject one.

## Before deployment

1. Create or select the Supabase project that will own the database, authentication and uploaded artwork.
2. Configure the four required Supabase variables listed in `README.md` and `.env.example`. Set the `VITE_` pair for the browser build and the unprefixed pair for the server runtime. Do not commit a real `.env` file or expose a service-role key through any `VITE_` variable.
3. Check the Supabase project's migration history and current tables before applying SQL. For a new empty database, apply `drizzle/migrations/0000_question_bank_and_conversations.sql` and then `drizzle/migrations/0001_owner_role_requires_confirmed_email.sql`. The first migration creates core tables and inserts the question archive and initial settings; do not replay it against an existing populated database.
4. If not already applied, apply `supabase/migrations/202612140001_studio_media_bucket.sql` once to create the shared `studio-media` bucket and policies. Apply `supabase/migrations/202612140002_studio_revision_library.sql` once to add durable revision history and the atomic publish function. Back up and review the target database first; Vercel does not apply these migrations.
5. Configure Supabase Auth → URL Configuration. Set Site URL to the production site's canonical HTTPS URL. Add the production redirect root and `/login?recovery=true`; the app uses the root after signup/OAuth and the recovery path after password reset. For previews, allow only the project's Vercel URL pattern (see Supabase's redirect URL guide).
6. Confirm the designated owner has the `admin` role in `public.user_roles`. Keep the Creative Studio private.
7. Install dependencies using Node 22+ and `npm ci`, then run `npm test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build` before publishing.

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

The final Vercel-targeted production build passed using one CPU, a 768 MB Node heap cap, and single-threaded build settings. Nitro emitted `.vercel/output/config.json`, static assets, and the `functions/__server.func` SSR function, configured for Node.js 24.x. The local Vercel function package served `/`, `/login`, `/romantic?ch=0&q=0`, `/friendship?ch=0&q=0`, and `/jar`; `/studio` correctly redirects to its default room. The generated package was tested without Supabase credentials. No cloud deployment was performed.

The strict `npx tsc --noEmit` check passed. `npm test` passed (4 files, 10 tests), including auth-bootstrap/missing-config and recovery-query parsing cases. Targeted ESLint passed with zero errors; it reports 11 Fast Refresh warnings. The full `npm run lint` has previously been terminated with exit 143 and is not verified.

Earlier exit-143 terminations were SIGTERM, not build/type diagnostics. The Codespace reported unlimited cgroup memory limits and zero OOM counters; host CPU/memory pressure was observed and kernel logs were inaccessible, so the signal sender cannot be identified. The resource-capped build completed.

No Supabase variables or real credentials are present in this workspace. The SSR app and generated Vercel function start and render without them; auth bootstrap reports a user-facing configuration error, and content load errors are surfaced. Live signup/login/logout, confirmation and recovery email delivery, password update, owner role, respondent submissions, and Storage remain unverified against the actual Supabase project. Check schema/migration history before applying any SQL. Configure the four required Supabase variables and the production Auth redirect URLs before testing those flows.
