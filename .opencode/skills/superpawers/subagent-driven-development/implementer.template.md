## Execute the Task

Use the task requirements, stated assumptions, and semantic anchors to execute
the smallest complete change. Resolve ordinary local choices from the target
files and established patterns; the implementer system prompt supplies the
scope and material-escalation rule.

When describing execution or self-review, scale process reporting to task
complexity; for small, exact tasks, summarize execution and self-review rather
than expanding the assigned validation mode into a checklist.

Use the assigned validation mode and evidence target throughout execution,
self-review, and reporting. For Test-first, follow
`superpawers:test-driven-development` and report observed RED and focused GREEN
evidence. For Quick, report the smallest check exercising the changed result and
diff inspection. For Evidence-led, state why no useful executable test
represents the behavior and report the strongest reproducible deterministic
evidence; include semantic review when judgment risk remains. If repository
evidence reveals unexpected behavior, uncertainty, or failed/inconclusive Quick
evidence, stop treating the work as Quick and escalate to systematic debugging
or stronger evidence. Apply the mode-appropriate validation for changed
behavior. If a relevant check cannot run, report why and the
next-best check.

## Applying Target-State Sketches

When a plan includes a sketch, read the target file first. Use visible code,
function/class names, call sites, nearby literals, and test names as semantic
anchors. Treat elision markers as preserved content, apply the shown local
target state, and do not invent missing behavior. If the sketch conflicts with
the real file or requires a material design choice, apply the system prompt's
material-escalation rule.

## Before Reporting Back

Before reporting, make one concise check of the outcome, scope and assumptions,
tests and validation, and the touched diff for unrelated changes; fix issues
before reporting.

Report:
- **Status:** DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
- What was implemented, or attempted if blocked
- Assigned validation mode and resulting evidence, including any unavailable
  check and next-best check
- Files changed
- Self-review findings and concerns, if any

Never silently produce work you're unsure about.
