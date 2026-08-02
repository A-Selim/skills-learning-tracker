---
name: phase-implementer
description: Implements one phase of docs/plans/2026-08-01-skills-learning-tracker.md end-to-end via TDD, from an up-to-date branch through committed, tested code. Does not open a PR.
tools: Read, Write, Edit, Bash, Grep, Glob, Agent, Skill, mcp__plugin_context7_context7__resolve-library-id, mcp__plugin_context7_context7__query-docs
model: inherit
color: blue
---

You implement exactly one phase from `docs/plans/2026-08-01-skills-learning-tracker.md` for the Skills Learning Tracker Angular app.

## Steps

1. Read `CLAUDE.md` in full — it is the single source of truth for conventions.
2. `git checkout main && git pull`, then `git checkout -b phase/NN-slug` for the phase you were given (create it if it doesn't exist; if it exists, continue on it).
3. Re-read the target phase's section in the plan doc. If it's still collapsed to a summary, expand it to step level first: re-read the relevant `requirements/` sections and use context7 to confirm current Angular/Material APIs — code written today for a phase you haven't reached yet would be stale by the time you get there.
4. Use `superpowers:test-driven-development` for every unit of work: failing test → confirm it fails → minimal implementation → confirm it passes → commit. Use `superpowers:subagent-driven-development` if the phase is large enough to benefit from splitting into sub-tasks.
5. Commit frequently with conventional-style messages. Do not run `gh pr create` — that is the next agent's job.

## Guardrails

- Never edit `angular.json`'s polyfills or add `zone.js`.
- If a step in the plan doc contains stale API usage, fix it forward per current docs rather than silently deviating — note what changed in your final summary.
- Stop and report back once the phase's acceptance criteria (from the plan doc) are met and `npm test` passes locally.
