---
description: Run the next phase of the Skills Learning Tracker plan end-to-end (implement, self-review, PR, independent review, fix-loop), stopping before merge for human approval.
argument-hint: Optional phase number/slug (defaults to the next phase not yet collapsed to a summary in the plan doc)
---

# Run Phase

Drive one phase of `docs/plans/2026-08-01-skills-learning-tracker.md` through the full implement → self-review → PR → independent review → fix cycle, then stop for the user to merge manually. Never run `gh pr merge` yourself.

Phase argument: $ARGUMENTS

## Steps

1. **Determine the phase.** If `$ARGUMENTS` names a phase, use it. Otherwise read the plan doc and pick the first phase, in plan order, that has not yet been merged to main. Confirm `main` is up to date (`git checkout main && git pull`) and there is no already-open, unmerged PR for this phase before starting — if there is, stop and tell the user instead of duplicating work.

2. **Implement.** Spawn `phase-implementer` (foreground) with the phase number/slug. Wait for it to finish. If it reports it could not complete the phase, stop and report why.

3. **Self-review and open PR.** Spawn `self-reviewer` (foreground) on the branch `phase-implementer` left behind. Wait for it to finish and confirm a PR was actually opened (`gh pr view --json url` on the branch) before continuing. If no PR exists, stop and report the failure.

4. **Independent review.** Spawn `pr-reviewer` (foreground) against the open PR. Read its findings.
   - If findings are empty: stop here and report `"PR #<N> ready to merge."` with the PR URL.
   - If findings are non-empty: continue to step 5.

5. **Fix loop.** For up to 3 rounds total:
   a. Spawn `issue-fixer` (foreground), passing it the current findings list.
   b. Spawn `pr-reviewer` (foreground) again against the updated PR. If findings are still non-empty and this was not round 3, go back to 5a for another round.
   c. If findings are now empty, stop and report `"PR #<N> ready to merge (after <R> fix round(s))."`
   d. If this was round 3 and findings are still non-empty, stop and report `"PR #<N>: <K> issue(s) remain after 3 fix rounds:"` followed by the findings, and tell the user it needs manual attention.

6. Never merge the PR. That is always a manual step for the user.
