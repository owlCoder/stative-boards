<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Stative Boards

Read [README.md](README.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) first.

- Every server action validates its input and checks the project role itself.
- User-facing text goes into both `sr` and `en` dictionaries; server error
  messages also into `src/i18n/errors.ts`. The tone is formal and short.
- Use the controls in `src/components/ui`; no system selects, date fields or dialogs.
  Buttons and tabs with text carry an icon.
- Keep the project-row lock around ordering, column, sprint and numbering changes.
- Schema changes need a migration: `npm run db:generate`.
- Before handing over: `npm run lint`, `npm run typecheck`, `npm test`,
  `npm run test:integration` and `npm run test:e2e`.
