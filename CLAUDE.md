# SkillTrack — Skills Learning Tracker

A personal practice journal: users log practice sessions, track streaks and goals across
the skills they're learning, and visualize consistency through progress rings and a
GitHub-style heatmap calendar. Frontend-only — all data lives in the browser.

## Commands

| Command                | What it does                                   |
| ---------------------- | ---------------------------------------------- |
| `npm start`            | Dev server on http://localhost:4200            |
| `npm run build`        | Production build                               |
| `npm test`             | Vitest unit suite, single run                  |
| `npm run test:watch`   | Vitest in watch mode                           |
| `npm run e2e`          | Playwright end-to-end tests (desktop + mobile) |
| `npm run e2e:ui`       | Playwright interactive UI mode                 |
| `npm run format`       | Prettier write                                 |
| `npm run format:check` | Prettier check                                 |

## Stack

- **Angular 21.2, zoneless** — no `zone.js`, standalone components, signals
- **SCSS** with CSS custom-property design tokens — no Tailwind
- **Angular Material 21** (Material 3), themed from the project tokens
- **Lucide** icons (`lucide-angular`), self-hosted Inter + Space Grotesk fonts
- **Vitest** unit tests via `@angular/build:unit-test`, **Playwright** for E2E
- **localStorage** persistence; authentication is simulated client-side

## Conventions

- **Zoneless.** `angular.json` has no `polyfills` entry — keep it that way.
- **Signals-first.** State in `signal()` / `computed()` / `linkedSignal()`. Use `input()`,
  `output()`, `model()`, `viewChild()` — not decorators. Use `inject()`, not constructor
  injection.
- **New control flow only**: `@if`, `@for` (always with `track`), `@switch`, `@defer`.
  Never `*ngIf` / `*ngFor`.
- **File naming**: `skill-card.ts` / `.html` / `.scss` — no `.component` suffix. Class
  names carry no `Component` suffix either (`class SkillCard`).
- **Design tokens stay CSS custom properties** (`src/styles/_theme.scss`). Never convert
  them to Sass variables — dark mode swaps them at runtime. Sass is for nesting, mixins,
  and layout only.
- **Dates are local calendar days**, stored as `YYYY-MM-DD` strings — never UTC
  timestamps. A session logged at 11:55 PM belongs to that day. Only `createdAt` /
  `updatedAt` audit fields are ISO timestamps.
- **Animations are plain CSS.** `@angular/animations` is deprecated and not installed.
  Use CSS transitions and `@keyframes`, plus `animate.enter` / `animate.leave` for
  elements entering or leaving the DOM. Animate only `transform` and `opacity`. Wrap
  every animation in the `motion-safe` mixin.
- **TDD**: failing test → confirm it fails → minimal implementation → confirm it passes →
  commit.
- **Accessibility is built in, not bolted on.** Visible labels, correct heading order,
  `:focus-visible` styling, ≥44×44px touch targets, never color as the sole signal.
- **Keep it simple and DRY.** Prefer the plainest thing that satisfies the test. No
  abstraction until a second caller exists.
- **No learning notes in the repo.** This project doubles as a learning exercise, but nothing
  that reads as tutorial, teaching, or "how AI built this" belongs in a committed file.
  `CLAUDE.md`, the README, and code comments stay purely technical, as if written by a team
  that already knows Angular. Explanations go in chat or in gitignored `notes/`.
- **No SSR.** Static SPA; deployment needs an SPA fallback rewrite.
- `strict` TypeScript. No `any`, no `!` assertions used to silence the compiler.

## Architecture

Three layers under `src/app/`:

1. **`core/models` + `core/utils`** — pure TypeScript, no Angular. Duration parsing,
   local-date math, streak calculation, heatmap aggregation, goal pacing. Unit-tested in
   isolation.
2. **`core/storage` + `core/services`** — signal stores persisting through a
   `StorageAdapter` interface. Guest mode injects an in-memory adapter; account mode
   injects the localStorage adapter.
3. **`features/*`** — lazy-loaded route components consuming stores via `inject()` and
   deriving everything else with `computed()`. Reusable presentation pieces live in
   `shared/ui/`.

Global styles in `src/styles/`: `_theme.scss` (all design tokens, light and dark),
`_material-bridge.scss` (points Material's M3 tokens at ours), `_mixins.scss`,
`_base.scss`.

## Workflow

Work happens one phase at a time, each on its own branch:

```bash
git checkout main && git pull
git checkout -b phase/NN-slug
# ... TDD commits ...
npm test && npm run build && npm run e2e && npm run format:check
gh pr create --base main --fill
```

Review the PR, then merge. **Never commit directly to `main`.**

The phase plan lives in `docs/plans/2026-08-01-skills-learning-tracker.md`. It carries interfaces
and acceptance criteria, not step-by-step code. **Expand the phase to step level before executing
it** — re-read the relevant `requirements/` sections and check current Angular/Material APIs first,
since code written in advance goes stale. Once a phase ships, collapse it back to a short summary:
the merged code is the source of truth, and stale steps actively mislead.

## Local-only context

`requirements/` is gitignored. It holds the product spec, brand kit, accessibility
checklist, sample seed data, and `preview.jpg` (a dashboard concept reference). Read it
before UI work; never commit it. Anything the build needs is copied into `src/`.
