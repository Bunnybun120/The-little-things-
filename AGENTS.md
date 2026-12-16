# Project guidance

- This is a TanStack Start + React + TypeScript application.
- Preserve the existing Supabase authentication, role checks, row-level security assumptions, respondent data, and question-bank wording.
- Do not replace the official question archive with sample content.
- Keep the private Creative Studio restricted to the authenticated owner role.
- Use the generated TanStack route tree; route files belong in `src/routes/`.
- Keep secrets out of source control. Use environment variables for Supabase configuration.
- Test changes with `npm run lint`, `npm test`, and `npm run build` when dependencies and environment configuration are available.

## Conversational quiz layout and screen space

- Treat the romantic and friendship question flows as conversational quizzes. Inspect their shared question components and parent containers before changing layout; fixing text size alone is not enough if a narrow container or navigation rail is the cause.
- Preserve the existing question archive, wording, types, answer choices, themes, progress, reply reveal, and saved-answer behavior. Do not replace existing questions with sample or placeholder content.
- Give questions, answer choices, and image content a readable, touch-friendly layout that adapts to phone, tablet/iPad portrait and landscape, and desktop viewports without clipping or unnecessary nested scrolling.
- Keep the question and result/completion experiences equally readable. Test both iPad-sized and desktop viewports, and verify logged-in and logged-out states. If there is no separate quiz-results route, do not invent one; keep the existing completion behavior intact.
- Provide keyboard-accessible alternatives for drag interactions, visible focus, and practical touch targets. Respect reduced-motion settings and text zoom.
