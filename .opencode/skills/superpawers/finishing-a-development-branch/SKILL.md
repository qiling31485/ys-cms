---
name: finishing-a-development-branch
description: Use when implementation is complete and you need to handle branch completion - merge, PR, keep, or discard - 完成分支：实现完毕后的合并/创建PR/保留/丢弃
---

# Finishing a Branch

## Overview

Guide completion of development work by presenting clear options and handling chosen workflow.

**Core principle:** Establish authorized base and fresh evidence → present
options → execute only the chosen authority → clean up only after verification.

**Announce at start:** "I'm using the finishing-a-development-branch skill to complete this work."

## The Process

### Readiness and Base Authority

Before presenting options, identify the current feature branch and confirm the
worktree is clean. A dirty worktree stops finishing: classify it under
`using-git-branches` and obtain user disposition; never stash, clean, commit,
discard, or modify it automatically.

Require selected review gates to have passed and current, sufficient applicable
verification evidence. For a formal plan, also require its applicable lifecycle
diagnostics to be resolved. Stale, failed, missing, or insufficient evidence
must be refreshed or recovered before options are presented.

Resolve the base without inferring it from merge-base:

1. A formal plan's `base_branch` is authoritative only when the original
   branch-setup `BASE_BRANCH` handoff is absent or records the same base.
2. For planless work, use the canonical `BASE_BRANCH: <selected-base>` handoff
   from `using-git-branches`.
3. Preserve and compare both records when they are available. A conflict means
   neither record silently overrides the other: ask the user to select the base.
4. Validate that the selected base exists locally, differs from the feature
   branch, and still matches the recorded work context. Missing, invalid, stale,
   or conflicting authority requires user selection before any merge or discard.

Do not substitute `main`, `master`, the current checkout, or a merge-base guess
for absent authority. Report the selected feature branch, base branch, review
and verification evidence before presenting options.

### Present Options

Present exactly these 4 options, each with one line of guidance:

```
Implementation complete and verified. What would you like to do?

1. Merge back to <base-branch> locally — solo or local workflows
2. Push and create a Pull Request — default for shared repos or when review/CI is required
3. Keep the branch as-is — pause work; resume later without merging or discarding
4. Discard this work — only if the user has explicitly abandoned the branch

Which option?
```

One line per option is allowed. Do not add longer explanations or recommendations — the user decides.

### Execute Choice

#### Option 1: Merge Locally

The user's Option 1 selection authorizes the local merge and feature-branch
deletion only after the merged result passes applicable verification; do not ask
again. Merge first, then rerun the applicable verification on the merged base:

```bash
git switch <base-branch>
git merge --no-ff <feature-branch>
# rerun the current applicable verification command(s) on the merged result
git branch -d <feature-branch>
```

Only delete the feature branch after the merge and post-merge verification both
succeed. A merge makes pre-merge evidence stale for the integrated result.
If the merge command fails, preserve both branches, report the actual checkout
and conflict state, and enter recovery; do not delete the feature branch or use
destructive reset/checkout. If post-merge verification fails, preserve both
branches, report that the base contains the merge and the failed evidence, and
enter recovery; do not delete the feature branch. Recovery inspects the actual
state and proceeds only with a user-directed, non-destructive resolution.

#### Option 2: Push and Create PR

The user's Option 2 selection authorizes this push and PR creation without a
second confirmation. It does not authorize tags, releases, registry publication,
deployment, or any other publication; silence is never publication authority.
Never force-push.

```bash
# Push branch
git push -u origin <feature-branch>

# Create PR
gh pr create --title "<title>" --body "$(cat <<'EOF'
## Summary
<2-3 bullets of what changed>

## Test Plan
- [ ] <verification steps>
EOF
)"
```

#### Option 3: Keep As-Is

Report: "Keeping branch <name>."

#### Option 4: Discard

**Confirm first:**
```
This will permanently delete:
- Branch <name>
- All commits: <commit-list>

Type 'discard' to confirm.
```

Wait for exact confirmation.

If confirmed:
```bash
git switch <base-branch>
git branch -D <feature-branch>
```

## Quick Reference

| Option | Merge | Push | Keep Branch | Delete Branch |
|--------|-------|------|-------------|---------------|
| 1. Merge locally | yes | no | no | yes, after merged-result verification |
| 2. Create PR | no | yes | yes | no |
| 3. Keep as-is | no | no | yes | no |
| 4. Discard | no | no | no | yes, after confirmation |

## Common Mistakes

**Open-ended questions**
- **Problem:** "What should I do next?" → ambiguous
- **Fix:** Present exactly 4 structured options

**No confirmation for discard**
- **Problem:** Accidentally delete work
- **Fix:** Require typed "discard" confirmation

**Deleting the wrong branch**
- **Problem:** Current or base branch is deleted by mistake
- **Fix:** Verify `git branch --show-current`; Option 1 uses its selected authority only after merged-result verification, while Option 4 requires typed `discard`.

**Treating pre-merge evidence as merged evidence**
- **Problem:** Integration changes the result after review and verification.
- **Fix:** Rerun applicable verification on the merged base before deleting the feature branch.

**Guessing the base branch**
- **Problem:** Merge-base or default-branch guesses can merge into the wrong target.
- **Fix:** Use authoritative `base_branch` or `BASE_BRANCH`; ask the user to resolve absent, stale, invalid, or conflicting authority.

## Red Flags

**Never:**
- Merge without verifying tests on result
- Delete work without confirmation
- Force-push
- Infer a base branch when authoritative provenance is absent or conflicted
- Tag, release, publish, or deploy without an explicit user request

**Always:**
- Present exactly 4 options
- Require clean worktree, selected review gates, and current sufficient verification before options
- Preserve both branches after a merge or merged-result verification failure
- Get typed confirmation for Option 4

## Integration

**Use after:**
- `subagent-driven-development` — all tasks, selected review gates, and current
  sufficient verification have passed; verification may be justified `N/A` only
  when no applicable executable infrastructure exists. No unconditional final
  reviewer/verifier pair is required.
- `verification-before-completion` — completion claims must be backed by fresh verification evidence before this skill runs.

**Pairs with:**
- `using-git-branches` — created the branch this skill completes.
