---
name: subagent-driven-development
description: Use when a task list exists or is being created for multi-step implementation work, whether from a formal plan or an ad-hoc breakdown - 子agent开发：自动编排 researcher → implementer → reviewer → verifier
---

# Subagent-Driven Development

Execute a complete task list with fresh configured implementers, proportional
review, explicit recovery, and final evidence. The orchestrator owns context,
sequencing, adjudication, and gates; subagents own bounded execution.

## Entry Protocol

Requests meeting the canonical trivial threshold in
`use-superpawers-subagents` do not enter SDD and may be handled inline with
validation. Once a genuine multi-step task list enters SDD, its execution units
use configured-role dispatch; do not add task-level inline bypasses.

1. Use `superpawers:using-git-branches` first. Work only on the approved feature
   branch and clean baseline it establishes. Keep work on that branch; do not
   create per-task isolation or weaken that skill's branch and confirmation
   rules.
2. For a formal plan, read it once and extract every task with its full text,
    shared context, lifecycle metadata, and covered spec chunks. Preserve this
    plan/chunk context throughout execution; a plan covers only its claimed
    chunks. Before dispatching each formal-plan task, preflight its complete
    canonical task contract from `superpawers:writing-plans`: **Outcome**,
    **Files and anchors**, **Constraints**, **Dependencies**, and **Proof**.
    Treat missing sections, placeholders, non-observable Outcome or Proof, or
    non-concrete Files and anchors as malformed. Judge readiness semantically,
    not by machine-parsing prose; return malformed tasks to planning and never
    invent content. For an ad-hoc or user-provided list, preserve every task and
    its context too.
3. Create a complete `todowrite` before dispatch. Mark a task complete only
   after the review or validation gate selected for that task has passed.

Use an ad-hoc list for a clear multi-step request that does not need a formal
plan. Each task must be a coherent, reviewable outcome with a clear validation
target. If product behavior, public semantics, acceptance criteria, data-model
direction, or broad architecture remains unresolved, return to planning or the
human; do not ask an implementer to discover the decision while editing.

## Role and Dispatch Gate

Use only configured SuperPawers roles. Never dispatch generic `explore` or
`general` agents, and never perform substantial subagent-worthy research,
review, implementation, or verification inline. Follow
`superpawers:use-superpawers-subagents`; agent definitions own model selection,
so do not select or change models at runtime.

Record the returned `task_id` from every subagent dispatch; session lifecycle
and replacement rules remain owned by `use-superpawers-subagents`.

For implementation routing:

- Dispatch a fresh `superpawers-implementer` for each normal planned task.
  Multi-file changes, tests, and bounded refactoring remain normal work.
- Use `superpawers-implementer-heavy` only for intentionally coarse, coherent,
  clear-goal work when at least one applies: the user deliberately
  compresses/skips detailed planning; the plan marks it heavy because splitting
  is artificial; complete acceptance criteria require local decomposition, edit
  sequencing, bounded call-site discovery, or reshaping touched code; or a
  precise target-state sketch would make the orchestrator do most implementation.
  State why heavy is justified before dispatching; otherwise use the default.
- Heavy routing does not resolve missing product, architecture, or acceptance
  decisions; return those decisions to planning or the human.

Sequence tasks that share files, state, APIs, tests, or dependencies: all
implementer/writer dispatches serialize on the shared checkout; only proven
non-mutating read-only tasks may parallelize. Combine tasks only when the
combined work still has one coherent outcome, reviewable diff, and validation
target; otherwise preserve task boundaries even when files overlap. Every task
or coherent combined unit gets a fresh implementer; continuation is not a new
task.

Give each isolated implementer the complete bounded context it needs: full task
text, scene-setting and plan/chunk context, relevant requirements and
assumptions, semantic anchors or target-state sketch, validation target,
repository guidance, and `implementer.template.md`. Never make it reconstruct
the task by reading the plan.

## Validation Classification

Before dispatch, classify each task or coherent unit as **Quick**,
**Test-first**, or **Evidence-led** and include the mode and evidence target in
the handoff. Preserve the selected mode through its validation, review, and
reporting. The implementer may challenge the classification with repository
evidence; the user may require a stricter mode.

- **Quick** applies only when every coupled change is small, well-understood,
  low-risk, and outside the Test-first classes. Its minimum evidence is the
  smallest check exercising the changed result plus diff inspection.
- **Test-first** applies to regressions, substantial behavior changes, public
  contracts, persistent state, security boundaries, concurrency, meaningful
  integration risk, or uncertain coupled behavior. Observe relevant failure
  before implementation, then obtain focused passing evidence.
- **Evidence-led** applies when Test-first risk exists but no useful executable
  test can represent the behavior. State why, use the strongest reproducible
  deterministic evidence, and add semantic review when judgment risk remains;
  never manufacture a test.

Split mixed work when practical; otherwise its strongest coupled mode wins.
Unexpected behavior, uncertainty, or failed/inconclusive Quick evidence exits
Quick and enters systematic debugging or stronger evidence.

## Execution Protocol

For each task or coherent dispatch unit:

1. Dispatch the selected configured implementer and record its returned
   `task_id`.
2. Require it to execute and report the assigned validation mode, including its
   evidence target; Test-first work follows
   `superpawers:test-driven-development` and reports RED before focused GREEN.
    It self-reviews the outcome and diff, and reports files, touched scope, and
   commit/worktree status. It and the orchestrator follow the user and
   repository commit policy rather than committing automatically.
3. Resolve ordinary local questions from the approved task and available
   evidence. For `NEEDS_CONTEXT`, provide the smallest missing fact and resume
   the same session; send product intent, requirements, public API/behavior,
   architecture, or scope decisions to planning or the user rather than guessing.
4. If an implementer is interrupted before its terminal result, inspect partial
   artifacts, worktree, and reported state, then resume its `task_id` when usable;
   replace it only under the canonical bounded replacement conditions. Handle its
   status before review:
   - **DONE:** proceed to the selected gate.
   - **DONE_WITH_CONCERNS:** resolve correctness or scope concerns before the
     gate and carry non-blocking limitations into review context.
   - **NEEDS_CONTEXT:** follow step 3.
   - **BLOCKED:** for missing context, provide the smallest missing fact and
     resume that same `task_id` when usable, unless the user explicitly cancelled
     or redirected it; an oversized task stops for plan/task decomposition; a
     wrong plan or unresolved intent returns to planning or the user.
5. Never retry unchanged. A trivial, well-understood recovery may remain inline;
   explicitly do not substitute substantial implementation, review, research, or
   verification inline. Structural blockers or repeated failure stop recovery and
   escalate to a human. Merge, PR, Keep, and Discard are branch-finishing choices,
   never task states.
6. Confirm that applicable deterministic evidence is current for the task; run
   the applicable check when it is stale or missing. A failure returns to
   implementation or debugging, not reviewer discovery. Then apply the
   proportional review gate below. Current sufficient implementer or focused
   evidence does not require a new verifier dispatch. Complete the task in
   `todowrite` only when that selected gate passes, then continue according to
   dependencies.

### Formal-plan lifecycle ownership

The orchestrator, not `plan-management`, deliberately edits formal artifacts.
When implementation starts, change only this plan's claimed `planned` chunks to
`active`; preserve sibling chunks. After a task's assigned validation and any
selected review gate pass, check its plan checkbox, update `updated`, and set
`next_action` to the next executable task or gate. An unselected review is not
a gate. Update the parent spec's `updated` whenever its chunk or status state
changes. Do not infer acceptance from keywords or from the end of a plan.

## Proportional Review Gate

Choose review by expected value and reachable risk, not by ritual:

- Validated, targeted, low-risk work may skip a separate reviewer when focused
  validation and implementer self-review sufficiently cover its risk.
- Batch related small work when one bounded review avoids repeated context
  reconstruction.
- Review directly at meaningful risk boundaries or milestones, including
  authentication or access control, destructive behavior, persistent data,
  concurrency, public interfaces, and broad integration.
- Choose combined design/quality review or a narrower focus according to the
  remaining material risk.
- After meaningful multi-task work, use a fresh integrated reviewer when an
  independent whole-change discovery pass has meaningful value. Do not add it
  for trivial or single-task work merely as ceremony.

### Reviewer handoff

Start ordinary review with a fresh `superpawers-reviewer` and
`reviewer.template.md`. Supply only bounded closure context:

- `REQUIREMENTS_EXCERPT`
- `IMPLEMENTATION_SUMMARY`
- `CHANGED_FILES` and relevant `DIFF`
- `VALIDATION_EVIDENCE`
- `OPERATING_ASSUMPTIONS`
- `KNOWN_LIMITATIONS`

Add `THREAT_MODEL` only for security-relevant work. Never invent a security
exercise for ordinary work or pass broad session history. If a security finding
cannot be assessed without an unstated assumption, obtain the smallest missing
security fact rather than guessing. A reviewer `NEEDS_CONTEXT` result likewise
gets the smallest missing fact before that same reviewer session is resumed.

### Adjudication, repair, and narrow re-review

Process reviewer output in this exact order:

1. The orchestrator adjudicates every non-nitpick finding against code or
   validation evidence, a reachable failure path, material impact, operating
   assumptions, the supplied threat model when applicable, and requested scope.
   Accept, reject with a technical reason, or escalate a genuine requirements
   or threat-model decision. Severity alone is not an action.
2. For **APPROVED**, the review gate passes and current evidence is reused. For
   **NEEDS_CONTEXT**, provide the smallest missing fact, resume the same reviewer
   session, and adjudicate its new result under step 1. For **ISSUES_FOUND**,
   group accepted material findings into one practical repair
   pass where possible. Resume the original same-task implementer when usable to
   repair them; otherwise use the canonical bounded replacement rule. Pass the
   repair's applicable validation and verification before closure. Rejected
   findings and `Nitpick: yes` items never enter repair or re-review; if no
   accepted material finding remains, the review gate passes.
3. After an accepted repair passes applicable verification, resume the same
   reviewer using the `task_id` returned by its first dispatch. Give it the
   accepted prior findings, fix
   summary, repair evidence, and current narrow relevant diff. It checks only
   those findings and direct regressions in the fix area; it does not reopen
   rejected findings or discover unrelated issues.
4. If a reviewer is interrupted before a terminal result, inspect its bounded
   review state and resume its `task_id` when usable; replace only under the
   canonical bounded replacement conditions. Return each closure result to
   adjudication and repeat only while an accepted material finding remains. Stop
   when none remain; there is no arbitrary numeric loop cap.

If the original reviewer is unavailable, dispatch a replacement with complete
closure context: the ordinary handoff fields, the applicable threat model if
any, accepted prior findings, fix summary, and current narrow diff. Retain and
reuse the replacement's returned `task_id` for further closure.

## Final Gate

After all task gates pass:

1. Perform applicable final verification under
   `superpawers:verification-before-completion`. Run it inline only when scope is
   straightforward and standard commands give sufficient evidence; otherwise
   dispatch a fresh `superpawers-verifier` with `verifier.template.md` and
   record its `task_id`. Inspect partial state, worktree, and reported state for
   an interrupted verifier, then resume its `task_id` when usable; replace only
   under the canonical bounded replacement conditions. **PASS** proceeds. **N/A**
   proceeds only when no applicable executable verification infrastructure exists,
   the strongest available evidence is current, and its limitation is recorded
   honestly; otherwise it blocks. On **FAIL**, inspect the evidence: map an
   implementation defect to its affected prior task or coherent unit, then resume
   that unit's usable implementer `task_id`. If it is unavailable or the defect is
   cross-cutting, use the canonical bounded replacement with affected requirements,
   evidence, and diff; never assume an unidentified “same task” or substitute
   substantial inline repair. Route an unclear defect to
   `superpawers:systematic-debugging`. Route an environmental or external blocker
   to honest reporting and human decision, and hold lifecycle, worktree, and
   finishing gates until it is resolved or the user changes scope or disposition,
   even if the worktree is clean.
   Do not map verifier **FAIL** onto implementer status names. After material edits,
   run fresh applicable verification before review or completion; use a fresh
   independent final verifier when warranted. Final verification is never skipped.
2. If the integrated review-value decision warrants it, dispatch a fresh
   reviewer with the whole-change bounded handoff and run the same adjudication,
   implementer-repair, and same-session narrow re-review loop. Reuse the final
   evidence after unchanged approval; accepted repairs must pass applicable
   verification before narrow closure.
3. Only **PASS** or justified **N/A** may proceed to lifecycle checks or finishing
   readiness. Never claim success or retry unchanged after verification failure.
   Repeated or structural failure escalates to a human rather than becoming a
   task-level Keep or Discard decision.
4. For a formal plan with `parent_spec`, after eligible verification succeeds,
   run `superpawers:plan-management` `status` and `check` from the repository
   root. Classify diagnostics against this plan, its parent spec, and its claimed
   chunks: relevant errors block closure; unrelated pre-existing errors are
   reported but do not force scope expansion or block this work. Explicitly
   classify and report warnings, including intentional uncovered sibling work.
5. After all tasks, selected integrated review, and final verification pass,
   record current verification metadata; set the plan `status: completed`, clear
   `next_action`, and update `updated`. Mark only claimed chunks whose stated
   acceptance criteria are met as `completed`; do not edit sibling chunks. Set
   the parent spec to `completed` only after a re-run has no relevant errors and
   every intended chunk is terminal; otherwise leave it `active`. Run final
   `status` and `check` after any spec edit, classify unrelated pre-existing
   diagnostics separately, and report warnings before branch finishing.
6. Inspect branch and worktree status. If it is dirty, stop and classify it as
   in `using-git-branches`: for intended uncommitted work, ask whether to
   commit or keep the worktree; for unrelated user changes or generated or
    dependency noise, require explicit user disposition. Never stash, clean,
    commit, discard, or modify those changes automatically. Enter
    `superpawers:finishing-a-development-branch` only with a clean worktree.
     At that handoff, preserve and pass the original `BASE_BRANCH` recorded by
     `using-git-branches` whenever available. For formal work, also pass the
     plan's `base_branch`; do not silently drop either record, because finishing
     must detect a conflict. The formal value is authoritative only when both
     records agree (or the original handoff is unavailable). For planless work,
     pass the original `BASE_BRANCH`. Do not reselect or infer a base branch
     during this lifecycle handoff.

Canonical branch and finishing skills own confirmation before external,
destructive, costly, merge, or cleanup side effects. Preserve those boundaries;
do not weaken, duplicate, or reinvent their mechanics here.

## Canonical Contracts

- `superpawers:use-superpawers-subagents` — role mapping and delegation gate
- `superpawers:using-git-branches` — approved branch, clean baseline, and branch
  confirmation mechanics
- `superpawers:test-driven-development` — detailed Test-first RED/GREEN execution
- `superpawers:plan-management` — formal plan/spec lifecycle check
- `implementer.template.md` — bounded implementation and report contract
- `reviewer.template.md` — review input, finding gate, and output contract
- `verifier.template.md` — independent verification contract
- `superpawers:requesting-code-review` — standalone or milestone review
- `superpawers:verification-before-completion` — evidence before completion
- `superpawers:finishing-a-development-branch` — completion choices and side
  effects
