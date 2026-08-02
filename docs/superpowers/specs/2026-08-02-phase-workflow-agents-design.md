# Phase Workflow Agents — Design

## Problem

Each of the 15 phases in `docs/plans/2026-08-01-skills-learning-tracker.md` follows the same
manual sequence: expand phase → TDD implement → self-check → open PR → review → fix → merge.
Doing this by hand every phase is repetitive. We want to automate the repeatable parts while
keeping a human checkpoint before merge (per `CLAUDE.md`'s "review the PR, then merge").

## Non-goals

- No autonomous background polling or agent-to-agent messaging. Claude Code subagents don't
  support persistent peer communication; the "agents talk to each other" requirement is
  satisfied by a single orchestrating command that sequences them synchronously.
- No auto-merge. The user always merges manually.
- Not a replacement for `CLAUDE.md` or the existing superpowers skills — this wires existing
  skills together, it doesn't duplicate their content.

## Architecture

```
/run-phase (project-local slash command, user-triggered, one call per phase)
   │
   ├─ 1. phase-implementer   expand phase → TDD → commit (no PR)
   ├─ 2. self-reviewer       self-review working diff → test/build/e2e/format:check → gh pr create
   ├─ 3. pr-reviewer         independent review of the posted PR → ReportFindings (findings are
   │                             also restated in the agent's final message text, since that's
   │                             what the orchestrating command actually reads)
   └─ 4. issue-fixer         spawned ONLY if step 3 reported findings → fix → push → back to 3
                                (capped at 3 rounds of 3↔4, then stop regardless of outcome)
   → reports final status to the user: PR ready to merge, or remaining issues after 3 rounds
```

The command determines the next phase by reading the plan doc (first phase not yet collapsed to
a summary) and the current git branch/state. Each agent runs in the foreground since each step
depends on the previous one's output — there is no benefit to backgrounding within a single
`/run-phase` call.

Token-saving measures:
- Step 4 is only spawned when step 3 finds something — no wasted "nothing to do" agent turns.
- Each agent gets minimal tool grants (e.g. `pr-reviewer` has no `Edit` tool).
- Each agent's own file reads/test output/diff stay in its isolated subagent context; only a
  short summary returns to the orchestrating command's context.
- Agent prompt files are short pointers (~15-25 lines each) that delegate detail to `CLAUDE.md`
  and the invoked skills, rather than restating conventions inline.

## Agents (`.claude/agents/*.md`)

| Agent | Tools | Skills/plugins invoked | Produces |
|---|---|---|---|
| `phase-implementer` | Read, Write, Edit, Bash, Grep, Glob, context7 | `superpowers:subagent-driven-development`, `superpowers:test-driven-development` | Commits on `phase/NN-slug` branch |
| `self-reviewer` | Read, Edit, Bash, Grep | `code-review:code-review`, `superpowers:verification-before-completion` | Fixes trivial issues, opens PR (`gh pr create --fill --base main`) |
| `pr-reviewer` | Read, Bash (git/gh read-only), Grep, ReportFindings, Skill | `review` skill | Structured findings list (or empty), via both the `ReportFindings` call and restated in the final message text (the latter is what the orchestrating command reads) |
| `issue-fixer` | Read, Edit, Bash | `superpowers:receiving-code-review`, `superpowers:verification-before-completion` | Commits + pushes fixes to the PR branch |

## Orchestrating command (`.claude/commands/run-phase.md`)

Project-local only (lives under the repo's `.claude/commands/`, not `~/.claude/commands/`).
Responsibilities:
1. Read the plan doc to find the next phase to execute; confirm `main` is up to date and no
   phase branch is currently open with unmerged work.
2. Spawn `phase-implementer` (foreground).
3. Spawn `self-reviewer` (foreground) — ends with an open PR.
4. Spawn `pr-reviewer` (foreground). If findings are empty, stop and report "PR #N ready to
   merge."
5. If findings are non-empty: spawn `issue-fixer`, then re-spawn `pr-reviewer`. Repeat up to 3
   rounds total. Stop after round 3 regardless of outcome and report remaining findings.
6. Never runs `gh pr merge` — that stays a manual step for the user.

## Testing / validation

This is tooling, not application code, so there's no unit test suite for it. Validation is:
run `/run-phase` against the current in-progress Phase 1 branch (`phase/01-domain`) or the next
phase, and confirm each stage produces the expected artifact (commits → PR → review → clean or
fix-loop) before trusting it on later phases unattended-per-checkpoint.
