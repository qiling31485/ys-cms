---
name: plan-management
description: Use when inspecting many SuperPawers specs or plans, especially to find active, stale, ambiguous, uncovered, or completed work - 计划管理：查看/检查所有计划状态
---

# Plan Management

Inspect SuperPawers planning state across `.superpawers/specs` and `.superpawers/plans`.

Core model:

```text
spec -> chunks -> plans -> tasks
```

Specs define durable implementation chunks. Plans claim which chunks they cover and execute those chunks as task lists.
Chunk IDs are stable lowercase slugs (`query-tooling`), not sentence-style headings.

## Lifecycle Contract

- Canonical spec and plan states are `active` and `completed`; chunk states are
  `planned`, `active`, and `completed`. Persist `completed`; legacy `done` is a
  readable terminal alias for specs, chunks, and plans only. Tasks remain
  Markdown checkboxes, never status values.
- An active plan has a `next_action`; a completed plan has current
  `verification` metadata and no `next_action`. Update `updated` whenever its
  lifecycle state changes.
- Specs and plans require `created` and `updated`; chunks require `Status`,
  `Goal`, and an `Acceptance` section; terminal plans require non-empty
  `verification`. These checks establish fields and lifecycle/readiness only,
  not whether natural-language acceptance criteria are met.
- `base_branch` on a formal plan records the selected base branch from
  `using-git-branches` (for example, `master`), never the newly created feature
  branch or current checkout. It is authoritative, not inferred.
- Diagnostics are actionable state evidence. Classify them against the completed
  plan, parent spec, and claimed chunks: relevant errors block lifecycle closure;
  unrelated pre-existing errors and intentional sibling warnings are reported
  without forcing scope expansion. The tool is read-only; the orchestrator makes
  deliberate artifact edits.

## Required Metadata

Specs use frontmatter and an `Implementation Chunks` section:

```markdown
---
kind: spec
status: active
id: feature-name
created: 2026-07-09
updated: 2026-07-09
---

## Implementation Chunks

### Chunk: query-tooling
Status: planned
Goal: Ship read-only planning-state tooling.
Acceptance:
- Agents can list uncovered chunks and active plans.
```

Plans link back to the parent spec and claim chunk coverage:

```markdown
---
kind: plan
status: active
base_branch: master
parent_spec: .superpawers/specs/2026-07-09-feature.md
covers_chunks:
  - query-tooling
created: 2026-07-09
updated: 2026-07-09
next_action: Run the verifier
---
```

`parent_spec` uses the `.superpawers/`-prefixed path where the spec is stored.
`base_branch` records the selected base branch, not the feature branch.

## Tooling

Run the bundled read-only JS tool **from the repository root**:

```bash
node skills/plan-management/scripts/plans.js status .superpawers
node skills/plan-management/scripts/plans.js graph .superpawers
node skills/plan-management/scripts/plans.js check .superpawers
node skills/plan-management/scripts/plans.js spec .superpawers/specs/feature.md
node skills/plan-management/scripts/plans.js plan .superpawers/plans/feature.md
```

Add `--json` for machine-readable output. `status`, `graph`, and `check` emit full workspace state as JSON; `spec` and `plan` emit the requested object.

## Interpretation

- `status` summarizes specs, plans, chunks, and diagnostics.
- `graph` shows each spec with chunks and covering plans.
- `check` reports lifecycle/readiness metadata, broken references, unknown or
  uncovered chunks, missing next actions, and terminal (`completed` or legacy
  `done`) plan invariants. It exits non-zero when error diagnostics are present.
- `spec` focuses one parent spec and its chunk coverage.
- `plan` focuses one plan, its parent spec, chunk coverage, next action, and task counts.

The scripts do not edit files. Use diagnostics to make deliberate plan/spec edits.
