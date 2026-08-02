# SkillsLearningTracker

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.3.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Seed data

The bundled sample data (`src/app/core/seed/sample-skills.json`) covers sessions from
`2026-02-20` to `2026-03-19` — about 4 weeks, not the ~4 months the data's own README
implies. Dates are shifted forward at load time so streaks stay live relative to today,
but the covered span stays the same width. Because of that, the heatmap's default visible
range is set to the last ~18 weeks rather than 12 months when the dashboard lands, so the
guest dashboard reads as dense rather than mostly empty.

## Authentication

Authentication is **simulated entirely client-side** — there is no backend. Accounts
(email, salted-and-hashed password, id, timestamps) live in `localStorage`, and
passwords are hashed with `crypto.subtle.digest('SHA-256', salt + password)` before
they're ever written to disk — plaintext passwords are never stored. This is enough to
demonstrate sign-up, sign-in, sign-out, password reset, and per-account data isolation,
but it is **not a security boundary**: anyone with access to the browser's storage can
read or forge accounts. Do not reuse this pattern, or a real password, in a production
system.

Guest mode bypasses accounts entirely — `enterGuestMode()` seeds an in-memory adapter
with the sample dataset, so guest data never touches `localStorage` and vanishes on
reload.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
