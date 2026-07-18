---
name: writing-plans
description: Use when a request involves multiple steps or files, or when an approved design must be turned into a detailed implementation plan - 编写计划：将设计方案拆解为可执行的任务清单
---

# Writing Plans

Write implementation plans that let isolated implementers make correct edits without making product or architecture decisions. Announce: "I'm using the writing-plans skill to create the implementation plan."

## Entry and Scope

The user-approved design is the hard gate: use either an approved spec file or an approved chat design summary. Without one, stop and return to `brainstorming` before branch setup or plan creation. Plan artifacts begin only on the user-approved feature branch with the clean baseline established by `using-git-branches`; otherwise stop and invoke that skill.

Save plans to `.superpawers/plans/YYYY-MM-DD-<feature-name>.md` unless the user specifies another location.

For a spec, inspect `## Implementation Chunks` before planning. Retain its `parent_spec` and declare `covers_chunks`; if chunks are absent or unclear, return to brainstorming/spec revision rather than inventing decomposition. A plan may cover related chunks or a named part of a large chunk, but must declare that scope and independently produce working, testable software. A chat-summary plan omits both fields.

## Plan Process

1. Research the codebase with `superpawers-researcher` subagents as needed. Dispatch independent questions in parallel; wait for all results before synthesizing. Resume a researcher for clarification or follow-up; if claims appear hallucinated or unsupported, use a fresh independent researcher to confirm or refute them and adjudicate the cited evidence. Locate relevant files, data flow, semantic anchors, test patterns, and validation evidence.
2. Write the plan using the required header and task schema below. Use exact paths, concrete semantic anchors, coherent outcomes, dependency ordering, and proof that establishes each outcome.
3. Select independent plan review only when risk, ambiguity, or an explicit request has meaningful expected value. It is not automatic. Dispatch the configured `superpawers-reviewer` with `plan-document-reviewer-prompt.md`; it checks plan coverage against the approved design but does not re-review the approved spec.
4. Adjudicate selected findings. Ordinary local specificity or typo fixes need no design reapproval. Any selected-review finding or later user change affecting intent, architecture, public behavior/API, requirements, or scope needs explicit user approval before closure; then resume the **same reviewer `task_id`** with accepted findings, approval, fix summary, and a narrow changed diff until it closes them. Unselected review is not a pending gate. Do not add an automatic user-approval gate for an ordinary plan. If planning alone was requested, present its path, goal, task count, and key decisions. If implementation was requested, proceed to `subagent-driven-development` after selected review resolves—do not add a second approval pause.

## Plan Document Header

Every plan starts with this header:

```markdown
---
kind: plan
status: active
base_branch: master
parent_spec: .superpawers/specs/YYYY-MM-DD-feature-design.md
covers_chunks:
  - stable-chunk-id
created: YYYY-MM-DD
updated: YYYY-MM-DD
next_action: "Execute Task 1"
---

# [Feature Name] Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpawers:subagent-driven-development to implement this plan task-by-task.

**Goal:** [One sentence describing what this builds]

**Design Reference:** [User-approved spec path OR approved chat design summary]

---
```

`base_branch` is required for every formal plan and records the selected base
branch from `using-git-branches` (for example, `master`), never the newly
created feature branch or current checkout; it is authoritative, never inferred.
Canonical frontmatter values contain no inline explanatory comments because the
plan parser treats those comments as data. For chat-approved summaries, omit
`parent_spec` and `covers_chunks`; set `Design Reference` to `Approved chat design summary` when
useful. Include an `## Approved Design Summary` only when it removes material
ambiguity. When covering part of a large spec chunk, add `## Chunk Coverage`
naming the covered subset and later work.

## Task Contract

Each task is one meaningful, independently working and testable outcome. It may include the smallest complete set of local actions, but must not hide distinct outcomes or unresolved design decisions. Keep dependencies in execution order.

````markdown
### Task N: [Component Name]

- [ ] **Outcome:** [Observable behavior or artifact this task must produce]

**Files and anchors:**
- Modify: `exact/path/to/existing.py` — update [function/class/call site] using anchors `[anchor names/literals]`
- Create: `exact/path/to/new_file.py` — [responsibility and behavioral expectations]
- Test: `tests/exact/path/to/test.py` — [behavioral proof location or existing test anchor]

**Constraints:**
- [Scope, compatibility, design, or non-goals that bound this task]

**Dependencies:**
- [Earlier task, approved design chunk, or prerequisite; write "None" when there is no dependency]

**Proof:**
- [Validation evidence that demonstrates the outcome; name relevant tests or checks without requiring an exact command]
````

Use semantic anchors—function/class names, call sites, nearby literals, or test names—not fragile line ranges. New files always state responsibility and behavioral expectations. Reject `TBD`, `TODO`, “implement later,” “fill in details,” vague behavior such as “add validation,” ambiguous anchors, and notes that require product, architecture, naming, or error-handling decisions.

## Detail and Execution Defaults

Architecture, stack, file maps, approved-design restatements, target-state sketches, exact code/content, and exact commands are optional. Include any only when it changes the result, defines a cross-task contract, or removes material ambiguity. Existing-file sketches, when useful, name the path and semantic anchors, group local edits where practical, mark preserved code with language-appropriate elision, and show behaviorally important logic. Exact content is appropriate only when its shape is required.

State execution defaults once: the orchestrator classifies each task as Quick,
Test-first, or Evidence-led; implementers read target files, resolve anchors,
validate the selected mode's proof, inspect diffs, and follow repository commit
mechanics. Tasks do not repeat local validation or commit rituals.

## Execution Handoff

After selected review issues resolve, a planning-only request stops after presenting the plan path, goal, task count, and key decisions; offer implementation. Only a request that already includes implementation continues to `subagent-driven-development` without a second approval pause; do not bypass its review and verification gates with inline execution.

**For spec-based plans:** report the saved path and covered chunk IDs; for implementation requests, include `Next step: subagent-driven-development`. **For chat-approved-summary plans:** report the saved path without chunk IDs; for implementation requests, include `Next step: subagent-driven-development`.
