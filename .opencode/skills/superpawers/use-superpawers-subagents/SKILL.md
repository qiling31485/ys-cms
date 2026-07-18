---
name: use-superpawers-subagents
description: Use when about to research, review, implement, or verify - before dispatching generic subagents or doing subagent-worthy work inline - 子agent调度：手动调用 researcher/reviewer/verifier 子agent
---

# Use SuperPawers Subagents

## Hard Gate

Do not dispatch agent types `"explore"` or `"general"`. Do not do
subagent-worthy research, review, implementation, or verification inline.
Dispatch the correct SuperPawers agent instead. Generic agents inherit the
caller model; SuperPawers agents use their configured models.

Targeted spot-checks may be done inline to verify a specific researcher lead.
A trivial, small, well-understood recovery may be handled inline;
subagent-worthy work remains delegated. This allowance does not apply to a
substantial implementation, review, research, or verification task.

## Researcher Discipline

Treat `superpawers-researcher` output as cited leads, not authority. Before
building a plan, diagnosis, or design decision on a lead, spot-check the
specific `file:line`, semantic anchor, or command output that matters. Do not
redo the research while spot-checking it.

## When This Triggers

Use this skill before any research, review, implementation, or verification
decision, and before dispatching any subagent. Trivial means a single-file,
under-10-line task with no integration concerns that qualifies for Quick mode.
Inline trivial work still records Quick evidence: the smallest check exercising
the changed result plus diff inspection.

## Agent Mapping

| Work | Agent |
|------|-------|
| Codebase research | `superpawers-researcher` |
| Normal planned implementation | `superpawers-implementer` |
| Clear-goal coarse implementation | `superpawers-implementer-heavy` |
| Code or diff review | `superpawers-reviewer` |
| Test, lint, or typecheck verification | `superpawers-verifier` |
| Targeted check of a researcher lead | Inline `read`/`grep` on the cited anchor |

Use `superpawers-implementer` for normal planned work, including multi-file
changes and tests. Use `superpawers-implementer-heavy` only when detailed
planning is intentionally compressed for a clear-goal, coherent task.
`subagent-driven-development` owns the final implementation routing decision.

## Dispatch Format

```text
Task(
  "Brief description of work",
  subagent_type="superpawers-[researcher|implementer|implementer-heavy|reviewer|verifier]",
  prompt="[task specification + relevant context]"
)
```

Include the relevant `AGENTS.md` or `CONTRIBUTING.md` guidance in each prompt.
Keep the context focused on the agent's role.

For concurrent work on the shared checkout, require both independent scope and
commands proven non-mutating on shared state. Pure file reads, reviews, and
non-mutating checks may run concurrently through the matching researcher,
reviewer, or verifier. Serialize builds, generators, package installs, cache-
producing commands, tests that rebuild outputs, and every uncertain command.
Never run writers, including implementers, concurrently. For heavy work, queue
one child writer, inspect and integrate its result, then dispatch the next only
after clean integration. The controller owns serialization and states each
task's allowed command boundary. See
`dispatching-parallel-agents` for the full routing and integration pattern.

## Session Lifecycle

Record the returned `task_id` for every dispatch with its role and bounded
scope. An interruption before an explicit terminal role result (for example,
`DONE`, `APPROVED`, or `PASS`) is non-terminal. First inspect partial
artifacts, worktree when relevant, and reported result state; then resume that
same `task_id` with concise continuation context when usable. Do not redispatch
or duplicate completed work. Do not auto-resume after explicit user cancellation
or redirection.

Use a fresh replacement only when the old session is unavailable, its context
is unreliable, scope materially changed, or independence is intentional. Give
the replacement bounded prior requirements, progress/state, evidence, and
unresolved work. If no usable `task_id` exists, this is replacement, not a
pretended resume.

| Role | Continue same session | Start fresh intentionally |
|------|-----------------------|---------------------------|
| Researcher | `NEEDS_CONTEXT` with the smallest fact or a follow-up on the same usable `task_id`; `BLOCKED` requires assessment of context repair, scope/planning change, or bounded replacement, never unchanged retry | Confirm/refute suspicious hallucinated or unsupported claims, then adjudicate cited evidence |
| Implementer | Interruption, `NEEDS_CONTEXT`, context-related `BLOCKED` (smallest fact, same usable `task_id`, unless explicitly cancelled/redirected), or accepted same-task review repair | Each distinct task |
| Heavy child writer | After **DONE**, heavy inspects and integrates before the next writer; **DONE_WITH_CONCERNS**, `NEEDS_CONTEXT`, and `BLOCKED` stop the queue until their stated concern or recovery is resolved | Each distinct child task after bounded replacement or changed decomposition |
| Reviewer | Interruption, `NEEDS_CONTEXT`, or fix-loop closure | Separate independent discovery pass |
| Verifier | Interrupted verification | Independent final verification after material implementation change when warranted |

## Integration

`using-superpawers` is the entry gate for this skill. Workflow skills use this
mapping for their agent interactions; `verification-before-completion` governs
the evidence required for completion, while this skill governs delegation.
