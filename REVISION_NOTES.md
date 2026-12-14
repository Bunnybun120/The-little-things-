# Revision pass — independent deployment and Creative Studio

## Branding and platform independence

- Replaced the previous platform's gradient-heart favicon with an original envelope-and-heart mark (`public/favicon.svg` and `public/favicon.ico`).
- Removed generated asset-manifest files that referenced a platform-only `/__l5e/assets-v1/` proxy and remote object-store keys. Those manifests had no corresponding local image binaries and were not referenced by application code.
- Confirmed that application source, metadata, package files, and public assets contain no remaining platform branding, watermark labels, or platform-only asset URLs.
- The project has no embedded visual watermark component. A hosting provider can still inject its own badge in a hosted preview; deploy this project on independent hosting to avoid that provider-level overlay.

## Creative Studio work added

- Visual composition workbench with desktop/tablet/mobile preview presets.
- Front Porch section ordering and visibility controls, connected to the live Front Porch.
- Decoration library with movable symbols, uploaded image assets, per-page placement, visibility, size, rotation, opacity, and layer ordering.
- Separate decoration positions for desktop, tablet, and mobile; published decorations render on their selected visitor-facing page.
- Media library for small inline assets (180 KB per image; collection guarded to avoid oversized settings records). This is a bridge implementation, not a substitute for a dedicated shared object-storage bucket.
- Responsive width, padding, type scale, and ornament-visibility controls, connected to the main site shell.
- Animation enablement, intensity, speed, hover, and reveal preferences. Reduced-motion system preferences are respected by CSS.
- Reusable paper-card style tokens.
- Typography controls for heading/body families, scale, letter spacing, and line height.
- Draft and published design settings, loading a saved draft, restoring the published design, and workbench-local undo/redo.
- Front Porch copy fields are now stored in `site_settings.site_copy` and editable through the Words & Content room.
- Corrected the visitor navigation so each link uses its own configured label instead of reusing the Question Jar label.

## Preserved

- Romantic, friendship, and question-jar routes.
- Existing question/chapter/reply/interstitial/respondent editor components.
- Existing Supabase authentication and database architecture.
- Existing database migrations and question archive; no question wording was rewritten or deleted.

## Verification and remaining production work

- Changed TypeScript/TSX files passed TypeScript syntax transpilation.
- A dependency-backed production build and runtime tests could not be completed in this environment: online dependency installation timed out and the offline npm cache did not contain all required packages.
- The new image library stores small data URLs in the `site_settings` JSON record. For a production-grade library, configure Supabase Storage with owner-only upload policies, public/read access as appropriate, and migrate these assets to bucket URLs.
- The responsive editor settings are connected to the shell and decoration positions, but individual legacy components still need a full visual audit at all breakpoints.
- Component tokens currently drive shared paper-card styling; the remaining unique UI components need to be progressively wired to reusable editor controls.
- Draft/published separation is implemented for design settings. A full revision timeline with named snapshots, diffs, and multi-user rollback needs a dedicated database table and RLS policies.
- The visual canvas includes a page-composition preview and live Front Porch section controls. It is not yet a universal click-any-element editor for every nested component on every route.

## 2026-12-14 — Theme wardrobe, revisions and media storage
- Added reusable named theme presets and a Theme Wardrobe room.
- Added a Revision Library with up to 40 saved design snapshots. Publishing records the previous state before writing the new published design.
- Added a Supabase Storage bucket migration for shared media, including public read and admin-only mutation policies.
- Replaced inline base64 image uploads with Supabase Storage uploads and URL references.
- Added CSS token wiring for live typography scales and card presentation settings.
- Environment limitation: npm dependency installation timed out in this execution environment; production build and live Supabase tests remain unverified.

- Added per-page palette overrides, with inheritance from the global house palette when no page override is configured.
