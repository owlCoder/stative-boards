<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Stative Boards

Self-hosted boards, backlog and sprints. Next.js (App Router, server actions),
React, TypeScript, Tailwind CSS, Drizzle on PostgreSQL, Better Auth. Read
[README.md](README.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) first.

## Commands

| Command | Use |
| --- | --- |
| `npm run dev` | Development server on http://localhost:3004. |
| `npm run lint`, `npm run typecheck` | Always, before handing over. |
| `npm test` | Unit tests (`tests/*.test.ts`). |
| `npm run test:integration` | Services against a throwaway PostgreSQL in Docker. |
| `npm run test:e2e` | Browser flow against a production build. `SHOTS=<dir>` saves screenshots. |
| `npm run db:generate` | New migration after a schema change. |
| `npm run seed:demo` | Demo data, empty database only. |

## Where things are

| Path | Holds |
| --- | --- |
| `src/domain` | Types, Zod schemas, pure rules. No framework or database. |
| `src/application` | Services and repository ports. |
| `src/infrastructure` | Drizzle schema, queries, repositories. |
| `src/lib` | Auth, guards, server actions, live updates, bot check. |
| `src/features/<area>` | Views of one area (board, auth, projects, qa, about, shell). |
| `src/components/ui` | Our own controls. |
| `src/i18n` | `sr` and `en` dictionaries, Cyrillic transliteration, error texts. |
| `scripts`, `tests`, `drizzle` | Tooling, tests, migrations. |

A change usually goes schema → repository → port → service → action → view.

## Rules

- Every server action validates its input and checks the project role itself.
  Hiding a button is never the check.
- Keep the project-row lock around ordering, column, sprint and numbering changes.
- Schema changes need a migration.
- User-facing text goes into both `sr` and `en`; server error messages also into
  `src/i18n/errors.ts`. The tone is formal and short.
- Use the controls in `src/components/ui`; no system selects, date fields,
  checkboxes, tooltips or dialogs. Buttons and tabs with text carry an icon
  (`components/ui/icons.tsx`).
- Colours come from the variables in `app/globals.css` and must work in both
  themes. The lime panels use fixed dark text.
- Check a change of the interface in the browser, in both themes and on a narrow
  screen, not only with the type checker.
- Do not commit `.env*` files or real user data; screenshots use demo data.

## Traps

- Without joins Drizzle renders a column as a bare `"id"`: correlated subqueries
  name the outer table (`${sprints}.id`).
- Cyrillic is transliterated from Serbian Latin at run time. A name that must
  stay in Latin script goes into `KEEP` in `i18n/cyrillic.ts`.
- The bot check needs Web Crypto, so HTTPS or `localhost`. A solution is accepted
  once; renew it after every submit.
- Used bot-check solutions, sign-in throttling and live updates live in memory:
  one application instance.
- `/api/attachments` is left out of the proxy matcher, which would buffer the
  upload; the routes check the session and the origin themselves.
- A route that changes data calls `isSameOrigin`; server actions already check.
