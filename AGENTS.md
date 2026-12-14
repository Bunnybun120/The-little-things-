# Project guidance

- This is a TanStack Start + React + TypeScript application.
- Preserve the existing Supabase authentication, role checks, row-level security assumptions, respondent data, and question-bank wording.
- Do not replace the official question archive with sample content.
- Keep the private Creative Studio restricted to the authenticated owner role.
- Use the generated TanStack route tree; route files belong in `src/routes/`.
- Keep secrets out of source control. Use environment variables for Supabase configuration.
- Test changes with `npm run lint`, `npm test`, and `npm run build` when dependencies and environment configuration are available.
