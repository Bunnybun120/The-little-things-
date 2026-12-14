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
4. Start the development server with `npm run dev`.

For a production Node deployment, build with `npm run build` and start the Nitro output with `npm start`.

Required environment variables:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

The server-side Supabase URL/key pair must match the public project configuration. Never put a service-role key in a browser-exposed `VITE_` variable.

## Existing archive

The database migration contains 565 romantic questions, 248 friendship questions, 80 bonus/pool questions, and 10 original Question Jar prompts. The archive totals 903 rows across 53 chapters. Preserve original wording and chapter organization unless the owner explicitly requests a change.

## Creative Studio additions

The private Creative Studio includes a Theme Wardrobe with reusable named presets and page-specific colour palettes, a Revision Library that stores up to 40 named published design snapshots, and a shared media library backed by the Supabase `studio-media` Storage bucket. Apply `supabase/migrations/202612140001_studio_media_bucket.sql` before uploading media. See `STUDIO-IMPLEMENTATION-NOTES.md` and `INDEPENDENT-DEPLOYMENT.md` for current capabilities and migration steps.

## Important

The application code and database schema are separate from any visual hosting/editor platform. Deploy this project to a host that supports the TanStack Start server build and configure the Supabase environment variables there.
