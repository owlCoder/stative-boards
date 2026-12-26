# Architecture

## Layers

| Folder | Holds |
| --- | --- |
| `src/domain` | Types, Zod schemas and pure rules (roles, sprint chart, capacity). |
| `src/application` | Services and repository ports. |
| `src/infrastructure` | Drizzle schema, queries and repositories (PostgreSQL). |
| `src/lib` | Authentication, access guards, server actions, live updates. |
| `src/features`, `src/components/ui` | React views and our own controls. |
| `src/app` | Routes. |

## Access

Projects are private. A person who is not a member gets the same answer as for a
project that does not exist. Roles are per project; there is no instance
administrator.

| Role | May |
| --- | --- |
| Viewer | Read and comment. |
| Member | Also change tasks and sprints, report bugs in testing sessions. |
| Administrator | Also manage people, columns, links, testing sessions, export and Trash. |

Every server action checks the role itself (`src/lib/guards.ts`); hiding a button
is never the check. A project always keeps at least one administrator, enforced
under a lock on the project row.

The Better Auth HTTP routes are not mounted. Sign-in and sign-up are server
actions, which require a solved ALTCHA challenge (`lib/bot-check.ts`, issued by
`/api/altcha`), apply `ALLOW_SIGNUP` and throttle failed attempts. Invitation,
testing and session tokens are stored as hashes.

## Password reset

Better Auth issues and checks the token; `lib/password-mail.ts` writes the email.
The token is stored hashed, works once and for an hour, and a successful reset
signs the account out everywhere and voids older links. The request answers the
same whether or not the address has an account, and the message is sent in the
background so the timing does not differ either. The link is built from
`BETTER_AUTH_URL`, never from the request's `Host` header.

## Attachments

Stored as `bytea` next to the task they belong to: one `pg_dump` backs up
everything and deleting a task deletes its files. Uploads go through
`/api/attachments`, which checks the origin, the size and the role; downloads go
through `/api/attachments/[id]`, which checks membership. The type is read from
the bytes: only real images are shown in the browser, everything else is
downloaded. They are not part of the project export.

## Notifications

Written by the server action that assigns a task or adds a comment. The list and
the counter join on current memberships, so leaving a project hides its
notifications. The counter is read by polling a `GET` route.

## Peer testing

An administrator opens a session and gets a link. An administrator of another
project accepts it for that project. Members of the testing project report bugs,
which become tasks of type `bug` in the tested project's backlog. The testers see
only the reports of their session and the verdict on each; they get no access to
the tested project.

## Task order

`stories.position` is one sequence per column, shared by all sprints, so order
only has a meaning within the list a person sees: a board column (the active
sprint) or the backlog. A move sends the index in that list; the repository locks
the project row, rebuilds the list, and renumbers it in one `UPDATE`. The same
lock serialises sprint start and finish, column changes and task numbering.

`completed_at` is set when a task enters the Done column and cleared when it
leaves. The sprint chart is computed from it.

## Live updates

A change publishes the project id on an in-process emitter; open pages listen on
`/api/projects/[id]/events` (server-sent events) and refresh. This assumes one
application instance. Several instances would need a shared channel such as
PostgreSQL `LISTEN/NOTIFY`.

## Interface

No component library. Controls that the browser would draw in its own style
(drop-down lists, date fields, file fields, tooltips, validation messages) are in
`src/components/ui`; `globals.css` covers scrollbars and the rest.

Serbian in Latin script is the source dictionary. The Cyrillic one is
transliterated from it at run time; English mirrors its shape. Server messages are
written in Serbian and translated in the browser (`src/i18n/errors.ts`).

## Search

`Ctrl+K` lists projects and pages the browser already has; tasks come from a
server action that joins on the caller's memberships, so it cannot return
anything from a project they do not belong to.

## SQL note

In a query without joins Drizzle renders a column as a bare `"id"`. Inside a
correlated subquery that would bind to the inner table, so subqueries name the
outer table in full (`${sprints}.id`).
