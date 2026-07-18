<!-- Task-specific prompt for dispatching the generalized reviewer subagent
     to review implementation plans before execution. -->

# Plan Quality Reviewer Prompt Template

Use only when risk, ambiguity, or an explicit human request justifies independent review; this is not an automatic gate.

**Purpose:** Verify that the plan covers the approved design or claimed spec chunks and gives implementers anchored, executable guidance without design decisions.

```text
Task("Review implementation plan", subagent_type="superpawers-reviewer", prompt="[plan quality review prompt]")
```

## Context

**Plan to review:** [PLAN_FILE_PATH]
**Approved design reference:** [USER_APPROVED_SPEC_FILE_PATH if one exists, otherwise the approved chat design summary captured in the plan header or `Approved Design Summary` section]

Provide the complete plan and relevant approved requirements. The user already approved the spec; check plan coverage, not the spec. Batch independent inspection where supported and do not re-read supplied documents.

## Check

| Category | Required review |
|---|---|
| Coverage and metadata | Every approved requirement or claimed chunk is covered without material scope creep. Spec plans have `parent_spec` and `covers_chunks`, and claimed chunks exist. |
| Task readiness | Every task has `Outcome`, `Files and anchors`, `Constraints`, `Dependencies`, and `Proof`; outcomes and proof are observable, boundaries are coherent, and dependencies/order are executable. |
| Anchors and target state | Existing-file guidance has concrete semantic anchors; included sketches show local target state and preservation boundaries with suitable elision. New files state responsibility and behavior. |
| Detail calibration | Do not require omitted architecture, stack, maps, restatement, sketches, exact content, or commands. Require included detail only when relevant, anchored, and clear enough to remove material ambiguity; exact content is needed only when its shape is required. |
| Defects | Flag placeholders (`TBD`, `TODO`, fill-in text), vague behavior, ambiguous anchors, uncontrolled pseudocode, contradictory tasks, missing design requirements, unknown chunks, or notes requiring design judgment. |

Review only issues that would cause real implementation problems. Concise sketches are sufficient when visible anchors let an implementer resolve local detail; do not require line ranges, exact old text, or full-file replacements. Do not add a user-approval gate after the approved design.

## Output Format

**Status:** APPROVED | ISSUES_FOUND

**Findings:**
- On approval, summarize what was checked and why the plan is ready.
- On issues, list each issue with plan task/section reference, severity `Critical | Important | Minor`, and the smallest useful fix.

**Recommendations:**
- Optional non-blocking improvements only.
