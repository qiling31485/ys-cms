---
name: receiving-code-review
description: Use when receiving code review feedback, before implementing suggestions, especially if feedback seems unclear or technically questionable - requires technical rigor and verification, not performative agreement or blind implementation - 处理审查反馈：收到外部审查意见后修改代码
---

# Code Review Reception

Review feedback is evidence to evaluate, not an order. Verify before
implementing; ask before assuming; prioritize technical correctness over social
performance. This applies to human partners, reviewer subagents, and external
PR reviewers. Use `requesting-code-review` to initiate a review.

## Evaluate Before Acting

For each item, read it fully, identify the stated requirement and operating
assumptions, then verify cited evidence against the codebase. Evaluate its
concrete reachable failure path, material impact, applicable threat model when
the work is security-relevant, and requested scope. Ordinary work does not need
a security exercise; if a security finding cannot be assessed without an
assumption, request the smallest missing fact.

Adjudicate each non-nitpick with a technical reason:

- **Accept** only findings supported by evidence, reachable under the operating
  assumptions, materially relevant to the outcome, and within scope. A security
  finding must also fit the supplied threat model.
- **Reject** unsupported, unreachable, duplicate, out-of-scope, or
  out-of-threat-model findings; state the concise evidence-based reason.
- **Escalate** changes to requirements, architecture, public behavior, or scope
  to the user rather than deciding them silently. If feedback conflicts with a
  prior user decision, return that decision to the user.
- `Nitpick: yes` is optional and creates no repair or re-review obligation.
  Severity communicates impact; it never decides action by itself.

If an item or its assumptions are unclear, ask a precise clarification before
implementation. If a reviewer reports `NEEDS_CONTEXT`, provide the smallest
missing fact and resume evaluation; do not guess or broaden the assumptions.

## Source-Aware Responses

Human partners provide intended direction, but clarify unclear scope before
acting. External human feedback still requires codebase verification: check
whether it is correct here, preserves existing behavior, accounts for the
current implementation and supported platforms, and fits actual usage. Push
back on technically incorrect, incompatible, unsupported, or unnecessary
suggestions with specific code, tests, constraints, or questions. Do not offer
performative agreement in place of verification or a technical response.

For suggested feature expansion, check actual usage before adding it. Escalate
an uncertain product, compatibility, or architectural tradeoff instead of
silently choosing it.

## Repair and Closure

Clarify all related unclear items before a repair pass. Group compatible
accepted material findings into one practical pass and dispatch a configured
implementer to make and validate the repairs; do not apply substantial repairs
inline. Before closure, the accepted repair passes applicable verification.

For a reviewer-subagent finding, re-review only accepted material repairs:
resume the same reviewer `task_id` with the accepted prior findings, fix
summary, and current narrow relevant diff. It checks those findings and direct
fix-area regressions only. Rejected, out-of-scope, and nitpick items never
enter this loop. A fresh reviewer is reserved for an independent discovery
pass.

When replying to an inline GitHub review comment, reply in its thread with
`gh api repos/{owner}/{repo}/pulls/{pr}/comments/{id}/replies`, not as a
top-level PR comment. Preserve canonical confirmation requirements before any
GitHub or other external side effect.

For evidence freshness and failure handling, use
`verification-before-completion`. If feedback reveals a plan-level decision,
return to planning or the user instead of patching around it.
