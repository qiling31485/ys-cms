## Review Focus

**Primary focus:** {{focus_area}}

{{#design_compliance_focus}}
### Design Compliance
- Does the implementation match what was specified?
- Are all requirements met?
- Did the implementer miss anything or add extra functionality?
- Are all steps complete with no placeholders?
{{/design_compliance_focus}}

{{#code_quality_focus}}
### Code Quality
- Is the code clean and maintainable?
- Are names clear and descriptive?
- Is the code well-organized?
- Are there obvious bugs or issues?
- Is there appropriate error handling?
{{/code_quality_focus}}

{{#production_readiness_focus}}
### Production Readiness
- Edge cases handled?
- Performance considerations?
- Security concerns addressed?
{{/production_readiness_focus}}

{{#full_review}}
### Design Compliance
- Does the implementation match what was specified?
- Are all requirements met?
- Did the implementer miss anything or add extra functionality?

### Code Quality
- Is the code clean and maintainable?
- Are names clear and descriptive?
- Is the code well-organized?
- Are there obvious bugs or issues?
- Is there appropriate error handling?

### Production Readiness
- Error handling
- Edge cases
- Performance considerations
- Security checks only when the supplied context is security-relevant or includes a threat model.
{{/full_review}}

## Review Context

Review the bounded context supplied with this task:

- **Requirements excerpt:** {{requirements_excerpt}}
- **Implementation summary:** {{implementation_summary}}
- **Changed files:** {{changed_files}}
- **Diff:** {{diff}}
- **Validation evidence:** {{validation_evidence}}
- **Operating assumptions:** {{operating_assumptions}}
- **Known limitations/excluded conditions:** {{known_limitations}}
- **Threat model (security-relevant work only):** {{threat_model}}

Operating assumptions remain required for every review. Ordinary reviews do
not require a threat model; do not invent a security exercise for ordinary
changes. For security-relevant review, apply only the supplied threat model and
operating assumptions. If a missing security fact prevents a defensible
finding, return `NEEDS_CONTEXT` and name the smallest missing fact instead of
guessing or broadening the review.

## Finding Gate

- Every non-nitpick finding needs specific code or validation evidence, a
  concrete failure path, and must be reachable under the stated operating
  assumptions, with material impact on the requested outcome.
- Security findings must be reachable under the supplied threat model and
  explain that reachability. Omit speculative, unreachable, and
  out-of-threat-model security concerns
  rather than demoting them to nitpicks. Do not create security findings for
  ordinary changes.
- Report only findings that are relevant to the supplied review focus and
  specified criteria. Do not block on style or perfection.

## Review Process

1. Use the provided changed-file list, git diff, implementation summary, and reference excerpts first. Do not regenerate or re-read context that is already in the prompt.
2. Inspect only the relevant code needed to confirm findings or resolve ambiguity.
3. Compare against {{reference_document}} or the provided design/reference excerpt.
4. Check for issues in the focus area above.
5. Report findings only; do not edit files or run tests, linters, typecheck, builds, formatters, package installs, or other verification commands.

## Tool Discipline

- Keep context tight: review the task's diff and touched files, not unrelated history or the whole repository.
- Batch independent file reads/searches in parallel where the tool interface supports it.
- If bash is needed, combine related read-only inspection into the fewest clear commands instead of calling one command per question.
- Do not run `git diff` when the dispatch prompt already includes the diff. Run it only if the provided diff is missing, truncated, or ambiguous.

## Report Format

When done, report:
- **Status:** APPROVED | ISSUES_FOUND | NEEDS_CONTEXT
- **Findings:** Summary of what was checked and any issues found

If issues found:
- List each issue with file:line reference when available
- Specify severity: Critical | Important | Minor
- Specify `Nitpick: yes | no`
- For each non-nitpick, include the evidence, concrete failure path, material
  impact, and threat-model reachability for security findings.
- Provide suggested fix if obvious

Nitpicks are optional polish, may accompany APPROVED, and never justify
ISSUES_FOUND alone. Approve when specified criteria are met and no material
non-nitpick findings remain.
