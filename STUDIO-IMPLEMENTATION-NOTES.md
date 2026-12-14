# Creative Studio implementation notes

This revision extends the existing application rather than replacing its question, reply, authentication, respondent, or database architecture.

## Added in this pass

- Direct pointer/touch dragging for decorations on the page composition canvas.
- Per-device decoration positions remain independent for desktop, tablet, and mobile.
- Dragging participates in the workbench undo stack.
- Duplicate and delete actions for selected decorations.
- A visitor-preview mode that loads the actual Front Porch, romantic application, friendship application, or Question Jar route inside the studio frame.
- Portable JSON export/import for the visual design configuration, with invalid-file handling that leaves the current design unchanged.
- A clearer composition preview and touch-friendly drag affordances.
- Existing decoration layers, per-page placement, responsive controls, media upload, section ordering, component tokens, animation controls, and draft/publish actions remain available.

## Existing architecture preserved

- TanStack Start / React application routes.
- Supabase authentication and owner-gated studio access.
- Supabase site settings for published design and separate draft design.
- Existing question, chapter, reply, interstitial, and respondent editors.
- Existing question bank and database migrations.

## Branding / independent hosting

- The public favicon is the project's own envelope-and-heart mark.
- Application source, public assets, metadata, and package configuration were searched for previous builder branding and watermark references; none were found in the shipped source.
- Hosting-provider preview badges are not part of the application source and must be checked after deployment to the independent host.

## Known boundaries still requiring infrastructure or further implementation

- The visitor preview is a real route preview; it is not yet a universal click-to-edit overlay for every nested React element.
- Text and question content are edited in their corresponding Content / Questions / Chapters / Interstitials rooms. The page canvas currently directly manipulates decorations and Front Porch section order/visibility.
- Uploaded image data is currently stored in the design settings record with conservative size limits. A production media archive should use a configured Supabase Storage bucket and policies.
- Draft/published design are stored separately. A durable revision timeline with named snapshots and diffs needs a dedicated database table and migration/policies.
- Device settings control the shared content container and decoration positions; every component still needs a manual responsive QA pass.
- Full production build, integration tests, and live Supabase verification could not be run in this environment because dependency installation timed out. Source syntax transpilation was run successfully for all 86 TypeScript/TSX files.

## Before independent deployment

1. Copy `.env.example` to `.env` and supply the existing Supabase project URL and anon key.
2. Keep Supabase owner/auth policies intact; never expose a service-role key in browser variables.
3. Configure the production hosting environment and run `npm ci`, `npm run lint`, `npm test`, and `npm run build` in an environment with package registry access.
4. Deploy to the chosen host and inspect the live favicon, page metadata, login, respondent save/resume, and all four visitor routes.
5. Configure Supabase Storage before uploading a large decoration library.

## Additional development pass — themes, revisions, shared media

- Added a Theme Wardrobe with four starter visual identities and owner-created named theme presets. Applying a preset updates the active palette, typography style, canvas width and ornament density.
- Added a Revision Library. Each successful design publish first stores a named snapshot in `site_settings.studio_revisions`, then publishes the design. Up to 40 snapshots are retained; owners can restore a snapshot into the editor or open it as a copy.
- Added `supabase/migrations/202612140001_studio_media_bucket.sql` to provision the public-read `studio-media` bucket with admin-only upload/update/delete policies.
- Updated the media editor to upload files to Supabase Storage and save public asset URLs plus storage paths in the design configuration. Deleting a media item attempts to remove the stored object before removing its design reference.
- Added published-page CSS token consumption for heading/body typography, card radius/shadow/border and reduced-motion behaviour.

Deployment requirement: apply the new Supabase migration to the target Supabase project before using shared media uploads. Storage upload functionality cannot be validated without the target project's Supabase credentials and policies.

- Added per-page palettes for the Front Porch, romantic application, friendship application and Question Jar. Pages without a custom palette inherit the house palette.

## Stable visual element identity and revision storage (December 14, 2026)

- The visitor-page editor now assigns deterministic `data-studio-id` keys to editable legacy elements and prefers explicit IDs authored in React components. The Front Porch's major sections and key headings now have explicit IDs.
- Visual style and text overrides are keyed by these IDs and are applied both in the Studio iframe and on the live visitor page. Older selector-keyed backups remain readable for backward compatibility.
- `supabase/migrations/202612140002_studio_revision_library.sql` creates an append-only relational revision table, admin-only read/insert/delete policies, an index, and a one-time backfill from the previous `site_settings.studio_revisions` JSON array.
- Publishing now calls a database function that writes the published design and inserts its revision row in one transaction, so the two records cannot diverge on a partial failure. The Studio revision library reads ordered rows from that table.
- Apply both the existing media migration and this revision-library migration to a new Supabase project before using uploads or the revision library.

The legacy fallback IDs are deterministic for a stable DOM structure; they are not a substitute for adding explicit `data-studio-id` values to every component as those components are redesigned. Structural changes to an unlabelled element can change its fallback key. Existing explicit Front Porch IDs are stable.
