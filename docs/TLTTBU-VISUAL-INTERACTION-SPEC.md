# TLTTBU Visual & Interaction Specification
Version: 1.0
Status: implementation blueprint
Scope: public application, owner-only Creative Studio, every editor workroom, responsive behavior, persistence, permissions, and release acceptance.

## Product principles
1. The public application feels like a personal social app: Instagram's profile/feed clarity plus Discord's connected spaces and conversation navigation.
2. The owner workspace feels like a professional creative suite: Framer's canvas/inspector model, Figma's reusable components, Notion's structured content, and Typeform's question logic.
3. No feature is a decorative placeholder. Every visible control must perform a real action, persist appropriately, expose loading/success/error states, and respect permissions.
4. Keep the existing romantic/friendship archives, answers, bonus-game content, shared-space features, and Supabase records. Migrate additively; never silently overwrite or discard user content.
5. Public profile data is explicitly allowlisted. Private answers, secrets, respondent records, and owner-only configuration never enter public queries.
6. The product must work at phone, tablet, laptop, and wide-desktop sizes. Reduced-motion preferences are respected throughout.

## Design language
- Warm, expressive, intimate, editorial; avoid generic SaaS gradients and sterile admin tables.
- Use a restrained base palette with configurable accent, surface, text, border, and decorative tokens. Themes must be independent from House of Collected Curiosities.
- Rounded cards and panels, considered typography, subtle texture, small ornamental details, and clear hierarchy. Decoration never obscures controls or content.
- Consistent spacing, focus rings, disabled states, keyboard support, accessible contrast, and touch targets.
- Public navigation: persistent desktop sidebar; compact mobile bottom navigation. Mobile navigation must not cover content or keyboard input.
- Owner workspace: searchable collapsible left rail, central work surface, contextual right inspector, and a bottom preview/history tray. On small screens, inspector and navigation become accessible drawers/sheets.

## Shared editor shell
### Global layout
- Header: current workspace and room, save state, undo, redo, preview, publish (where applicable), account menu.
- Left rail: grouped rooms, global search, favourites, recent rooms, counts, clear-search, and no-results state.
- Main canvas: selected content or visual preview, never a blank decorative mock canvas.
- Inspector: contextual controls for the selected object, grouped into Content, Appearance, Layout, Behavior, Accessibility, and Advanced where relevant.
- Bottom tray: device preview selector, validation messages, revision timeline, and unsaved-change summary.
### Shared behavior
- Autosave drafts with visible "Saving / Saved / Offline / Error" state; explicit save remains available for complex operations.
- Undo/redo operates on editor changes, not unrelated server data.
- Dirty navigation prompts before discarding unsaved edits.
- Duplicate, archive, restore, and delete are distinct actions. Destructive actions require confirmation and explain scope.
- Every collection has search, filters, sort, pagination/virtualization as needed, empty state, and useful bulk actions.
- Preview uses the same rendering components as the real public experience.
- All editor mutations validate on client and server. Server authorization is mandatory; hiding a link is not access control.
- Audit owner edits with actor, timestamp, entity, and revision where practical.

## Public app areas

### 1. Home / feed
Visual reference pattern: Instagram feed + Pinterest discovery + compact dashboard.
- Feed cards for relevant activity, updates, saved progress, and shared activity.
- Dashboard widgets can be reordered, hidden, and restored.
- Quick actions for Messages, Together, Play, Discover, and profile.
- Each card has a real destination and useful empty state.
- Feed privacy follows the underlying object's visibility.

### 2. Profile and identity
Visual reference pattern: Instagram profile header/grid + Discord profile identity.
- Header: avatar, banner, display name, unique username, status, bio, optional pronouns/links, follow/connection actions only if product rules support them.
- Sections: posts/keepsakes/highlights/about/collections, each individually configurable.
- Profile layout presets and widget ordering.
- Public/private field controls with preview-as-visitor.
- Share profile URL and copy link.
- Public directory opt-in is separate from profile visibility.
- Report/block/moderation hooks must be defined before broad public discovery.
- Never expose email, private answers, secrets, account IDs, or owner data.

### 3. Messages
Visual reference pattern: Discord channels + WhatsApp conversation clarity.
- Romantic and friendship spaces share a consistent conversation shell but keep content separate.
- Conversation list, unread indicators, search, pinned items, reply threads where supported, attachments, reactions, and voice-message player.
- Message composer supports drafts and accessible keyboard behavior.
- Voice message UI must reflect real audio state (recording, uploading, playing, paused, failed); do not show fake waveforms or controls.
- Message privacy, block/report, and retention behavior must be explicit.

### 4. Together shared space
Visual reference pattern: Milanote boards + scrapbook + Notion sections.
- One shared-space home with internal sections: Our Story, Memory Wall, Letters, Secrets, Time Capsule, Question Jar, Museum, Map/Timeline, and other existing modules.
- Shared-space sections appear as cards/rooms in one coherent navigation system.
- Each section owns its own permissions and visibility.
- Visual board layouts must remain usable on touch screens and screen readers.
- Existing features must be integrated, not replaced with empty tiles.

### 5. Play
Visual reference pattern: Kahoot + Genially.
- Hub for Bonus Game, two-person games, Question Jar, personality quizzes, and existing activities.
- Clear status, progress, resume, and completed states.
- Games are playable end-to-end, not merely linked to editors.
- Scores/progress use clear rules and persistence.

### 6. Discover / directory
Visual reference pattern: Pinterest discovery + Discord member discovery.
- Searchable, filterable public profiles and published public content only.
- Directory categories and featured collections are owner-configurable.
- Respect opt-in visibility and block/report rules.
- Avoid exposing hidden profile details in search snippets or metadata.

### 7. Onboarding and account
- Signup/sign-in leads directly into profile creation when profile is missing.
- Profile setup is short, resumable, and editable later.
- Google sign-in remains disabled unless explicitly re-approved.
- Explain public visibility before publishing profile fields.
- Settings cover account, profile, privacy, notifications, appearance, accessibility, and sessions.

## Editor workrooms: visual structure and real controls

### 8. Creative Studio home
- Searchable room directory grouped by Studio, Design, Content & Replies, Social App, and Site Care.
- Recent rooms, favourites, unsaved changes, draft count, publish state, and activity.
- Quick links create actual entities and route to their editor.
- Search indexes room names, descriptions, tags, and relevant content where permitted.

### 9. Page Architect
Visual reference: Framer/Webflow canvas and layer tree.
- Center canvas with page/device selector; left layer tree; right inspector.
- Add sections/components from a library, reorder via drag/drop and keyboard controls, duplicate, hide, lock, group, and delete.
- Edit text and media in place; configure spacing, alignment, width, background, border, radius, and responsive visibility.
- Support desktop/tablet/mobile overrides with inheritance indicators.
- Undo/redo, named draft, and preview.
- Save only valid structured page configuration; reject unknown component types.

### 10. Theme Atelier
Visual reference: design-token editor.
- Editable semantic tokens: page, surface, elevated surface, text, muted text, border, accent, accent contrast, focus, success, warning, danger.
- HEX/RGB/HSL input, eyedropper only if supported, gradient stops/direction, texture/image overlay, opacity and blend controls.
- Contrast/readability warnings and live samples for buttons, cards, forms, navigation, chat bubbles, and dialogs.
- Apply theme globally or to explicitly supported scopes.
- Theme changes must not flash the default theme during route changes or refresh.

### 11. Theme Wardrobe
Visual reference: Canva Brand Kit and theme collections.
- Theme cards with actual screenshots/swatches, active/draft status, duplicate, rename, export/import, archive, restore.
- Assign theme to app scope or supported individual sections.
- Compare two themes side-by-side.
- Preview before applying; no surprise global change.
- Keep this product's theme storage and tokens separate from House of Collected Curiosities.

### 12. Reply Bubble Atelier
Visual reference: WhatsApp chat appearance.
- Presets plus custom bubble shapes, width, alignment, spacing, border, shadow, background colour/image, crop, overlay, typography, sender label, timestamp, reaction placement.
- Different presets for romantic/friendship and optional reply categories.
- Actual chat preview with sample long/short replies, links, emoji, and attachments.
- Voice-message styling is configured separately from real audio functionality.
- Save reusable presets and apply to selected scope.

### 13. Typography Room
- Font family, pairing, weight, size, line-height, letter spacing, paragraph width, heading scale, and responsive scaling.
- Font preview uses real UI copy and long-form text.
- Fallback stack and font-load failure behavior.
- Contrast and readability hints.

### 14. Decoration Archive
- Asset grid/list, search, type/tag filters, favourites, collections, upload, rename, alt text, and usage references.
- Canvas placement: move, resize, rotate, layer, group, duplicate, lock, opacity, and responsive positioning.
- Decorative assets cannot intercept essential clicks or cover text.
- Warn before removing assets currently used by published pages.

### 15. Animation Workshop
Visual reference: LottieFiles + timeline/keyframe tools.
- Timeline tracks for supported elements; keyframes for position/scale/rotation/opacity where implemented.
- Playback, pause, restart, scrub, duration, delay, easing, loop, and reduced-motion alternative.
- Presets for entrance, exit, hover, reveal, transition, and message animation.
- Validate unsupported properties and cap expensive animation workloads.
- Preview must play the actual selected animation; never present a static mock as playable.
- Store animation definitions as versioned structured data.

### 16. Words & Content Editor
- Searchable content inventory: welcome, intros, standard/nosy descriptions, chapter copy, interstitials, empty states, completion copy, tooltips, letters, announcements.
- Edit in context, preview in actual component, locale-ready keys, draft/published status, and revert.
- Keep content separate by romantic/friendship context where required.
- Avoid hard-coded text duplicates that drift from the editor.

### 17. Question & Reply Library
Visual reference: Typeform builder + Notion database.
- Table/list/board views; search, filters, category, chapter, status, type, and sort.
- Question types: short text, long text, single choice, multiple choice, select-all, optional/required, and any existing supported types.
- Choice editor, answer validation, helper text, visibility, conditional rules only when fully implemented.
- Reorder and bulk actions; duplicate; archive; reply assignment; reply draft/publish; missing-reply queue.
- Preview as respondent and verify answer persistence.
- Preserve stable IDs and respondent answers when editing question text or order.

### 18. Recovered Archive Importer
- Import preview with source, counts, duplicate candidates, exact matches, suggested matches, unmatched entries, and warnings.
- Side-by-side source question and destination candidate; explicit accept/reject match.
- Search, category filters, bulk matching, and hide already-matched items.
- Idempotent imports: repeated import must not create duplicate questions or overwrite curated answers.
- Transaction/rollback or recoverable import batches.
- Report imported, skipped, matched, unmatched, and failed records.
- Keep source provenance and original IDs.

### 19. Bonus Game Editor
- Search all existing rounds by number, title, prompt, category, and content.
- Edit title, prompt, choices, correct/expected answer where relevant, explanation/reveal, ordering, visibility, and grouping.
- Create, duplicate, archive, restore, and reorder rounds.
- Round preview runs the same player component.
- Validation catches empty prompts, duplicate choices, invalid ordering, and missing reveal data.
- Existing round archive must remain intact.

### 20. Chapter Organizer
- Chapter list and sortable sequence; title, intro, description, visibility, and question count.
- Move questions between chapters without changing answer ownership.
- Duplicate chapter with explicit choice to duplicate questions or create references.
- Preview chapter progression and completion.

### 21. Little Interruptions Editor
- Compose funny/romantic/friendship interstitials with rich text and optional media.
- Triggers: before/after chapter, after selected question, milestone, completion, or random eligible point.
- Frequency, audience, active dates, and priority controls.
- Preview trigger simulation and collision validation.
- Respect reduced motion and don't interrupt critical flows.

### 22. Respondent Manager
- Searchable respondent directory, submission state, answer history, export, and data-retention controls.
- Strong owner authorization and audit trail.
- Private respondent data never appears in public APIs.
- Deletion/export flows must follow the app's retention rules and confirm scope.

### 23. Navigation Workshop
- Visual desktop sidebar/mobile dock editor.
- Reorder destinations, group, label, icon, visibility, and role restrictions.
- Preview both layouts and ensure essential destinations remain reachable.
- Save navigation configuration per intended scope.

### 24. Preview & Publishing Center
- Preview published and draft versions using real routes/components.
- Device sizes and logged-in/visitor states.
- Validation: broken links, missing media, empty required content, overflow, contrast, permission leaks, and console/runtime errors.
- Publish confirmation lists changed areas and migration needs.
- Publishing must be atomic or recoverable; never publish an unvalidated half-state.
- Rollback restores a known-good published revision.

### 25. Revision Library
- Automatic checkpoints and named snapshots.
- Compare revisions by field/component; restore whole revision or selected component.
- Show author/time/reason and current published state.
- Prevent restoration from deleting newer unrelated data.

### 26. Media & Keepsakes Library
- Upload, folders, search, tags, file type, size, alt text, crop, and usage tracking.
- Validate file type/size and handle failed uploads.
- Reuse assets across page/theme/message content.
- Deletion warns when referenced; orphan cleanup is separate.

### 27. Responsive Design Lab
- Presets for common phone, tablet portrait/landscape, laptop, and desktop sizes plus custom viewport.
- Device-specific visibility, order, spacing, typography, and image crop.
- Overflow and touch-target checks.
- Keyboard navigation and focus-order inspection.
- Preview with real content and authenticated/visitor state.

### 28. Component Library
- Reusable buttons, cards, panels, bubbles, form controls, profile widgets, and navigation items.
- Variants, states, tokens, props, documentation, usage count, and preview.
- Global component updates show impact before applying.
- Deprecation path rather than breaking existing pages.

### 29. Profile & Identity Studio
- Profile header/banner/avatar, sections, highlights, pinned items, widgets, layout presets, and visibility.
- Preview as public visitor and as account owner.
- Validate image sizes, alt text, username uniqueness, and public-field allowlist.

### 30. Messages & Voice Studio
- Chat theme, bubble presets, composer layout, attachment presentation, reactions, thread presentation, voice player skin, and empty states.
- Distinguish visual configuration from actual audio recording/transmission.
- Test message states: sending, sent, failed, retry, playing, paused, unavailable.

### 31. Together Space Builder
- Configure section order, card style, hero/cover, access scope, empty states, and section-specific layout.
- Preserve each existing module and its data.
- Preview as each permitted participant role.

### 32. Play & Game Lab
- Game catalogue, creation, rounds, rules, scoring, turn order, session state, multiplayer permissions, and completion.
- Simulation mode runs actual game logic with test participants.
- Prevent invalid rules and incompatible game modes.

### 33. Discover & Directory Editor
- Configure categories, featured lists, public profile card fields, sort order, and search facets.
- Only opt-in public records; moderation queue and report actions.
- Preview anonymous visitor results and ensure private fields cannot be queried.

### 34. Privacy & Notification Studio
- Defaults for profile visibility, message requests, shared-space membership, notifications, quiet hours, and blocked accounts.
- Explain each setting in plain language.
- Verify server-side enforcement and notification delivery behavior.
- Never imply a setting is active until persistence succeeds.

### 35. Onboarding & Account Flow Editor
- Configure welcome copy, profile creation steps, optional prompts, progress, and first-use hints.
- Profile creation is first-run priority after signup/login.
- Users can resume, skip optional steps, and edit later.
- Test email confirmation, existing account, incomplete profile, and returning session.

## Global quality requirements
- Responsive acceptance widths: 360, 390, 430, 768, 1024, 1280, and 1440 CSS pixels; include tablet portrait and landscape.
- Keyboard-only navigation, visible focus, screen-reader labels, semantic headings, contrast, and reduced-motion testing.
- Verify authentication and authorization for owner-only editor routes and mutations.
- Verify two separate accounts cannot read each other's private answers, messages, secrets, or drafts.
- Verify public profile API exposes only explicit allowlisted fields.
- Verify every save/reorder/delete/import/publish action survives refresh and session restart.
- Test offline/network failure, expired session, empty collections, large collections, duplicate submission, and retry behavior.
- Run typecheck, lint, unit tests, integration tests, production build, and route smoke tests.
- Use staging/test Supabase data for migrations and destructive test cases. Do not apply unreviewed migrations to production.
- Keep Render as the intended production host. Do not change the production branch or deploy until release gates pass and user-approved deployment settings are confirmed.

## Release gate checklist
- [ ] All existing feature routes accounted for; no accidental removals.
- [ ] All 35 workrooms either implemented or explicitly scoped as not yet release-ready; no fake controls.
- [ ] Every editor control has a real persisted action and permission check.
- [ ] Public/private data boundary independently tested.
- [ ] Existing archives, replies, game rounds, and shared content preserved.
- [ ] Auth and first-run profile creation tested with two accounts.
- [ ] Mobile/tablet/desktop visual and interaction tests pass.
- [ ] Accessibility and reduced-motion checks pass.
- [ ] Unit, integration, end-to-end, type, lint, and production build checks pass.
- [ ] Supabase migration reviewed, backed up, and tested before production.
- [ ] Render deployment uses the verified release commit and passes post-deploy smoke tests.
