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

For production, deploy this project as a **Render Web Service** from the `main` branch.

Recommended Render configuration:

- Runtime: Node
- Build command: `npm ci && npm run build`
- Start command: `npm start`
- Root directory: repository root
- Health check path: `/`
- Auto-deploy: enabled for `main`

Required Render environment variables:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Use the same Supabase project URL and publishable key in both pairs. The `VITE_` variables are read during the build; the non-prefixed variables are available to the server at runtime. Never expose a Supabase service-role or secret key in a browser-visible `VITE_` variable.

For Supabase Auth, set Authentication → URL Configuration → Site URL to the production Render origin:
`https://the-little-things-between-us.onrender.com`.

Add that origin and the password recovery callback
`https://the-little-things-between-us.onrender.com/login?recovery=true`
to the allowed Redirect URLs. The app returns signup confirmation to `/login`. Update these values if the production service later receives a custom domain.

Render deploys the application code; it does not apply Supabase database migrations. Check the Supabase project's migration/schema state before applying SQL. The core `drizzle/migrations/0000_question_bank_and_conversations.sql` creates the base schema and inserts the question archive and initial settings, so do not replay it against an existing populated database. The follow-up `0001_owner_role_requires_confirmed_email.sql` installs the owner-confirmation behavior. The two `supabase/migrations/20261214*.sql` migrations add the Creative Studio media bucket/policies and durable revision history; apply each only if it is not already present and those Studio features are required. Back up and review the target project before any migration.

## Existing archive

The database migration contains 565 romantic questions, 248 friendship questions, 80 bonus/pool questions, and 10 original Question Jar prompts. The archive totals 903 rows across 53 chapters. Preserve original wording and chapter organization unless the owner explicitly requests a change.

## Creative Studio additions

The private Creative Studio includes a Theme Wardrobe with reusable named presets and page-specific color palettes, a Revision Library that stores up to 40 named published design snapshots, and a shared media library backed by the Supabase `studio-media` Storage bucket. Apply `supabase/migrations/202612140001_studio_media_bucket.sql` before uploading media. See `STUDIO-IMPLEMENTATION-NOTES.md` and `INDEPENDENT-DEPLOYMENT.md` for current capabilities and migration steps.

## Important

The application code and database schema are separate from any visual hosting/editor platform. Deploy this project to a host that supports the TanStack Start server build and configure the Supabase environment variables there.
