# Project roadmap

## Preserved foundation
- [x] Load the official question archive from the SQL migration: 565 romantic, 248 friendship, 80 bonus/pool and 10 original jar questions (903 total).
- [x] Keep romantic and friendship applications as separate conversation experiences.
- [x] Keep prerecorded replies, drafts, typing reveal settings and interstitial messages.
- [x] Keep respondent email authentication and respondent-specific answer records.
- [x] Keep the owner-only question, chapter, reply, settings, interstitial and respondent management tools.

## First visual and editor rebuild
- [x] Replace the generic site navigation with the correspondence-house directory and mobile navigation.
- [x] Rebuild the Front Porch as a decorated open-letter welcome page with separate romantic/friendship entry points and the prominent owner disclaimer.
- [x] Add a private Creative Studio route protected by the owner role.
- [x] Add working site-wide palette, typography pairing, canvas width, decorative-density and ambient-motion controls.
- [x] Add editable desktop/mobile navigation labels and footer signature.
- [x] Embed the existing content and respondent editors into Creative Studio rooms.
- [x] Remove platform-specific authentication, preview storage, telemetry, metadata, build wrapper and project configuration references.

## Remaining editor construction
- [~] Select visitor-page elements in the real route preview and apply persistent style/text overrides; Front Porch sections and decorations can be rearranged. Arbitrary component insertion, resizing and universal page layout editing remain outstanding.
- [ ] Independent desktop/tablet/mobile layouts, with device-specific element positions and spacing.
- [ ] Decoration archive with real asset uploads, categories, crop/rotate, layer ordering, page/theme assignment and device-specific placement.
- [~] Global motion settings plus per-decoration still/float/sway/twinkle controls with reduced-motion handling. Arbitrary timeline/keyframe editing remains outstanding.
- [ ] Reusable component library and component-level global styles/overrides.
- [ ] Full navigation workshop with ordering, visibility, nested navigation and per-device behavior.
- [ ] Media/file room with asset usage tracking and safe replacement.
- [~] Direct click-to-edit for visitor-preview headings, paragraphs, links, buttons, cards, sections and labels; leaf text and basic style overrides persist in the design record. Stable editor IDs and rich nested content editing remain outstanding.
- [ ] Site-wide content search.
- [ ] Interaction/behavior editor and access/privacy/storage management room.
- [~] Separate draft/published settings, workbench undo/redo, named bounded revision snapshots, restore, and portable JSON backups exist. Autosave, visual diffs and optimistic concurrency controls remain outstanding.

## Remaining visitor experience
- [ ] Complete progress tracking and save/return experience across all chapters.
- [ ] Finish Question Jar favorites, saved answers and custom-question tools.
- [ ] Finish application completion pages and final letters.
- [ ] Add remaining decorative paper treatments, layered assets and carefully tuned animations.
- [~] Global keyboard focus visibility, coarse-pointer target sizing, reduced-motion overrides, overflow-safe media and inherited min-inline-size hardening are implemented in the shared stylesheet; screen-reader audit and route-by-route assistive-technology verification remain outstanding.

## Verification and deployment
- [x] GitHub Actions verification workflow (lint/typecheck/tests/build as configured by the repository) passes on the current feature branch; live-device/browser QA remains outstanding.
- [ ] Verify Supabase authentication, role policies and respondent separation against the live project.
- [ ] Verify native Supabase Google OAuth redirect configuration if Google sign-in is enabled.
- [ ] Deploy to an independent host with the required environment variables and verify custom-domain presentation without platform branding.
