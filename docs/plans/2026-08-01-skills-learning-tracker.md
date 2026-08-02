# Skills Learning Tracker — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan phase-by-phase. Steps use checkbox (`- [ ]`) syntax for tracking.

## Context

The repo is an Angular 21.2 app (zoneless, SCSS, Vitest wired via `@angular/build:unit-test`) at `github.com/A-Selim/skills-learning-tracker`. Phase 0 is merged, so the themed shell, Material M3 bridge, and Playwright harness already exist. The product spec lives in `requirements/` — which is **gitignored**, so it is local-only reference material and its contents must be copied into the repo where the build needs them (notably the design tokens).

We are building **Skills Learning Tracker**: a personal practice journal where users log sessions, track streaks, set goals, and visualize consistency through progress rings and a GitHub-style heatmap. Value proposition: _"See every hour you've invested in becoming better."_

The work is deliberately split into 15 phases. Each phase is executed on its own branch, opened as a PR, reviewed, tested, and only then merged. **No code lands on `main` without a PR.**

### Decisions made (locked)

| Decision     | Choice                                                 | Consequence                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PR workflow  | Install `gh` CLI in Phase 0                            | Each phase ends with `gh pr create`; `/code-review` runs against the real PR                                                                                                                                                |
| Backend      | **Frontend-only**, localStorage                        | No Supabase; core reqs #6/#9 satisfied in simulated form (see below)                                                                                                                                                        |
| Auth         | **Simulated local auth**                               | Real sign-up/sign-in/reset UI + route guards, accounts in localStorage, password hashed with SubtleCrypto. Guest mode = ephemeral seeded data. README must state plainly that auth is simulated and not a security boundary |
| Landing page | Minimal now (Phase 3), full later (Phase 12)           | Guest mode needs a `/` entry point from day one                                                                                                                                                                             |
| UI library   | **Angular Material 21, used everywhere possible**      | Material M3 theme wired to brand tokens; only the progress ring, heatmap, and bento layout are hand-built (Material has no equivalent)                                                                                      |
| Extras       | Playwright E2E, dark mode, animated micro-interactions | Phases 10, 11, 14                                                                                                                                                                                                           |

### Plan granularity — read this

Only the phase being worked on is expanded to full TDD step level. Phases 2–14 are specified with
branch name, files, exact interfaces, acceptance criteria, and test strategy — but **not**
step-by-step code. This is deliberate: code written today for Phase 9 would be stale by the time we
reach it. **At the start of each phase, expand that phase to step level first** (re-reading the
relevant `requirements/` sections and querying context7 for current Angular/Material APIs), then
execute.

Once a phase ships, collapse it back to a one-paragraph summary — the merged code becomes the source
of truth, and step-level detail left behind only drifts out of sync with the repo. Phase 0 has already
been collapsed this way; Phase 1 below is the one currently expanded.

---

## Global Constraints

Global Constraints live in **`CLAUDE.md` → Conventions**, which is the single source of truth for
them. They apply implicitly to every task in every phase — read that file first.

### Phase workflow (identical for every phase)

```bash
git checkout main && git pull                    # start from latest main
git checkout -b phase/NN-slug                    # branch per phase
# ... TDD steps, committing frequently ...
npm test && npm run build                        # must both pass
gh pr create --fill --base main                  # open PR
```

Then: `/code-review` on the PR → address feedback via `superpowers:receiving-code-review` → merge → delete branch. **Never commit directly to `main`.**

---

## Architecture

A single-page Angular app with three layers:

1. **Pure domain logic** (`core/utils`, `core/models`) — no Angular, no DOM. Duration parsing, local-date math, streak calculation, heatmap aggregation, goal pacing. Fully unit-tested in isolation; this is where the spec's genuinely tricky requirements live.
2. **Signal stores over a storage adapter** (`core/storage`, `core/services`) — `SkillsStore` / `SessionsStore` hold signals and persist through a `StorageAdapter` interface. Guest mode injects an in-memory adapter; account mode injects the localStorage adapter. Same store code, different adapter — which is also what makes a future swap to a real backend a one-file change.
3. **Feature components** (`features/*`) — lazy-loaded routes, each consuming stores via `inject()` and deriving everything else with `computed()`.

### File structure

```
src/
  styles.scss                       global entry: imports theme + material bridge + base
  styles/
    _theme.scss                     THE theme — every brand token, light + dark (from requirements/starter/tokens.css, restructured for a manual toggle)
    _material-bridge.scss           mat.theme() + mat.theme-overrides() pointing Material's M3 tokens at _theme.scss
    _mixins.scss                    breakpoints, card, focus-ring, visually-hidden, reduced-motion
    _base.scss                      resets, typography defaults, skip-link
  app/
    core/
      models/       skill.ts  session.ts  account.ts  preferences.ts (Phase 10, not Phase 1 — see below)
      utils/        local-date.ts  duration.ts  streaks.ts  heatmap.ts  goal-pace.ts
      storage/      storage-adapter.ts  local-storage-adapter.ts  memory-adapter.ts
      services/     auth.ts  skills-store.ts  sessions-store.ts  practice-timer.ts  theme.ts  notify.ts
      guards/       auth-guard.ts
      seed/         seed-data.ts
    shared/
      ui/           progress-ring/  streak-badge/  empty-state/  skeleton/  confirm-dialog/  stat-tile/
    features/
      landing/      landing.ts
      auth/         sign-in/  sign-up/  reset-password/
      shell/        shell.ts  topbar/
      dashboard/    dashboard.ts  featured-skill-card/  skill-card/  next-up-nudge/
      skills/       skill-form-dialog/  skill-detail/
      sessions/     session-log-panel/  session-list/  duration-field/
      heatmap/      heatmap.ts  heatmap-tooltip/  heatmap-table-view/
    app.ts  app.html  app.scss  app.routes.ts  app.config.ts
e2e/                              Playwright specs
docs/plans/2026-08-01-skills-learning-tracker.md
CLAUDE.md
```

### Core interfaces (referenced by every later phase)

> **Field names match `requirements/data/sample-skills.json` exactly.** The sample data is the seed for guest mode, so adopting its shape means zero mapping code — `JSON.parse` produces valid domain objects directly. `updatedAt` is the one addition (the sample has no edit history; core req #2 requires editing sessions).

```ts
// core/models/skill.ts
export type GoalType = 'weekly' | 'total';
export interface Goal {
  readonly type: GoalType;
  readonly targetHours: number;
}
export interface Skill {
  readonly id: string;
  readonly name: string;
  readonly color: string; // hex, chosen from SKILL_COLORS
  readonly goal: Goal | null;
  readonly createdAt: string; // ISO timestamp
}
export type SkillInput = Omit<Skill, 'id' | 'createdAt'>;

// core/models/session.ts
export interface Session {
  readonly id: string;
  readonly skillId: string;
  readonly durationMinutes: number;
  readonly date: LocalDate; // 'YYYY-MM-DD', local calendar day
  readonly notes: string | null;
  readonly createdAt: string; // ISO timestamp, precise moment
  readonly updatedAt: string;
}
export type SessionInput = Omit<Session, 'id' | 'createdAt' | 'updatedAt'>;

// core/utils/local-date.ts
export type LocalDate = string & { readonly __brand: 'LocalDate' };
export function todayLocal(now?: Date): LocalDate;
export function toLocalDate(value: Date): LocalDate;
export function parseLocalDate(value: string): LocalDate | null;
export function addDays(date: LocalDate, days: number): LocalDate;
export function diffInDays(from: LocalDate, to: LocalDate): number; // to - from
export function startOfWeek(date: LocalDate): LocalDate; // Monday
export function eachDay(from: LocalDate, to: LocalDate): LocalDate[];

// core/utils/duration.ts
export function parseDuration(input: string): number | null; // → minutes, null if invalid
export function formatDuration(minutes: number): string; // 90 → '1h 30m'
export function formatHours(minutes: number): string; // 2850 → '47.5h'

// core/utils/streaks.ts
export type StreakStatus = 'active' | 'at-risk' | 'broken';
export interface StreakInfo {
  readonly current: number;
  readonly longest: number;
  readonly status: StreakStatus;
  readonly lastPracticedOn: LocalDate | null;
}
export function calculateStreak(dates: readonly LocalDate[], today: LocalDate): StreakInfo;

// core/utils/heatmap.ts
export interface DayAggregate {
  readonly date: LocalDate;
  readonly minutes: number;
  readonly sessionCount: number;
  readonly skillIds: readonly string[];
}
export type HeatmapLevel = 0 | 1 | 2 | 3 | 4;
export function aggregateByDay(
  sessions: readonly Session[],
  skillId?: string,
): ReadonlyMap<LocalDate, DayAggregate>;
export function levelFor(minutes: number): HeatmapLevel; // 0 / <30 / 30-59 / 60-119 / 120+
export function buildHeatmapGrid(
  aggregates: ReadonlyMap<LocalDate, DayAggregate>,
  from: LocalDate,
  to: LocalDate,
): HeatmapWeek[];
export interface HeatmapWeek {
  readonly days: readonly HeatmapCell[];
}
export interface HeatmapCell {
  readonly date: LocalDate;
  readonly level: HeatmapLevel;
  readonly aggregate: DayAggregate | null;
  readonly isFuture: boolean;
  readonly isToday: boolean;
}

// core/utils/goal-pace.ts
export type PaceStatus = 'ahead' | 'on-track' | 'behind' | 'complete';
export interface GoalProgress {
  readonly percent: number; // 0-100, clamped
  readonly loggedMinutes: number;
  readonly targetMinutes: number;
  readonly remainingMinutes: number;
  readonly status: PaceStatus;
}
export function calculateGoalProgress(
  goal: Goal,
  sessions: readonly Session[],
  today: LocalDate,
): GoalProgress;

// core/storage/storage-adapter.ts
export interface StorageAdapter {
  read<T>(key: string): T | null;
  write<T>(key: string, value: T): void;
  remove(key: string): void;
  clear(): void;
}
export const STORAGE_ADAPTER: InjectionToken<StorageAdapter>;

// core/services/skills-store.ts
export class SkillsStore {
  readonly skills: Signal<readonly Skill[]>;
  add(input: SkillInput): Skill;
  update(id: string, changes: Partial<SkillInput>): void;
  remove(id: string): void; // cascade-deletes sessions
  byId(id: string): Signal<Skill | undefined>;
}

// core/services/sessions-store.ts
export class SessionsStore {
  readonly sessions: Signal<readonly Session[]>; // reverse-chronological
  add(input: SessionInput): Session;
  update(id: string, changes: Partial<SessionInput>): void;
  remove(id: string): void;
  forSkill(skillId: string): Signal<readonly Session[]>;
}

// core/services/auth.ts
export type AuthMode = 'anonymous' | 'guest' | 'account';
export interface Account {
  readonly id: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly salt: string;
  readonly createdAt: string;
}
export class Auth {
  readonly mode: Signal<AuthMode>;
  readonly currentAccount: Signal<Account | null>;
  signUp(email: string, password: string): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): void;
  enterGuestMode(): void;
  resetPassword(email: string, newPassword: string): Promise<void>;
}

// core/services/practice-timer.ts
export type TimerState = 'idle' | 'running' | 'paused';
export class PracticeTimer {
  readonly state: Signal<TimerState>;
  readonly elapsedSeconds: Signal<number>;
  readonly skillId: Signal<string | null>;
  start(skillId: string): void;
  pause(): void;
  resume(): void;
  stop(): { skillId: string; durationMinutes: number } | null;
  discard(): void;
}

// core/services/theme.ts
export type ThemePreference = 'system' | 'light' | 'dark';
export class Theme {
  readonly preference: Signal<ThemePreference>;
  readonly resolved: Signal<'light' | 'dark'>;
  setPreference(value: ThemePreference): void;
}
```

---

# Phase 0 — Foundation & Tooling ✅ shipped in `686d369`

**Branch:** `phase/00-foundation` (merged)

**Delivered:** brand tokens → `src/styles/_theme.scss` (with a manual dark-mode toggle, not just
`prefers-color-scheme`); Material M3 bridge pointing `--mat-sys-*` at the brand tokens;
`_mixins.scss` (content-driven breakpoints, `card`, `focus-ring`, `visually-hidden`, `motion-safe`,
`tap-target`) and `_base.scss`; self-hosted Inter + Space Grotesk; zoneless `app.config.ts` with
router view transitions; Playwright config + `e2e/smoke.spec.ts` on desktop and mobile projects;
brand favicon (`.svg` + matching `.ico`); `CLAUDE.md`.

**The repo is now the source of truth for everything in this phase, not this section.**

---

# Phase 1 — Domain Model & Core Logic

**Branch:** `phase/01-domain`
**Goal:** Every hard rule in the spec — flexible duration parsing, timezone-correct streaks, heatmap aggregation, goal pacing — implemented as pure functions with exhaustive tests. No Angular, no DOM, no UI.

This phase is where the spec's real difficulty lives. Getting it right in isolation means every UI phase afterwards is just presentation.

**Files:**

- Create: `src/app/core/models/skill.ts`, `session.ts`, `account.ts`
- **Not created here:** `preferences.ts` — no interface for it exists anywhere in this plan and
  nothing in Phase 1 references it. The first real preference (`ThemePreference`) is defined under
  Phase 10 (Dark Mode) as part of `core/services/theme.ts`; create `preferences.ts` there, when
  there's an actual interface to put in it.
- Create: `src/app/core/utils/local-date.ts` + `local-date.spec.ts`
- Create: `src/app/core/utils/duration.ts` + `duration.spec.ts`
- Create: `src/app/core/utils/streaks.ts` + `streaks.spec.ts`
- Create: `src/app/core/utils/heatmap.ts` + `heatmap.spec.ts`
- Create: `src/app/core/utils/goal-pace.ts` + `goal-pace.spec.ts`

**Interfaces:** exactly as declared in _Core interfaces_ above. Do not deviate from those names or signatures — Phases 2–14 are written against them.

- [ ] **Step 1: Branch**

```bash
git checkout main && git pull && git checkout -b phase/01-domain
```

- [ ] **Step 2: Write the model files**

No tests needed — these are type-only declarations. Create `skill.ts`, `session.ts`, `account.ts`
with exactly the interfaces from _Core interfaces_ — `account.ts` gets the `Account` interface and
`AuthMode` type shown there under `core/services/auth.ts` (data shapes belong in `models/`; Phase 3
imports them from here when it builds the `Auth` service). Skip `preferences.ts` (see note above).
Add to `skill.ts` the curated palette the spec calls for — the six colors already used by the sample
data plus two more for range, each with a name so the picker never relies on color alone:

```ts
export interface SkillColorOption {
  readonly name: string;
  readonly hex: string;
}

export const SKILL_COLORS: readonly SkillColorOption[] = [
  { name: 'Emerald', hex: '#059669' }, // Spanish, in the sample data
  { name: 'Violet', hex: '#8B5CF6' }, // Guitar
  { name: 'Blue', hex: '#3178C6' }, // TypeScript
  { name: 'Red', hex: '#EF4444' }, // Cooking
  { name: 'Orange', hex: '#F97316' }, // AI Engineering
  { name: 'Pink', hex: '#EC4899' }, // UI Design
  { name: 'Teal', hex: '#0D9488' },
  { name: 'Amber', hex: '#D97706' },
];
```

These are used as accents (dots, ring strokes, left borders), never as text on the page background — so the 3:1 non-text contrast threshold applies rather than 4.5:1. Verify each against both `--color-bg-primary` values before committing; swap any that fail.

- [ ] **Step 3: Write the failing `local-date` tests**

`src/app/core/utils/local-date.spec.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { addDays, diffInDays, eachDay, startOfWeek, toLocalDate, todayLocal } from './local-date';

describe('toLocalDate', () => {
  it('uses local calendar day, not UTC', () => {
    // 11:55 PM local on 2026-03-15 — UTC would roll this to the 16th in +HH zones
    expect(toLocalDate(new Date(2026, 2, 15, 23, 55))).toBe('2026-03-15');
  });

  it('pads single-digit months and days', () => {
    expect(toLocalDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('addDays / diffInDays', () => {
  it('crosses a month boundary', () => {
    expect(addDays(toLocalDate(new Date(2026, 0, 31)), 1)).toBe('2026-02-01');
  });

  it('crosses a DST boundary without drifting', () => {
    // US DST starts 2026-03-08; naive ms arithmetic loses an hour here
    expect(addDays(toLocalDate(new Date(2026, 2, 7)), 1)).toBe('2026-03-08');
    expect(addDays(toLocalDate(new Date(2026, 2, 8)), 1)).toBe('2026-03-09');
  });

  it('handles leap years', () => {
    expect(addDays(toLocalDate(new Date(2028, 1, 28)), 1)).toBe('2028-02-29');
  });

  it('returns signed day differences', () => {
    expect(diffInDays(toLocalDate(new Date(2026, 2, 1)), toLocalDate(new Date(2026, 2, 15)))).toBe(
      14,
    );
    expect(diffInDays(toLocalDate(new Date(2026, 2, 15)), toLocalDate(new Date(2026, 2, 1)))).toBe(
      -14,
    );
  });
});

describe('startOfWeek', () => {
  it('returns the Monday of the containing week', () => {
    expect(startOfWeek(toLocalDate(new Date(2026, 2, 15)))).toBe('2026-03-09'); // a Sunday
    expect(startOfWeek(toLocalDate(new Date(2026, 2, 9)))).toBe('2026-03-09'); // already Monday
  });
});

describe('eachDay', () => {
  it('is inclusive on both ends', () => {
    const days = eachDay(toLocalDate(new Date(2026, 2, 1)), toLocalDate(new Date(2026, 2, 3)));
    expect(days).toEqual(['2026-03-01', '2026-03-02', '2026-03-03']);
  });
});

describe('todayLocal', () => {
  it('accepts an injected clock for deterministic tests', () => {
    expect(todayLocal(new Date(2026, 6, 4, 0, 1))).toBe('2026-07-04');
  });
});
```

- [ ] **Step 4: Run the tests to verify they fail**

```bash
npm test -- --include src/app/core/utils/local-date.spec.ts
```

Expected: FAIL — `Cannot find module './local-date'`.

- [ ] **Step 5: Implement `local-date.ts`**

Two implementation rules carry the difficulty here:

1. Do all date arithmetic through `new Date(year, monthIndex, day)` constructors, never by adding
   milliseconds — millisecond math breaks across DST transitions, which is exactly what the Step 3
   test checks.
2. `diffInDays` is the exception: compare both dates at **UTC midnight** (`Date.UTC(...)`) so the
   subtraction cannot be skewed by a DST shift landing between them.

- [ ] **Step 6: Run the tests to verify they pass, then commit**

```bash
npm test -- --include src/app/core/utils/local-date.spec.ts
git add src/app/core/utils/local-date.ts src/app/core/utils/local-date.spec.ts src/app/core/models
git commit -m "feat(core): timezone-safe local date utilities"
```

- [ ] **Step 7: Write the failing `duration` tests**

The spec requires "45", "1h 30m", and "1.5" to all be interpreted correctly — bare numbers are minutes, decimals are hours.

```ts
import { describe, expect, it } from 'vitest';
import { formatDuration, formatHours, parseDuration } from './duration';

describe('parseDuration', () => {
  it.each([
    ['45', 45],
    ['45m', 45],
    ['45 min', 45],
    ['  90  ', 90],
    ['1h 30m', 90],
    ['1h30m', 90],
    ['1h', 60],
    ['2 h 5 m', 125],
    ['1.5', 90],
    ['0.5', 30],
    ['2.25', 135],
    ['1:30', 90],
    ['0:45', 45],
  ])('parses %s as %i minutes', (input, expected) => {
    expect(parseDuration(input)).toBe(expected);
  });

  it.each(['', '   ', 'abc', '-30', '0', '1h -30m', '1..5'])('rejects %s', (input) => {
    expect(parseDuration(input)).toBeNull();
  });

  it('rounds fractional minutes to the nearest whole minute', () => {
    expect(parseDuration('1.51')).toBe(91);
  });
});

describe('formatDuration', () => {
  it.each([
    [45, '45m'],
    [60, '1h'],
    [90, '1h 30m'],
    [125, '2h 5m'],
  ])('formats %i as %s', (minutes, expected) => expect(formatDuration(minutes)).toBe(expected));
});

describe('formatHours', () => {
  it('renders one decimal place, trimming a trailing .0', () => {
    expect(formatHours(2850)).toBe('47.5h');
    expect(formatHours(120)).toBe('2h');
  });
});
```

- [ ] **Step 8: Run to verify failure, implement `duration.ts`, run to verify pass, commit**

Parsing order matters: try `H:MM` first, then the `h`/`m` unit form, then a bare decimal (hours if it contains `.`, minutes otherwise). Reject anything ≤ 0 or non-finite.

```bash
npm test -- --include src/app/core/utils/duration.spec.ts
git commit -am "feat(core): flexible duration parsing and formatting"
```

- [ ] **Step 9: Write the failing `streaks` tests**

The subtle requirement: not practicing _today_ is `at-risk`, not `broken` — the day has not ended yet. It is only `broken` once a full day has passed with no session.

```ts
import { describe, expect, it } from 'vitest';
import { calculateStreak } from './streaks';
import type { LocalDate } from './local-date';

const d = (value: string) => value as LocalDate;
const TODAY = d('2026-03-15');

describe('calculateStreak', () => {
  it('returns zeros for no sessions', () => {
    expect(calculateStreak([], TODAY)).toEqual({
      current: 0,
      longest: 0,
      status: 'broken',
      lastPracticedOn: null,
    });
  });

  it('counts consecutive days ending today as active', () => {
    const result = calculateStreak([d('2026-03-13'), d('2026-03-14'), d('2026-03-15')], TODAY);
    expect(result.current).toBe(3);
    expect(result.status).toBe('active');
  });

  it('treats a streak ending yesterday as at risk, not broken', () => {
    const result = calculateStreak([d('2026-03-13'), d('2026-03-14')], TODAY);
    expect(result.current).toBe(2);
    expect(result.status).toBe('at-risk');
  });

  it('breaks a streak that ended two or more days ago', () => {
    const result = calculateStreak([d('2026-03-10'), d('2026-03-11')], TODAY);
    expect(result.current).toBe(0);
    expect(result.longest).toBe(2);
    expect(result.status).toBe('broken');
  });

  it('deduplicates multiple sessions on the same day', () => {
    const result = calculateStreak([d('2026-03-15'), d('2026-03-15'), d('2026-03-14')], TODAY);
    expect(result.current).toBe(2);
  });

  it('reports the longest historical streak alongside a shorter current one', () => {
    const dates = [
      d('2026-01-01'),
      d('2026-01-02'),
      d('2026-01-03'),
      d('2026-01-04'),
      d('2026-01-05'),
      d('2026-03-14'),
      d('2026-03-15'),
    ];
    const result = calculateStreak(dates, TODAY);
    expect(result.current).toBe(2);
    expect(result.longest).toBe(5);
  });

  it('handles unsorted input', () => {
    expect(
      calculateStreak([d('2026-03-15'), d('2026-03-13'), d('2026-03-14')], TODAY).current,
    ).toBe(3);
  });

  it('ignores future-dated sessions when computing the current streak', () => {
    expect(calculateStreak([d('2026-03-16'), d('2026-03-15')], TODAY).current).toBe(1);
  });
});
```

- [ ] **Step 10: Run to verify failure, implement `streaks.ts`, run to verify pass, commit**

Algorithm: dedupe into a `Set`, sort ascending, walk once computing run lengths for `longest`; for `current`, start from `today` and walk backwards while the set contains the cursor — if today is absent, retry from yesterday and mark `at-risk`; if yesterday is also absent, `current` is 0 and status is `broken`.

- [ ] **Step 11: Write the failing `heatmap` tests**

Cover: aggregation sums minutes per day across skills; `skillId` filter narrows correctly; `levelFor` thresholds at the 0/30/60/120 boundaries (test 29/30/59/60/119/120); `buildHeatmapGrid` produces Monday-aligned weeks, pads the leading and trailing partial weeks, flags `isToday` on exactly one cell, and flags `isFuture` for every date after today.

- [ ] **Step 12: Run to verify failure, implement `heatmap.ts`, run to verify pass, commit**

- [ ] **Step 13: Write the failing `goal-pace` tests**

Two goal types with different pacing semantics:

- `total`: `percent` = logged ÷ target; `status` is `complete` at ≥100%, otherwise `on-track` (no deadline exists, so it can never be `behind`).
- `weekly`: only sessions from the current week (Monday-start) count; expected pace is `target × (days elapsed this week ÷ 7)`; `ahead` if logged exceeds expected by >10%, `behind` if under by >10%, else `on-track`, `complete` at ≥100% of the weekly target.

Include a boundary test: on Monday with zero minutes logged, status is `on-track`, not `behind` — the week has barely started and the app must never shame the user.

- [ ] **Step 14: Run to verify failure, implement `goal-pace.ts`, run to verify pass, commit**

- [ ] **Step 15: Full verification and PR**

```bash
npm test                   # every domain spec green
npm run build              # no type errors
git push -u origin phase/01-domain
gh pr create --base main --title "Phase 1 — Domain model & core logic" --fill
```

Then `/code-review`, address feedback, merge.

---

# Phases 2–14 — Specifications

> Expand each to step level at the start of its phase.

## Phase 2 — Storage Layer & Seed Data

**Branch:** `phase/02-storage`

**Files:** `core/storage/storage-adapter.ts`, `local-storage-adapter.ts`, `memory-adapter.ts`; `core/services/skills-store.ts`, `sessions-store.ts`; `core/seed/seed-data.ts`; specs for each.

**Consumes:** all Phase 1 models and utils. **Produces:** `STORAGE_ADAPTER`, `SkillsStore`, `SessionsStore`, `generateSeedData()`.

**Requirements:**

- `LocalStorageAdapter` namespaces keys as `slt:<accountId>:<collection>`; guest mode uses `MemoryAdapter` so data vanishes on reload (core req #8: "guest data is session-based").
- Both stores expose `readonly` signals and persist on every mutation via an `effect()`.
- `SkillsStore.remove()` cascade-deletes that skill's sessions — the spec's chosen resolution, and the confirmation dialog must say so.
- Corrupt or unparseable localStorage must not crash the app: catch, log once, fall back to empty state.
- **Multi-tab sync:** listen to `window.storage` events and reconcile — core req #9 asks for graceful concurrent updates.
  **Seed data — use the real file, do not generate one.** Copy `requirements/data/sample-skills.json` to `src/app/core/seed/sample-skills.json` (`requirements/` is gitignored) and import it directly. Its shape already matches our models, so no mapping code is needed.

- `loadSeedData(today: LocalDate): { skills: Skill[]; sessions: Session[] }` shifts every session date and `createdAt` forward by a fixed offset so the demo streaks are live relative to _today_. The dataset's newest session is `2026-03-19`; the offset is `diffInDays('2026-03-19', today)`, applied uniformly via `addDays` so every gap, cluster, and streak is preserved exactly. Sessions get `updatedAt = createdAt`.
- **Heads-up on a discrepancy:** the data README claims coverage from November 2025, but the actual session dates span only `2026-02-20` → `2026-03-19` — about 4 weeks, not 4 months. A 12-month heatmap will therefore be mostly empty for guests. Do not fabricate extra sessions; instead have the heatmap default its visible range to the last ~18 weeks (which is what `preview.jpg` shows) so the guest dashboard reads as dense. Note this in the README.
- The dataset's built-in variety already covers core req #8 and gives Phase 6/7 their edge cases: 11 sessions with `null` notes, TypeScript with a `null` goal, both goal types, 90-minute and 20-minute sessions, four sessions on a single day, multi-day gaps, and streaks ranging from 0 (Cooking, broken) to 8 (Spanish and Guitar, active). Spanish has the most hours and is the featured skill, matching `preview.jpg`.

**Tests:** adapter round-trips and corruption recovery; store mutation, persistence, and cascade delete; seed loading asserts exactly 6 skills and 47 sessions, that every `skillId` resolves, that no shifted date lands in the future, and that after shifting, `calculateStreak` reports the streaks the data README documents (Spanish 8 active, Cooking 0 broken, UI Design 2, AI Engineering 1).

## Phase 3 — Simulated Auth, Routing & App Shell

**Branch:** `phase/03-auth-shell`

**Files:** `core/services/auth.ts`, `core/guards/auth-guard.ts`, `features/auth/{sign-in,sign-up,reset-password}/`, `features/landing/landing.ts`, `features/shell/{shell.ts,topbar/}`, `app.routes.ts`.

**Requirements:**

- Passwords hashed with `crypto.subtle.digest('SHA-256', salt + password)`; never store plaintext. Add a code comment and a README note stating this is a client-side simulation, not a security boundary.
- Routes, all feature routes lazy via `loadComponent`:
  `/` landing · `/sign-in` · `/sign-up` · `/reset-password` · `/app` (guarded shell) → `/app/dashboard`, `/app/skills/:id`, `/app/sessions`.
- `authGuard` allows `mode() === 'account' || 'guest'`, otherwise redirects to `/sign-in` with a `returnUrl`.
- **Minimal landing** — brand mark, one-line value proposition, dual CTAs "Sign up free" and "Try as guest". "Try as guest" is one click: `enterGuestMode()` seeds the `MemoryAdapter` and navigates to `/app/dashboard`. Full marketing page is Phase 12.
- Top bar: brand left, avatar/menu right, `--topbar-height`, `<nav>` landmark, responsive. No sidebar (patterns.md explicitly warns against one).
- Per-route page titles via `title` on each route (`"Dashboard — SkillTrack"`).
- Material components: `mat-form-field`, `mat-input`, `mat-button`, `mat-menu`, `mat-toolbar`. Reactive forms with visible labels and `aria-describedby` error wiring.
- Gentle guest banner: dismissible, inline, never covering practice data (patterns.md anti-pattern).

**Tests:** unit — hashing round-trip, duplicate-email rejection, wrong-password rejection, guard redirect behavior. E2E — `landing → try as guest → dashboard shows seeded data`; `sign up → sign out → sign in → data persists`.

## Phase 4 — Skill Management

**Branch:** `phase/04-skills`

**Files:** `features/skills/skill-form-dialog/`, `shared/ui/confirm-dialog/`, `shared/ui/empty-state/`.

**Requirements:** create/edit via `MatDialog`; name required (1–50 chars, trimmed, duplicate names rejected case-insensitively); color picker over `SKILL_COLORS` as a radio group with names, not swatches alone (accessibility: never color-only); optional goal — type toggle + hours; delete via confirm dialog naming the session count that will be removed; empty state "Add your first skill to start tracking your practice"; verify layout and performance hold at 10+ skills.

**Tests:** unit — validation rules, dialog result shapes. E2E — create, edit, delete-with-cascade round trip.

## Phase 5 — Session Logging

**Branch:** `phase/05-sessions`

**Files:** `features/sessions/session-log-panel/`, `duration-field/`, `session-list/`.

**Requirements:**

- Entry point: prominent "Log Session" button in the top bar (as in `preview.jpg`); a slide-in `MatSidenav`/bottom sheet on mobile — **not** a full-screen modal (patterns.md anti-pattern).
- Defaults: today's date, most recently practiced skill. Duration field accepts free text via `parseDuration` plus quick-preset chips (15m / 30m / 45m / 1h), with format hint "e.g. 45, 1h 30m, or 1.5".
- Warn but allow above 8 hours; block future dates; block < 1 minute.
- Notes: collapsible `mat-form-field` textarea behind an "Add notes" toggle.
- Double-log guard: if an identical skill+duration+date was saved in the last 10 seconds, ask for confirmation.
- Optimistic add with a `MatSnackBar` "Session saved · Undo".
- `aria-live="polite"` announcement: "Session saved: 45 minutes of Guitar".
- Session list: reverse-chronological `<ul>`, edit/delete per row, virtualized (`cdk-virtual-scroll`) so 100+ entries stay at 60fps.
- Whole flow completable in under 30 seconds — verify by timing the E2E run.

**Tests:** unit — validation and default-selection logic. E2E — log a session and assert the dashboard's hours, streak, and heatmap update without reload; undo restores prior state.

## Phase 6 — Dashboard & Progress Visualization

**Branch:** `phase/06-dashboard`

**Files:** `features/dashboard/dashboard.ts`, `featured-skill-card/`, `skill-card/`, `next-up-nudge/`, `shared/ui/progress-ring/`, `streak-badge/`, `stat-tile/`, `skeleton/`.

This is design challenge #1 — decisions must be documented in the README.

**Requirements:**

- Bento grid matching `preview.jpg`'s logic: greeting + one-line summary; a tall featured card (auto-selected = most hours logged, with the reasoning documented); a row of compact skill cards showing color dot, name, hours, streak; a wide "Practice Activity" heatmap card (Phase 7 slots in here); a "Recent Sessions" card capped at 5 with "View all".
- `ProgressRing`: hand-built SVG, `input()` for `percent`/`color`/`size`, percentage rendered as text inside the ring (never color-only), `role="img"` with `aria-valuenow`/`aria-valuemin`/`aria-valuemax` and a descriptive `aria-label`. Skills without a goal show total hours instead of a ring.
- `StreakBadge`: flame icon + number + status word — `active` / `at risk` / `broken` conveyed by icon and text, not just color. Never shame a broken streak.
- "Next up" nudge: surfaces the most urgent of — streak at risk today, goal behind pace, skill untouched for 7+ days. Encouraging tone.
- Grid: 1 column → 2 → 3 → bento, driven by the `_mixins.scss` breakpoints. Constrained to `--content-max-width`.
- New user (1 skill, 2 sessions) and power user (8 skills, 200 sessions) must both look complete — build both fixtures and screenshot them.
- Skeleton cards matching real card shapes; no layout shift.

**Tests:** unit — featured-skill selection, nudge priority ordering, ring geometry math. E2E — dashboard renders seeded guest data; Playwright screenshots at 375 / 768 / 1440 px, both empty and power-user states.

## Phase 7 — Heatmap Calendar

**Branch:** `phase/07-heatmap`

**Files:** `features/heatmap/heatmap.ts`, `heatmap-tooltip/`, `heatmap-table-view/`.

**Requirements:** GitHub-style grid built from `buildHeatmapGrid`; 12 months desktop / recent 3–4 months mobile with horizontal scroll and snap points; 5 levels with a "Less → More" legend; tooltip on hover and tap showing date, total time, session count, and contributing skills; skill filter (`mat-select`, all-combined by default); future days dimmed, today outlined; **keyboard navigable** — roving tabindex, arrow keys move by day/week, Enter/Space opens the tooltip; screen-reader summary paragraph ("Practice heatmap: 45 active days of 90…"); a toggleable `<table>` alternative view; each cell ≥44px on touch or an equivalent enlarged hit area; renders 12 months in under 500ms and updates only the affected cell after a log.

**Tests:** unit — grid construction, level thresholds, filter behavior. E2E — keyboard traversal, tooltip content, mobile scroll, render-time assertion.

## Phase 8 — Skill Detail View

**Branch:** `phase/08-skill-detail`

**Files:** `features/skills/skill-detail/`, plus a `weekly-trend/` chart.

**Requirements:** route `/app/skills/:id` with `withComponentInputBinding`; header with name, color, and edit action; stats — total hours, current streak, longest streak, session count, average duration; goal progress with pace indicator when a goal exists; skill-filtered heatmap reusing Phase 7; weekly-hours trend as a simple hand-built SVG bar chart (no charting dependency); full session history, reverse-chronological, virtualized; empty state for a skill with no sessions; constrained to `--detail-max-width`; breadcrumb back to the dashboard; reachable from a dashboard card, a session-list link, and by direct URL.

## Phase 9 — Session Timer

**Branch:** `phase/09-timer`

**Files:** `core/services/practice-timer.ts`, `features/shell/topbar/timer-indicator/`.

**Requirements:** root-provided service so state survives navigation; start from the dashboard or a skill detail view; elapsed time from a persisted `startedAt` timestamp plus accumulated paused duration — never from an incrementing counter, which drifts and breaks when the tab is backgrounded; pause/resume as a toggle button announcing its pressed state; persistent top-bar indicator while running; state mirrored to localStorage every tick so a closed browser can offer recovery on return ("You had a Guitar session running — 23 minutes. Resume, save, or discard?"); `beforeunload` warning while running; stop pre-fills the log panel's duration, which the user can still edit before saving — never auto-submit (accessibility requirement).

**Tests:** unit — elapsed calculation with faked timers across pause/resume, recovery reconstruction. E2E — start, navigate away, return, confirm still running, stop and confirm the log form is pre-filled.

## Phase 10 — Dark Mode

**Branch:** `phase/10-dark-mode`

**Files:** `core/models/preferences.ts` (holds `ThemePreference`; deferred here from Phase 1 —
nothing in Phase 1 used it), `core/services/theme.ts`, top-bar theme toggle, `index.html` inline
script.

**Requirements:** `system` / `light` / `dark`, persisted; `Theme` sets `data-theme` on `<html>`, which drives both the brand tokens and `color-scheme` (and therefore Material's `light-dark()`); a **tiny inline script in `index.html`'s `<head>`** applies the stored preference before first paint — this is the only way to avoid a flash of the wrong theme; toggle announces its state; audit every component in both modes, especially heatmap levels, progress rings, streak amber, and shadow opacities.

**Tests:** unit — resolution logic against a mocked `matchMedia`. E2E — toggle persists across reload; Playwright screenshots of every route in both modes; assert no FOUC by screenshotting immediately after `domcontentloaded`.

## Phase 11 — Animations & Micro-Interactions

**Branch:** `phase/11-motion`

**Approach — deliberately simple.** No animation library and no `@angular/animations` DSL (deprecated since 20.2). Only three techniques, in order of preference:

1. **CSS transitions** — for anything that changes between two states (hover lift, ring fill, color shift). Set a `transition` on the property and change the value; the browser does the rest.
2. **CSS `@keyframes`** — for one-shot effects that are not a simple A→B (the confirmation checkmark, the flame pulse).
3. **`animate.enter` / `animate.leave`** — Angular directives that attach a CSS class while an element is entering or leaving the DOM, which is the one thing CSS alone cannot do (an element being removed is gone before it can animate out). Usage is just `<div animate.enter="fade-in">` where `fade-in` is an ordinary CSS class.

That's the whole toolkit. Each will be explained in chat as it's introduced, and any written explanation goes in gitignored `notes/`, never in the repo.

**Requirements:**

- Progress ring fills by transitioning `stroke-dashoffset` — one CSS property, no JS animation loop. Animates on data change only, never on scroll into view (patterns.md anti-pattern).
- Streak and hour counters count up via a small shared `countUp()` helper built on `requestAnimationFrame` — written once in `shared/ui/`, reused by every number on the dashboard.
- Heatmap cells fade in with a staggered wave: one `@keyframes`, with per-cell `animation-delay` set from the cell index via a CSS custom property. First load only.
- Session-save confirmation: a checkmark `@keyframes` on the snackbar plus a brief flame pulse on the streak badge.
- Skill cards lift on hover/focus — `transform: translateY(-2px)` and a shadow step, via transition.
- **Only animate `transform` and `opacity`** (plus `stroke-dashoffset`, which is cheap). Never animate `width`, `height`, `top`, or `margin` — those trigger layout and drop below 60fps.
- Everything sits inside the `motion-safe` mixin from `_mixins.scss`, so `prefers-reduced-motion: reduce` yields instant state changes rather than broken UI.

**Tests:** unit — the `countUp()` helper with faked timers. E2E — run the full suite a second time with Playwright's `reducedMotion: 'reduce'` context option and assert every flow still completes.

## Phase 12 — Full Landing Page

**Branch:** `phase/12-landing`

**Requirements:** replace the Phase 3 stub — hero with the "See every hour you've invested in becoming better" value proposition at `--text-3xl`; dual prominent CTAs; 3–4 feature highlights (streaks, heatmap, multi-skill, fast logging); a visual showcase reusing the **real** `ProgressRing` and `Heatmap` components fed by static demo data, so the product is visible above the fold; fully responsive; no render-blocking assets; time to interactive under 2 seconds.

**Tests:** E2E screenshots at three widths in both themes; a Lighthouse run asserting performance > 85.

## Phase 13 — Accessibility, Error Handling & Performance Hardening

**Branch:** `phase/13-hardening`

**Requirements:** work through `requirements/guidance/accessibility.md` as a literal checklist; run axe (`@axe-core/playwright`) on every route with zero violations; full keyboard pass of the core workflow; contrast-check the emerald palette in both themes; verify 200% browser zoom reflows without overflow; loading skeletons and specific empty states everywhere; plain-language error messages with retry that never discards form input; a per-skill error boundary so one corrupt skill cannot blank the dashboard; confirm lazy route chunks, tighten `angular.json` budgets, and hit every performance target in `technical-requirements.md`.

## Phase 14 — E2E Suite, Deployment & README

**Branch:** `phase/14-release`

**Requirements:** consolidate the E2E suite into full user journeys (guest exploration; sign-up → add skill → log session → streak grows; timer flow; theme switching) run against desktop and mobile projects; deploy to Netlify or Vercel with an SPA fallback rewrite (`/* → /index.html 200`) — the app is a static SPA with no SSR; README documenting the product, live URL, screenshots, the two design-challenge decisions with reasoning, the differentiator chosen, Lighthouse scores from the deployed site, local setup, and an explicit statement that authentication is simulated client-side and data lives in localStorage.

---

## Verification

**Per phase, before opening the PR:**

```bash
npm test                   # Vitest unit suite
npm run build              # production build, no type errors, within budgets
npm run e2e                # Playwright, desktop + mobile
npm run format:check       # Prettier
```

**Per phase, after opening the PR:** run `/code-review` against it, handle feedback via `superpowers:receiving-code-review`, then merge and delete the branch.

**Manual checks that automation will not catch** — do these on the phases that touch UI:

- Serve with `npm start` and compare the dashboard against `requirements/preview.jpg` (concept reference, not a pixel spec).
- Tab through the whole app without a mouse; confirm focus is always visible and never trapped.
- Toggle OS dark mode and the in-app toggle; confirm no flash and no unreadable text.
- Enable "Reduce motion" at the OS level and confirm the UI still works.
- Resize from 320px to 2560px; confirm no horizontal scrolling at any width.

**At release (Phase 14):** run Lighthouse against the deployed URL and confirm Performance > 85, Accessibility > 90, Best Practices > 90; record the scores in the README.
