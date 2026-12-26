# Stative Boards

Project boards, backlog and sprints for teams. Open source and self-hosted, by
[Stative Software Solutions](https://stative.nl).

![Sprint board](docs/screenshots/board.png)

## What it does

- **Board** with drag and drop, your own columns, work-in-progress limits and live updates between browsers.
- **Backlog and sprints**: estimates in hours, sprint chart, load per member, capacity suggestions and retrospectives.
- **Tasks** with keys such as `SB-27`, checklist, comments, priority, due date and assignee.
- **Peer testing** between projects: one project invites another to test it; the reports land in its backlog as bugs.
- **People and roles** per project: Administrator, Member, Viewer. Invitation links and a public read-only link.
- **Export** to JSON and CSV, a printable report, and import of JSON exports (including Tapiz Boards).
- **Bot protection** on sign-in and sign-up with a self-hosted [ALTCHA](https://altcha.org) proof of work: no third party, no tracking.
- **Serbian** (Latin and Cyrillic) and **English**, light and dark theme, usable on a phone.

| Task | Peer testing |
| --- | --- |
| ![Task panel](docs/screenshots/task.png) | ![Peer testing](docs/screenshots/testing.png) |

| Sign in | Dark theme |
| --- | --- |
| ![Sign in](docs/screenshots/login.png) | ![Dark board](docs/screenshots/board-dark.png) |

## Run it with Docker

```sh
git clone https://github.com/owlCoder/stative-boards
cd stative-boards
cp .env.example .env   # set POSTGRES_PASSWORD and BETTER_AUTH_SECRET
docker compose up -d --build
```

Open <http://localhost:3004> and create an account. The database is migrated when
the application starts.

| Variable | Meaning |
| --- | --- |
| `POSTGRES_PASSWORD` | Password of the bundled database. Required. |
| `BETTER_AUTH_SECRET` | Session secret, `openssl rand -base64 32`. Required. |
| `BETTER_AUTH_URL` | The address people use. Set it to your `https://` address in production. |
| `ALLOW_SIGNUP` | `false` closes registration; invitation links keep working. |
| `BOT_CHECK` | `off` disables the bot check. The check needs HTTPS or `localhost`, so switch it off if the app is served over plain HTTP. |
| `APP_PORT` | Port on the host, default 3004. |
| `TZ` | Time zone for dates and deadlines, default `Europe/Belgrade`. |

### In production

- Put it behind a reverse proxy with TLS. The proxy must pass the `Host` header
  and must not buffer `/api/projects/*/events` (the live updates).
- Run **one** application instance: live updates and sign-in throttling are kept
  in its memory.
- Back up the database:
  `docker compose exec db pg_dump -U stative stative_boards > backup.sql`
- There is no outgoing email. If someone forgets a password, whoever runs the
  server issues a temporary one:
  `docker compose exec app node reset-password.cjs --email person@example.com`

## Development

Node.js 22 or newer and PostgreSQL 16 or newer.

```sh
npm ci
cp .env.example .env   # set DATABASE_URL and BETTER_AUTH_SECRET
npm run db:migrate
npm run seed:demo      # optional demo data, empty database only
npm run dev            # http://localhost:3004
```

| Command | Checks |
| --- | --- |
| `npm run lint`, `npm run typecheck` | Code. |
| `npm test` | Unit tests. |
| `npm run test:integration` | Services against a throwaway PostgreSQL (needs Docker). |
| `npm run test:e2e` | Main flows in a browser against a production build (needs Docker and `npx playwright install chromium`). |

Built with Next.js, React, PostgreSQL, Drizzle and Better Auth. See
[the architecture notes](docs/ARCHITECTURE.md).

## License

[GNU AGPL-3.0](LICENSE). If you run a modified version as a service, you have to
offer its source to the people who use it. The Stative names and marks belong to
their owner. See [NOTICE](NOTICE).
