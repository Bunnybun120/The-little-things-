# Project audit and first rebuild notes

## Source archive validation

The seed migration `drizzle/migrations/0000_question_bank_and_conversations.sql` contains the following question rows:

- Romantic application: **565 questions across 25 chapters**.
- Friendship application: **248 questions across 19 chapters**.
- Bonus and original jar collections: **90 questions across 9 chapters** (80 bonus/pool questions plus 10 original prototype jar questions).
- Total: **903 questions across 53 chapters**.

The counts below are taken from the actual migration inserts, not inferred from the README:

### Romantic application

| Chapter | Questions |
|---|---:|
| 1. The Face Behind the Application | 25 |
| 2. So, Who Exactly Are You? | 20 |
| 3. The Attraction Investigation | 20 |
| 4. The Love Language Laboratory | 25 |
| 5. The Dating History Confessional | 25 |
| 6. The Ex Files | 40 |
| 7. The Green Flag / Red Flag Department | 20 |
| 8. Communication Is Kind of Important | 15 |
| 9. The Moral Compass | 50 |
| 10. The Family, Friends & Inner Circle Investigation | 20 |
| 11. The Future & The Big Life Questions | 20 |
| 12. The Intimacy & Personal Boundaries Room | 15 |
| 13. The Socials Directory | 10 |
| 14. The Completely Unnecessary Nosiness Department | 30 |
| 15. The Hypothetical Nonsense Department | 15 |
| 16. The Emotional Deep End | 15 |
| 17. The Two-Person Compatibility Check | 15 |
| 18. The Final Interview | 10 |
| 19. The Financial Situation | 25 |
| 20. The Digital Footprint Investigation | 25 |
| 21. The Jealousy & Insecurity Files | 25 |
| 22. The Lifestyle Compatibility Audit | 30 |
| 23. The Past Mistakes & Accountability Archive | 25 |
| 24. The Family Baggage & Boundaries Department | 20 |
| 25. The Awkward but Necessary Conversation | 25 |

### Friendship application

| Chapter | Questions |
|---|---:|
| 1. The Introduction | 10 |
| 2. The Face Behind the Friendship | 10 |
| 3. Your Particular Brand of Chaos | 10 |
| 4. So, Why Do You Want to Be Friends? | 10 |
| 5. The Friendship History Files | 15 |
| 6. What Kind of Friend Are You? | 15 |
| 7. The Social Battery & Boundaries Department | 15 |
| 8. The Moral Compass | 15 |
| 9. The Family & Personal Life Files | 10 |
| 10. The Socials Directory | 8 |
| 11. The Friendship Red Flag Department | 15 |
| 12. The Completely Unnecessary Nosiness Department | 15 |
| 13. The Final Friendship Interview | 10 |
| 14. The Money & Plans Department | 15 |
| 15. The Online Behaviour Files | 15 |
| 16. The Jealousy & Friendship Insecurity Files | 15 |
| 17. The Lifestyle & Everyday Habits Audit | 15 |
| 18. The Friendship Confession Archive | 15 |
| 19. The Family & Personal Boundaries Files | 15 |

### Jar collections

| Collection | Questions |
|---|---:|
| The Midnight Conversation Jar | 10 |
| The Unnecessarily Specific Questions | 10 |
| The Little Things That Matter | 10 |
| The Relationship Reality Check | 10 |
| The Confession Booth | 10 |
| The Secret Preferences Collection | 10 |
| The Personal History Collection | 10 |
| The Hypothetical Trouble Collection | 10 |
| The Original Little Jar | 10 |

## Existing implementation retained

- Separate `/romantic` and `/friendship` conversation routes.
- Supabase authentication and role-based owner access.
- Respondent-specific answer records.
- Published prerecorded replies and draft replies.
- Animated reply reveal component and configurable reveal settings.
- Existing question, chapter, interstitial, settings and respondent editors.
- Existing question migration and database schema.

## First rebuild changes

- Replaced the generic left navigation with a correspondence-house directory and mobile navigation strip.
- Rebuilt the Front Porch as an open-letter landing page with distinct application letters and a prominent owner disclaimer.
- Added a private `/studio` route with owner-role gating and a Creative Studio workbench.
- Added functioning first-pass controls for global palette, font pairing, canvas width, decorative density and ambient motion. These are stored in `site_settings` under `studio_design` and applied site-wide.
- Embedded the existing question, chapter, interstitial, settings and respondent editors in their corresponding Studio rooms.
- Added a viewport preview frame and links to visitor-facing pages.
- Removed platform-specific auth wrapper, preview auth broker, telemetry hook, branding metadata, generated project instructions and direct build-wrapper dependency.
- Switched Google sign-in to Supabase's native OAuth method.
- Added an environment-variable example file and excluded local `.env` files from version control.
- Fixed the owner-auth readiness sequence so private editor routes wait for the role check rather than briefly treating an owner as a visitor.
- Fixed site theme loading so the saved theme and Studio design settings are available to the global theme applier.

## Not complete yet

The Studio is a first working foundation, not the finished full visual editor. The following still require implementation and testing:

- True drag-and-drop page composition and element-level editing.
- Reusable decoration asset library, uploads, layer manager and per-page/device positioning.
- Full responsive design controls for individual pages and components.
- Navigation label/order/visibility editor.
- Component library and reusable style variants.
- Detailed animation timeline and per-effect settings.
- Site-wide content search and inline edit mode.
- Draft/publish workflow, undo/redo, version history and restore points.
- Question archive import/export, archive/restore controls and duplicate review actions.
- Interactive Question Jar favourites/answers and finished completion experience.
- End-to-end testing against the live Supabase project and a production deployment build.

## Validation limitation

The SQL migration was inspected and its insert rows counted locally. The Supabase project itself was not queried, so this confirms the archive packaged in the migration, not the state of a separately hosted live database. A full dependency install/build could not be completed in this environment; TypeScript/TSX syntax transpilation completed without syntax diagnostics.
