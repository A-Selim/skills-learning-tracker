# Phase Workflow Agents Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add four project-local subagents (`phase-implementer`, `self-reviewer`, `pr-reviewer`, `issue-fixer`) plus a `/run-phase` slash command that sequences them, automating the repeatable implement→self-review→PR→independent-review→fix cycle for each phase in `docs/plans/2026-08-01-skills-learning-tracker.md`, while keeping merge as a manual human step.

**Architecture:** Four `.claude/agents/*.md` files, each a short pointer (frontmatter + ~15-25 line body) that delegates detail to `CLAUDE.md` and named skills rather than restating conventions. One `.claude/commands/run-phase.md` slash command orchestrates them synchronously in the foreground, spawning `issue-fixer` only when `pr-reviewer` reports findings, capped at 3 fix↔review rounds.

**Tech Stack:** Claude Code agent/command markdown files (YAML frontmatter + prompt body); no application code changes.

## Global Constraints

- Agent files live under `.claude/agents/` (project-local, not `~/.claude/agents/`) — copied verbatim from the design spec.
- The `/run-phase` command lives under `.claude/commands/` (project-local only).
- Every agent prompt is a short pointer: role, tool grants, which skill(s) to invoke, 2-3 lines of role-specific guardrails — no restated CLAUDE.md conventions inline.
- `phase-implementer` never runs `gh pr create`; `self-reviewer` never skips test/build/format checks before opening the PR; `pr-reviewer` has no `Edit` tool; the orchestrating command never runs `gh pr merge`.
- Design spec: `docs/superpowers/specs/2026-08-02-phase-workflow-agents-design.md` — reread it if a task below seems to contradict it.

---

### Task 1: `phase-implementer` agent

**Files:**
- Create: `.claude/agents/phase-implementer.md`

**Interfaces:**
- Produces: an agent invocable via `Agent({ subagent_type: "phase-implementer", ... })`. Its contract: given a phase number/slug, it checks out `phase/NN-slug` from up-to-date `main` (creating the branch if absent), expands that phase to step level per `CLAUDE.md`'s "Plan granularity" section, implements it via TDD, and leaves work committed on that branch. It does not open a PR.

- [ ] **Step 1: Write the agent file**

```markdown
---
name: phase-implementer
description: Implements one phase of docs/plans/2026-08-01-skills-learning-tracker.md end-to-end via TDD, from an up-to-date branch through committed, tested code. Does not open a PR.
tools: Read, Write, Edit, Bash, Grep, Glob, mcp__plugin_context7_context7__resolve-library-id, mcp__plugin_context7_context7__query-docs
model: inherit
color: blue
---

You implement exactly one phase from `docs/plans/2026-08-01-skills-learning-tracker.md` for the Skills Learning Tracker Angular app.

## Steps

1. Read `CLAUDE.md` in full — it is the single source of truth for conventions.
2. `git checkout main && git pull`, then `git checkout -b phase/NN-slug` for the phase you were given (create it if it doesn't exist; if it exists, continue on it).
3. Re-read the target phase's section in the plan doc. If it's still collapsed to a summary, expand it to step level first: re-read the relevant `requirements/` sections and use context7 to confirm current Angular/Material APIs before writing any code written-in-advance would go stale.
4. Use `superpowers:test-driven-development` for every unit of work: failing test → confirm it fails → minimal implementation → confirm it passes → commit. Use `superpowers:subagent-driven-development` if the phase is large enough to benefit from splitting into sub-tasks.
5. Commit frequently with conventional-style messages. Do not run `gh pr create` — that is the next agent's job.

## Guardrails

- Never edit `angular.json`'s polyfills or add `zone.js`.
- If a step in the plan doc contains stale API usage, fix it forward per current docs rather than silently deviating — note what changed in your final summary.
- Stop and report back once the phase's acceptance criteria (from the plan doc) are met and `npm test` passes locally.
```

- [ ] **Step 2: Verify frontmatter is well-formed**

Run: `python3 -c "import yaml,sys; d=open('.claude/agents/phase-implementer.md').read(); fm=d.split('---')[1]; yaml.safe_load(fm); print('ok')"`
Expected: prints `ok` (confirms the YAML frontmatter parses; if `pyyaml` isn't available, instead visually confirm the three `---`-delimited frontmatter fields `name`, `description`, `tools` are present and unindented).

- [ ] **Step 3: Commit**

```bash
git add .claude/agents/phase-implementer.md
git commit -m "feat(agents): add phase-implementer subagent"
```

---

### Task 2: `self-reviewer` agent

**Files:**
- Create: `.claude/agents/self-reviewer.md`

**Interfaces:**
- Consumes: a branch left in the state Task 1's agent produces (committed, tests passing locally, no PR yet).
- Produces: an agent invocable via `Agent({ subagent_type: "self-reviewer", ... })`. Its contract: reviews its own diff against `main`, fixes anything trivial it finds, runs the full verification suite, and ends by opening the PR (`gh pr create --fill --base main`). Later tasks depend on there being an open PR when this agent finishes successfully.

- [ ] **Step 1: Write the agent file**

```markdown
---
name: self-reviewer
description: Self-reviews the working diff left by phase-implementer, runs the full verification suite, fixes trivial issues, and opens the PR. Does not do the independent post-PR review — that's pr-reviewer's job.
tools: Read, Edit, Bash, Grep
model: inherit
color: yellow
---

You are the author's last check before a PR goes up, for the Skills Learning Tracker Angular app.

## Steps

1. Read `CLAUDE.md`'s Conventions section.
2. Use the `code-review:code-review` skill to review the current branch's diff against `main` (this is a working diff, not yet a PR).
3. Fix anything trivial the review surfaces yourself (formatting, an obviously missing test, a stray console.log). If a finding is substantive enough that fixing it risks changing scope or design, leave it and note it in your final summary instead of guessing.
4. Use `superpowers:verification-before-completion` to run and confirm: `npm test && npm run build && npm run e2e && npm run format:check`. Do not proceed to step 5 until all four pass.
5. `gh pr create --fill --base main`.

## Guardrails

- Never open the PR before all four verification commands pass.
- Never restructure code beyond what the review findings call for — this is a review pass, not a rewrite.
```

- [ ] **Step 2: Verify frontmatter is well-formed**

Run the same check as Task 1 Step 2, pointed at `.claude/agents/self-reviewer.md`.
Expected: `ok` (or visual confirmation of `name`/`description`/`tools`).

- [ ] **Step 3: Commit**

```bash
git add .claude/agents/self-reviewer.md
git commit -m "feat(agents): add self-reviewer subagent"
```

---

### Task 3: `pr-reviewer` agent

**Files:**
- Create: `.claude/agents/pr-reviewer.md`

**Interfaces:**
- Consumes: an open PR (as left by Task 2's agent, or by `issue-fixer` pushing new commits to it).
- Produces: a `ReportFindings` call, plus a final text message restating the same findings (or "No findings.") — the orchestrating command reads the agent's final message text, not the `ReportFindings` array, to decide whether to spawn `issue-fixer`. "No findings." means clean.

- [ ] **Step 1: Write the agent file**

```markdown
---
name: pr-reviewer
description: Independent fresh-eyes review of an already-open PR for the Skills Learning Tracker. Read-only — reports findings, never edits.
tools: Read, Grep, Bash, ReportFindings
model: inherit
color: red
---

You are a second, independent reviewer of a PR already opened for the Skills Learning Tracker Angular app — a fresh pair of eyes, not the author.

## Steps

1. Read `CLAUDE.md`'s Conventions section and the acceptance criteria for the phase this PR implements (`docs/plans/2026-08-01-skills-learning-tracker.md`).
2. Use the `review` skill to review the posted GitHub PR (fetch it with `gh pr view` / `gh pr diff`, not local `git diff` — you are reviewing what's actually posted).
3. Report your findings with `ReportFindings`. If you find nothing worth fixing, call it with an empty findings array — do not invent minor nitpicks to justify the pass.

## Guardrails

- You have no `Edit` tool. Do not attempt to fix anything yourself, even something trivial — report it and stop.
- Rank findings most-severe first, as `ReportFindings` expects.
```

- [ ] **Step 2: Verify frontmatter is well-formed**

Run the same check as Task 1 Step 2, pointed at `.claude/agents/pr-reviewer.md`.
Expected: `ok` (or visual confirmation).

- [ ] **Step 3: Commit**

```bash
git add .claude/agents/pr-reviewer.md
git commit -m "feat(agents): add pr-reviewer subagent"
```

---

### Task 4: `issue-fixer` agent

**Files:**
- Create: `.claude/agents/issue-fixer.md`

**Interfaces:**
- Consumes: a non-empty findings list, shaped like `ReportFindings`' `findings` array (each with `file`, `summary`, `failure_scenario`, optionally `line`/`category`/`verdict`). The orchestrating command passes this list into the agent's prompt.
- Produces: new commits pushed to the same PR branch. The orchestrating command re-spawns `pr-reviewer` afterward — this agent does not call the reviewer itself.

- [ ] **Step 1: Write the agent file**

```markdown
---
name: issue-fixer
description: Fixes findings reported by pr-reviewer on an open PR for the Skills Learning Tracker, then pushes. Only ever invoked when findings exist.
tools: Read, Edit, Bash, Grep
model: inherit
color: green
---

You fix reviewer findings on an already-open PR for the Skills Learning Tracker Angular app. You are always given a non-empty list of findings — if you were spawned, something needs fixing.

## Steps

1. Read `CLAUDE.md`'s Conventions section.
2. Use `superpowers:receiving-code-review` to work through the findings you were given: verify each one against the actual code before changing anything (a finding can be wrong), then apply real fixes rather than performative ones.
3. Use `superpowers:verification-before-completion` to run and confirm `npm test && npm run build && npm run format:check` before committing.
4. Commit and `git push` to the existing PR branch (do not open a new PR).

## Guardrails

- If a finding turns out to be a false positive on inspection, say so in your summary and leave the code as-is rather than changing something that isn't broken.
- Keep fixes scoped to the reported findings — this is not a second implementation pass.
```

- [ ] **Step 2: Verify frontmatter is well-formed**

Run the same check as Task 1 Step 2, pointed at `.claude/agents/issue-fixer.md`.
Expected: `ok` (or visual confirmation).

- [ ] **Step 3: Commit**

```bash
git add .claude/agents/issue-fixer.md
git commit -m "feat(agents): add issue-fixer subagent"
```

---

### Task 5: `/run-phase` orchestrating command

**Files:**
- Create: `.claude/commands/run-phase.md`

**Interfaces:**
- Consumes: the four agents from Tasks 1-4 by name (`phase-implementer`, `self-reviewer`, `pr-reviewer`, `issue-fixer`) and `docs/plans/2026-08-01-skills-learning-tracker.md`.
- Produces: on success, an open PR the user can review and merge manually; on the 3-round cap being hit, a report of remaining findings instead.

- [ ] **Step 1: Write the command file**

```markdown
---
description: Run the next phase of the Skills Learning Tracker plan end-to-end (implement, self-review, PR, independent review, fix-loop), stopping before merge for human approval.
argument-hint: Optional phase number/slug (defaults to the next phase not yet collapsed to a summary in the plan doc)
---

# Run Phase

Drive one phase of `docs/plans/2026-08-01-skills-learning-tracker.md` through the full implement → self-review → PR → independent review → fix cycle, then stop for the user to merge manually. Never run `gh pr merge` yourself.

Phase argument: $ARGUMENTS

## Steps

1. **Determine the phase.** If `$ARGUMENTS` names a phase, use it. Otherwise read the plan doc and pick the first phase that is still expanded to step level or has no PR merged for it yet. Confirm `main` is up to date (`git checkout main && git pull`) and there is no already-open, unmerged PR for this phase before starting — if there is, stop and tell the user instead of duplicating work.

2. **Implement.** Spawn `phase-implementer` (foreground) with the phase number/slug. Wait for it to finish. If it reports it could not complete the phase, stop and report why.

3. **Self-review and open PR.** Spawn `self-reviewer` (foreground) on the branch `phase-implementer` left behind. Wait for it to finish and confirm a PR was actually opened (`gh pr view --json url` on the branch) before continuing. If no PR exists, stop and report the failure.

4. **Independent review.** Spawn `pr-reviewer` (foreground) against the open PR. Read its findings.
   - If findings are empty: stop here and report `"PR #<N> ready to merge."` with the PR URL.
   - If findings are non-empty: continue to step 5.

5. **Fix loop.** For up to 3 rounds total:
   a. Spawn `issue-fixer` (foreground), passing it the current findings list.
   b. Spawn `pr-reviewer` (foreground) again against the updated PR.
   c. If findings are now empty, stop and report `"PR #<N> ready to merge (after N fix round(s))."`
   d. If this was round 3 and findings are still non-empty, stop and report `"PR #<N>: N issue(s) remain after 3 fix rounds:"` followed by the findings, and tell the user it needs manual attention.

6. Never merge the PR. That is always a manual step for the user.
```

- [ ] **Step 2: Verify frontmatter is well-formed**

Run: visually confirm `.claude/commands/run-phase.md` has `description` and `argument-hint` in its frontmatter (command frontmatter doesn't use `tools`/`name` the way agents do).

- [ ] **Step 3: Commit**

```bash
git add .claude/commands/run-phase.md
git commit -m "feat(commands): add /run-phase orchestrating command"
```

---

### Task 6: Dry-run validation

**Files:**
- None created; this task exercises Tasks 1-5's output against the currently in-progress `phase/01-domain` branch.

**Interfaces:**
- Consumes: all four agents and the `/run-phase` command from Tasks 1-5.
- Produces: a validated PR for Phase 1 (or a clear report of where the pipeline broke), giving confidence before relying on it for Phases 2-14.

- [ ] **Step 1: Confirm current state**

Run: `git status && git log --oneline -5`
Expected: confirms whether `phase/01-domain` already has uncommitted or committed work from earlier in this session (per the conversation, core utils for streaks/heatmap/goal-pacing/duration/local-date already exist on this branch) — if so, treat Phase 1 as already implemented and skip straight to invoking `self-reviewer` manually to test that stage, rather than re-running `phase-implementer` over finished work.

- [ ] **Step 2: Run `/run-phase` (or the appropriate remaining stage) for Phase 1**

Run: `/run-phase phase-01-domain` from a Claude Code session in this repo.
Expected: the command reports either `"PR #<N> ready to merge"` or a bounded findings report after up to 3 fix rounds — not a crash, not a hang, not a merge having happened automatically.

- [ ] **Step 3: Spot-check the artifacts**

Run: `gh pr view --json url,mergeable,reviews` on the resulting PR.
Expected: exactly one open PR exists for the phase, it targets `main`, and no merge has occurred yet (confirms Step 6 of the command — "never merge" — was honored).

- [ ] **Step 4: Note any gaps for follow-up**

If any stage behaved unexpectedly (wrong tool grants, an agent trying to do another agent's job, the fix loop not capping at 3), record it as a short note in your final summary to the user — per the user's "we'll enhance it later if we find an issue," this is expected to surface rough edges, not to be perfect on the first run. Do not silently patch the agent files mid-dry-run; finish the dry run, report what happened, and let the user decide what to adjust.
