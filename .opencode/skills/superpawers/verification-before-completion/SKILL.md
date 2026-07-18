---
name: verification-before-completion
description: Use when about to claim work is complete, fixed, or passing, before committing or creating PRs - requires checking current verification evidence before making success claims - 完成前验证：声称完成前检查证据是否充分
---

# Verification Before Completion

## Evidence Rule

Evidence comes before claims about implementation correctness or completion.
Use the command that directly proves the claim and report its result.

## Gate Function

Before claiming implementation correctness or completion, identify the
applicable evidence, inspect its current command, full output, and exit code,
and compare it with the claim. Run a check only when evidence is missing, stale,
or insufficient for that claim. Final completion requires current sufficient
evidence and the output needed to support it.

## Evidence Freshness

Evidence remains current only while no relevant file, configuration, dependency,
generated artifact, or environment input has changed. A relevant edit, repair,
or merge makes evidence stale for its affected or integrated scope; rerun the
applicable checks before relying on it. Reviewer approval and read-only review
do not stale evidence.

Reuse current sufficient evidence rather than rerunning checks ritualistically.
"Verification before review" requires current applicable evidence, not a new
verifier dispatch when current implementer or focused evidence already suffices.

If a command fails, return to implementation or debugging rather than using
reviewer discovery as recovery. If it cannot run, report the actual status,
reason, and next-best check instead of claiming success.

## Claim Scope

Match evidence to the claim:

| Claim | Evidence |
|-------|----------|
| Tests pass | Applicable test command with zero failures |
| Lint or typecheck is clean | The applicable command with zero errors |
| Build succeeds | Build command exits successfully |
| Bug is fixed | A test for the original symptom passes |
| Requirements are met | The relevant requirements checklist is complete |
| Subagent completed | VCS diff and applicable verification confirm the state |

Passing one check does not prove a different claim. Do not accept a subagent
success report without checking the resulting state.

For Quick-mode work, focused evidence may be the smallest check exercising the
changed result plus diff inspection. It supports only that focused claim; it
does not replace applicable tests, lint, typechecks, builds, or stronger
evidence required by the work.

## Final Check

Before committing, creating a PR, or marking work complete, ensure every
applicable verification step has current sufficient evidence. Run only the
steps whose evidence is missing, stale, or insufficient, and preserve the
output needed to support the report.
