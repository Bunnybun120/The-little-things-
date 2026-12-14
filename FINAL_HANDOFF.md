# Independent handoff and release status

## Work completed in this source pass

- Added a debounced private-draft autosave to the Creative Studio. It writes only `studio_draft`; it never publishes visitor-facing changes. The top bar reports saving, saved, or error state.
- Kept explicit publishing separate from draft autosave.
- Preserved the existing question/chapter/reply/interstitial editors, respondent workflow, authentication integration, design backups, theme presets, page palettes, visitor preview, decoration placement, responsive controls, and media storage integration.
- Kept the existing Supabase storage migration and deployment instructions.
- Rechecked the source for former-builder runtime dependencies and branding. The only remaining mentions are explanatory deployment documentation; no in-app watermark component or runtime dependency is present.

## Verification performed

- TypeScript transpile/syntax pass: 88 TS/TSX source files parsed; zero syntax diagnostics.
- ZIP archive integrity checked after packaging.
- Dependency installation attempted with `npm ci --ignore-scripts --no-audit --no-fund`, but timed out in this environment.

## Not honestly verifiable from this workspace

The following require dependency installation and/or credentials for the owner's Supabase project and independent host. They are not represented as passed:

- `tsc --noEmit`, ESLint, Vitest, and full production build.
- End-to-end browser testing across desktop, iPad/tablet, and mobile.
- Live sign-in, owner-role authorization, respondent submission, answer privacy, and cross-device persistence.
- Applying both Studio migrations and testing real uploads/deletes and transactional publishing.
- Production deployment, DNS/SSL, and confirming the hosting provider does not inject its own preview badge.

## Owner deployment checklist

1. Create or select the independent Supabase project.
2. Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `DATABASE_URL`, and `CRON_SECRET` using the host's secret manager. Never commit `.env`.
3. Apply the existing database migrations in order, including both `202612140001_studio_media_bucket.sql` and `202612140002_studio_revision_library.sql`.
4. Verify the owner account has the required admin role and confirmed email.
5. Configure Supabase Auth redirect URLs for the independent production domain.
6. Run `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm test`, and `npm run build` in the deployment environment; fix any reported issues before launch.
7. Test owner and respondent flows on separate devices and verify respondents cannot read other respondents' answers.
8. Deploy to an independent host and inspect the actual public pages for any host-injected branding.

## Known product limitation

The visual editor has a useful first implementation, not an unrestricted visual page-builder. It supports stable-ID element selection (with deterministic structural fallbacks for legacy markup), safe leaf-text edits, element styling, decoration placement, Front Porch section ordering, responsive settings, theme presets, and saved design state. It does not yet support arbitrary React component insertion/reparenting, universal rich-text editing, or keyframe timelines. Revision history is now relational and append-only, but it does not yet include visual diffs or multi-user conflict resolution.


## Additional Studio architecture pass

- Visual editor selection now uses deterministic `data-studio-id` identities instead of persisting CSS `nth-of-type` selectors. Explicit stable IDs were added to the Front Porch's major sections and key headings; legacy visitor elements receive deterministic structural fallback IDs. Live pages and the Studio iframe apply the same ID-keyed style/text overrides. Old selector-keyed design backups remain supported.
- Added `supabase/migrations/202612140002_studio_revision_library.sql` for append-only relational revision records, admin-only policies, and one-time import of the previous JSON-array history. Publishing now calls a database function that writes the live design and inserts its revision row in one transaction, rather than rewriting one shared JSON array.
- The new revision migration must be applied to the destination Supabase project before using the revision library. Publishing and revision creation are now atomic through a database function. The fallback IDs for older, unlabelled markup can still change if its DOM structure changes; explicit IDs should be added to remaining components over time.
