---
name: requesting-code-review
description: Use when completing tasks, implementing major features, or before merging to verify work meets requirements - 请求审查：合并前或里程碑时请求人工/自动化审查
---

# Requesting Code Review

Request review when its meaningful expected value justifies the preparation and
reviewer cost. It is a risk-reduction decision, not a milestone ritual. Use it
for material risk, important decisions, a fresh perspective on a complex fix,
or a meaningful pre-merge check; skip a separate review when focused validation
and self-review cover a small, targeted, low-risk change. Batch related small
changes when one bounded review is more useful than several.

Within `subagent-driven-development`, its selected review gates already govern
task reviews. Use this skill only for an additional milestone or standalone
review.

## Request Protocol

1. Before ordinary code review, obtain current **PASS** evidence for applicable
   verification, or a justified **N/A** only under the canonical rule that no
   applicable executable verification infrastructure exists. Inspect the current
   evidence; run a check only when it is missing, stale, or insufficient. Current
   failing evidence returns to implementation or debugging. Include the evidence
   in the bounded handoff. Artifact review may proceed when executable
   verification does not apply, and an explicitly diagnostic review may proceed
   while a verification failure is under diagnosis.

2. Prepare the bounded diff and closure context, for example:

   ```bash
   BASE_SHA=$(git rev-parse HEAD~1)  # or origin/main
   HEAD_SHA=$(git rev-parse HEAD)
   git diff --stat "$BASE_SHA..$HEAD_SHA"
   git diff "$BASE_SHA..$HEAD_SHA"
   ```

   Every ordinary handoff includes:

   ```
   REQUIREMENTS_EXCERPT: relevant requirements only
   IMPLEMENTATION_SUMMARY: what changed and why
   CHANGED_FILES: files in scope
   DIFF: relevant diff
   VALIDATION_EVIDENCE: tests, checks, and results
   OPERATING_ASSUMPTIONS: conditions relied on
   KNOWN_LIMITATIONS: excluded conditions and remaining uncertainty
   ```

   Add `THREAT_MODEL` only for security-relevant work, describing applicable
   risks, actors, and trust boundaries. Do not invent a security exercise for
   ordinary work. When a security assessment needs an unstated fact, obtain the
   smallest such fact rather than guessing.

3. Dispatch a fresh configured `superpawers-reviewer` with
   `../subagent-driven-development/reviewer.template.md` and
   `{{full_review}}` (or a narrower focus matching the remaining risk). Give it
   only the bounded fields above, not broad session history. The template owns
   the detailed finding and report schema.

4. If the reviewer returns `NEEDS_CONTEXT`, provide the smallest missing fact
   and resume that reviewer. Adjudicate each non-nitpick finding as evidence,
   not a command: check concrete evidence, a reachable failure path, material
   impact, operating assumptions and applicable threat model, and requested
   scope. Accept, reject with a technical reason, or escalate a requirements,
   architecture, public-behavior, scope, or threat-model decision. Severity
   alone is not an action.

5. Group accepted material findings into one practical pass where possible.
   Dispatch a configured implementer to repair and validate them; do not repair
   them inline. Rejected or out-of-scope findings and `Nitpick: yes` neither
   enter repair nor re-review.

6. After the repair passes applicable verification, resume the same reviewer
   with its returned `task_id`, the accepted prior
   findings, fix summary, and current narrow relevant diff. It checks only
   those findings and direct fix-area regressions. Use a fresh reviewer only
   for a separate independent discovery pass, not closure. Repeat adjudication
   only while accepted material findings remain.

Use `receiving-code-review` to evaluate incoming feedback, including external
human review. The canonical branch-completion skills retain confirmation before
GitHub, merge, cleanup, or other external, destructive, or costly side effects.

See `agents/superpawers-reviewer.system.md` and
`../subagent-driven-development/reviewer.template.md` for the reviewer contract.
