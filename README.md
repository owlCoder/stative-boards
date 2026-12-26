<p align="center">
  <img src="docs/logo.svg" alt="Stative Boards logo" width="96" height="96">
</p>

<h1 align="center">Stative Boards</h1>

<p align="center">
  Boards, backlog and sprints for teams. Open source and self-hosted.<br>
  By <a href="https://stative.nl">Stative Software Solutions</a>.
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-c6ff3d?labelColor=101112"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-c6ff3d?labelColor=101112">
  <img alt="PostgreSQL 16 or newer" src="https://img.shields.io/badge/PostgreSQL-16%2B-c6ff3d?labelColor=101112">
  <img alt="Docker Compose" src="https://img.shields.io/badge/Docker-Compose-c6ff3d?labelColor=101112">
</p>

<p align="center">
  <a href="#screenshots">Screenshots</a> ·
  <a href="#features">Features</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#configuration">Configuration</a> ·
  <a href="#running-in-production">Production</a> ·
  <a href="#development">Development</a> ·
  <a href="#contributing">Contributing</a>
</p>

![Sprint board with the sprint chart and member load](docs/screenshots/board.png)

## Screenshots

| Sign in | Projects |
| --- | --- |
| ![Sign-in screen with a board to try](docs/screenshots/login.png) | ![Project overview](docs/screenshots/projects.png) |

| Task | Backlog |
| --- | --- |
| ![Task panel with checklist and comments](docs/screenshots/task.png) | ![Backlog with search and filters](docs/screenshots/backlog.png) |

| Sprints | Peer testing |
| --- | --- |
| ![Sprints](docs/screenshots/sprints.png) | ![Peer testing between projects](docs/screenshots/testing.png) |

| Search (Ctrl+K) | About |
| --- | --- |
| ![Search across projects and tasks](docs/screenshots/search.png) | ![About page](docs/screenshots/about.png) |

**Dark theme**

![Board in the dark theme](docs/screenshots/board-dark.png)

## Features

**Planning**

- A board with drag and drop, your own columns, work-in-progress limits and live updates between browsers.
- A backlog ordered by dragging, with search and filters by priority, label and assignee.
- Sprints with estimates in hours, a burndown chart, load per member, capacity suggestions and retrospectives.
- Tasks with keys such as `SB-27`, labels, attachments, a checklist, comments, priority, due date and assignee.

**Working together**

- Projects are private, with a role per project: Administrator, Member or Viewer.
- Notifications when a task is assigned to you or someone comments on one you take part in.
- Invitation links, and a public read-only link for clients or mentors.
- Peer testing: one project invites another to test it, and the reports land in its backlog as bugs.

**Finding and keeping**

- Search across every project with `Ctrl+K`, an overview of open and overdue work, and "My tasks".
- Export to JSON and CSV (without attached files), a printable report, and import of JSON exports
  (including Tapiz Boards).
- A Trash from which deleted projects can be restored.

**Comfort and safety**

- Serbian (Latin and Cyrillic) and English, light and dark theme, usable on a phone.
- A self-hosted [ALTCHA](https://altcha.org) proof of work against bots, throttling of failed
  sign-ins and passwords stored as scrypt hashes.
- Password reset by email through your own SMTP server.
- No tracking and no outside services: the data, attachments included, stays in your database.

## Quick start

You need Docker with the Compose plugin.

```sh
git clone https://github.com/owlCoder/stative-boards
cd stative-boards
cp .env.example .env   # set POSTGRES_PASSWORD and BETTER_AUTH_SECRET
docker compose up -d --build
```

Open <http://localhost:3004> and create an account. The database is migrated when
the application starts.

## Configuration

| Variable | Meaning |
| --- | --- |
| `POSTGRES_PASSWORD` | Password of the bundled database. Required. |
| `BETTER_AUTH_SECRET` | Session secret, `openssl rand -base64 32`. Required. |
| `BETTER_AUTH_URL` | The address people use. Set it to your `https://` address in production. |
| `ALLOW_SIGNUP` | `false` closes registration; invitation links keep working. |
| `BOT_CHECK` | `off` disables the bot check. The check needs HTTPS or `localhost`, so switch it off if the app is served over plain HTTP. |
| `SMTP_HOST`, `SMTP_FROM` | Mail server and sender address. Both turn on password reset by email. |
| `SMTP_PORT` | Default 587 (STARTTLS); 465 uses TLS from the start. |
| `SMTP_USER`, `SMTP_PASSWORD` | Sign-in to the mail server, if it needs one. |
| `APP_PORT` | Port on the host, default 3004. |
| `TZ` | Time zone for dates and deadlines, default `Europe/Belgrade`. |

## Running in production

- Put it behind a reverse proxy with TLS. The proxy must pass the `Host` header
  and must not buffer `/api/projects/*/events` (the live updates). With
  [Caddy](https://caddyserver.com) this is enough:

  ```
  boards.example.com {
      reverse_proxy 127.0.0.1:3004
  }
  ```

- Set `APP_PORT=127.0.0.1:3004` so that only the proxy can reach the application.
- Run **one** application instance: live updates, sign-in throttling and used
  bot-check solutions are kept in its memory.

**Update**

```sh
git pull && docker compose up -d --build
```

**Back up and restore**

```sh
docker compose exec db pg_dump -U stative stative_boards > backup.sql
# into an empty database:
docker compose exec -T db psql -U stative stative_boards < backup.sql
```

Attachments (up to 10 MB each) are stored in the database, so this one file holds
them too. A reverse proxy must allow request bodies of at least 11 MB.

**Forgotten password.** With SMTP configured, the sign-in page offers a reset
link by email; it works for one hour, once. The link points to `BETTER_AUTH_URL`.
Without email, whoever runs the server issues a temporary password:

```sh
docker compose exec app node reset-password.cjs --email person@example.com
```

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

Built with Next.js, React, TypeScript, Tailwind CSS, PostgreSQL, Drizzle and
Better Auth. The layers and the decisions behind them are in
[the architecture notes](docs/ARCHITECTURE.md).

## Not there yet

A new Android app, and notifications by email. Ideas and votes are welcome in the
[issues](https://github.com/owlCoder/stative-boards/issues).

## Contributing

Bug reports, ideas and pull requests are welcome. Start with
[CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md).
Report vulnerabilities privately, as described in [SECURITY.md](SECURITY.md).
Changes are listed in the [changelog](CHANGELOG.md).

## License

[GNU AGPL-3.0](LICENSE). If you run a modified version as a service, you have to
offer its source to the people who use it. The Stative names and marks belong to
their owner. See [NOTICE](NOTICE).
