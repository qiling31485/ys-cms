---
name: test-driven-development
description: Use after the owning workflow classifies work as Test-first, before writing implementation code - TDD模式：先写测试再写实现代码
---

# Test-Driven Development (TDD)

## Core Rule

Write a focused test first, run it, and observe the expected RED failure before
writing implementation logic. Then write the minimal implementation, observe
GREEN, and refactor only while the tests stay green.

Uncommitted exploration may be discarded before the real TDD cycle;
implementation logic is not accepted without observed RED.

## Cycle

1. **RED:** Write one focused test for the desired behavior. Run it and confirm
   the failure is expected and caused by the missing behavior, not a test error.
2. **GREEN:** Write the simplest implementation that makes the test pass. Run
   the focused test and the relevant existing tests.
3. **REFACTOR:** Remove duplication and improve names or structure only while
   the tests remain green. Do not add untested behavior during refactoring.

Repeat the cycle for the next behavior. Use real code in tests; mock only when
unavoidable.

Retain the relevant RED and GREEN test output as evidence for the task.

## Example

```text
RED — failing test
given an empty display name
when create_profile is called
then the result error is "display name is required"

expected RED: the result has no error because validation does not exist yet

minimal implementation
when display_name is empty
  return an error "display name is required"

GREEN — rerun the same test
expected GREEN: the result error is "display name is required"
```

Run the test and observe the stated RED before adding the minimal implementation.
Then rerun it for GREEN; refactor only if the tests remain green.

## Scope

Use this technique only after the owning workflow or orchestrator classifies
the work as Test-first. That owner defines the canonical Quick, Test-first, and
Evidence-led criteria; this skill does not classify work. Once classified,
apply this cycle to the behavior change.

## Completion Check

Before reporting the implementation complete, confirm:

- the focused test was observed failing for the expected reason;
- minimal implementation made the focused and relevant existing tests pass;
- refactoring, if any, kept the tests green; and
- relevant edge cases and errors are covered.

If a bug is found, add a focused reproducing test and run the RED/GREEN cycle.

## Integration

For Test-first work, implementer subagents follow this cycle. Completion claims
use `verification-before-completion` for the applicable command evidence.
