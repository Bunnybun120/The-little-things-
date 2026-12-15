# The Little Things Between Us

A romantic and friendship application experience told as a conversation, with prerecorded replies revealed through an animated typing effect. The private Creative Studio is reserved for the site owner.

## Technology

- TanStack Start, React 19 and TypeScript
- Supabase authentication, database and row-level access policies
- Tailwind CSS 4

## Local development

1. Install Node.js 22 or later.
2. Copy the required Supabase settings into a local `.env` file.
3. Install dependencies with `npm ci`.
4. Start the development server with `npm run dev`. Vite binds to `0.0.0.0:4173`, the public forwarded port in this Codespace. The port is strict so a collision stops with a clear error instead of silently switching to an unforwarded port; check that no other process is using 4173 before starting.

For a production Node deployment, build with `npm run build` and start the Nitro output with `npm start`.

Vercel builds select Nitro's Vercel preset automatically. The build emits the Vercel Build Output API package, including a Node.js server function for SSR and static assets; no `vercel.json` rewrite is needed. In Vercel, use the repository root, `npm ci` to install, and `npm run build` as the build command. Let Nitro manage its `.vercel/output` Build Output API directory; do not override it with a static `dist` directory. Set the Vercel Node.js version to 24.x to match the generated server function. Configure the four Supabase variables below in Vercel's Project Settings → Environment Variables for every environment that should run the app, then redeploy after changing them.

Required environment variables:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

For local development, define these in `.env`. In Vercel, define them in Project Settings → Environment Variables for Production, Preview, and Development as applicable:

- `VITE_SUPABASE_URL`: browser client URL, read during the Vite build.
- `VITE_SUPABASE_PUBLISHABLE_KEY`: browser client publishable key, read during the Vite build.
- `SUPABASE_URL`: server-side URL, read by the SSR function at runtime.
- `SUPABASE_PUBLISHABLE_KEY`: server-side publishable key, read by the SSR function at runtime.

Use the same project URL and publishable key in both pairs. The known URL is in `.env.example`; supply your existing publishable key locally and in Vercel, not in source control. The current application routes do not require a service-role key. Never put one in a browser-exposed `VITE_` variable.

For Supabase Auth, set Authentication → URL Configuration → Site URL to the production site's canonical HTTPS origin. Add the production origin and `/login?recovery=true` callback to the allowed Redirect URLs; the app also returns signup confirmation and OAuth users to the site root. If using Vercel previews, allow only the project's preview URL pattern (for example `https://*-<team-slug>.vercel.app/**`). Configure the email confirmation template to honor the requested redirect (`{{ .RedirectTo }}`) if the current template instead hard-codes `{{ .SiteURL }}`.

Vercel does not apply database migrations. Check the Supabase project's migration/schema state before applying SQL. The core `drizzle/migrations/0000_question_bank_and_conversations.sql` creates the base schema and inserts the question archive and initial settings, so do not replay it against an existing populated database. The follow-up `0001_owner_role_requires_confirmed_email.sql` installs the owner-confirmation behavior. The two `supabase/migrations/20261214*.sql` migrations add the Creative Studio media bucket/policies and durable revision history; apply each only if it is not already present and those Studio features are required. Back up and review the target project before any migration.

## Existing archive

The database migration contains 565 romantic questions, 248 friendship questions, 80 bonus/pool questions, and 10 original Question Jar prompts. The archive totals 903 rows across 53 chapters. Preserve original wording and chapter organization unless the owner explicitly requests a change.

## Creative Studio additions

The private Creative Studio includes a Theme Wardrobe with reusable named presets and page-specific colour palettes, a Revision Library that stores up to 40 named published design snapshots, and a shared media library backed by the Supabase `studio-media` Storage bucket. Apply `supabase/migrations/202612140001_studio_media_bucket.sql` before uploading media. See `STUDIO-IMPLEMENTATION-NOTES.md` and `INDEPENDENT-DEPLOYMENT.md` for current capabilities and migration steps.

## Important

The application code and database schema are separate from any visual hosting/editor platform. Deploy this project to a host that supports the TanStack Start server build and configure the Supabase environment variables there.
