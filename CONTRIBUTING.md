# Contributing

Issues and pull requests are welcome. For a larger change, open an issue first so
we can agree on the direction.

## Reporting a problem

Say what you did, what you expected and what happened, with the version (shown on
the About page), the browser and, if you can, a screenshot. Report
vulnerabilities privately, see [SECURITY.md](SECURITY.md).

## Making a change

1. Set up the project as described in [README.md](README.md#development).
2. Keep the change focused and follow [the architecture notes](docs/ARCHITECTURE.md).
3. Put new interface text in both dictionaries, `sr` and `en`.
4. Add or extend a test for the behaviour you change.
5. Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration`
   and `npm run test:e2e`.
6. Open the pull request and describe what changes for the person using the app.
   Include a screenshot when the interface changes.

Contributions are accepted under the project license, GNU AGPL-3.0.
