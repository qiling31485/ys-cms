---
name: using-git-branches
description: Use when starting feature work that needs git isolation or before writing committed spec, plan, or code artifacts - Git分支：创建特性分支并检查基线
---

# Using Git Branches

## Overview

Create ordinary git branches in the current checkout for isolated feature work.

**Core principle:** Clean baseline + normal branch = trackable, understandable isolation.

**Announce at start:** "I'm using the using-git-branches skill to set up an isolated git branch."

## Branch Setup

### 1. Inspect Current State

```bash
git branch --show-current
git status --short
```

If the working tree is dirty, classify the changes before branching:

| Dirty state | Action |
|-------------|--------|
| User changes related to this feature | Ask whether to carry them onto the new branch |
| Unrelated user changes | Stop and ask how to handle them |
| Generated or dependency noise | Ask before cleaning or committing |
| Clean | Continue |

Never stash, reset, checkout, or delete user changes without explicit approval.

### 2. Choose Base Branch

Prefer an explicit user-stated base branch. Otherwise, if the current branch is
`main` or `master` before feature creation, select that current branch as the
base. Do not infer `main` or `master` merely because a merge-base exists.

If already on the correct feature branch, retain a previously preserved
authoritative base. If none was preserved, Step 2 still applies: use these
rules and ask when they require confirmation; do not treat the feature branch
itself as the selected base.

If the current branch is another branch (or there is no current branch) and no
base has been approved, ask before proceeding:

```

If the feature depends on unmerged work, ask whether that prerequisite branch is
the approved base rather than assuming it.
Which branch should this feature start from?
1. Current branch (<current-branch>)
2. main
3. master
4. Other (specify)
```

### 3. Create Branch

Use a descriptive branch name such as `feature/<name>` or `fix/<name>`:

```bash
git switch -c feature/<name>
```

If already on the correct branch, do not create another one. Report that the branch is already isolated and continue to baseline verification.

### 4. Verify Clean Baseline

Run the project-appropriate baseline command before producing committed artifacts:

```bash
npm test
cargo test
pytest
go test ./...
```

If dependencies are missing, use the project's normal install command only when
repository policy already authorizes it. Otherwise, before an install that uses
the network or may change a lockfile or other tracked dependency state, ask for
explicit user approval. Do not run package installs just because a new branch
was created.

**If tests fail:** Report failures and ask whether to investigate or proceed with a known-bad baseline.

**If tests pass:** Report ready.

### 5. Report Status

```
Branch ready: <branch-name>
BASE_BRANCH: <selected-base>
Working tree: clean
Baseline: <command> passed (<summary>)
Ready to implement <feature-name>
```

Emit `BASE_BRANCH` only after the base selection above is determined. It is the
canonical finishing handoff and records the selected base, not the feature
branch or merely the current checkout; preserve it for planless work through
branch completion. Formal plans record the same selection as `base_branch`.

## Quick Reference

| Situation | Action |
|-----------|--------|
| On main/master and clean | `git switch -c feature/<name>` |
| On a prerequisite branch | Ask whether to branch from current branch |
| Dirty unrelated changes | Stop and ask |
| Already on correct feature branch | Verify baseline, do not create another branch |
| Tests fail during baseline | Report failures and ask |
| Missing dependencies | Ask before a network or tracked-state-changing install unless repo policy authorizes it |

## When NOT To Use

- Already on the user-approved branch for this work: skip branch creation, but
  run Step 2 if no authoritative `BASE_BRANCH` was preserved
- Docs-only or scratch work the user explicitly asked to perform without a branch
- Inside a subagent that inherits the controller's branch context: do not rerun
  controller branch setup; use its preserved base handoff
- When the user has pinned the working branch for the session: skip branch
  creation, but run Step 2 if no authoritative `BASE_BRANCH` was preserved

In those cases, verify the baseline instead of creating a new branch, except
that a missing authoritative base remains a Step 2 decision for the controller.

## Common Mistakes

### Using Anything Other Than Git Branches

- **Problem:** Extra isolation mechanisms hide branch state and conflict with this workflow.
- **Fix:** Use normal git branch commands only.

### Working On Main/Master

- **Problem:** Changes mix with shared branch history.
- **Fix:** Create a feature branch unless the user explicitly approves working on the current branch.

### Ignoring Dirty State

- **Problem:** User changes get mixed into unrelated work or lost.
- **Fix:** Inspect `git status --short` and ask before moving, stashing, deleting, or committing existing changes.

### Skipping Baseline Tests

- **Problem:** New failures cannot be distinguished from pre-existing failures.
- **Fix:** Run a project-appropriate baseline and report failures before proceeding.

## Red Flags

**Never:**
- Use anything other than ordinary git branch commands for this skill
- Start implementation on `main`/`master` without explicit user consent
- Modify, stash, reset, or delete dirty user changes without approval
- Proceed with failing baseline tests without asking
- Install missing dependencies that use the network or may mutate tracked state without approval, unless repository policy authorizes it

**Always:**
- Use ordinary git branch commands
- Verify the selected branch and working tree state
- Report the selected base as `BASE_BRANCH: <selected-base>`
- Run baseline verification before committed artifacts

## Integration

**Use after:**
- **brainstorming** — once the design is approved and you are about to commit the spec or any planning artifact

**Prerequisite for:**
- **writing-plans** — plans must be authored on the feature branch
- **subagent-driven-development** — tasks execute on the feature branch
- Any skill that produces committed artifacts

**Pairs with:**
- **finishing-a-development-branch** — handles the branch once work is complete
