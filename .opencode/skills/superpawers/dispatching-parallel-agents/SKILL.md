---
name: dispatching-parallel-agents
description: Use when facing 2+ independent tasks or investigations whose commands are proven non-mutating in the shared checkout - 并行调度：多个独立任务同时并行调研执行
---

# Dispatching Parallel Agents

## Core Rule

Parallelize only when both conditions hold:

1. The scopes are genuinely independent: neither result is needed to do or
   interpret the other work.
2. Every allowed command is proven non-mutating for shared state.

If either condition is uncertain, serialize. A shared checkout has one writer:
all edits serialize, even when agents intend to change different files.

## Safe and Unsafe Work

Pure read-only research, review, and non-mutating checks may run in parallel
when their command boundary is known safe. Examples include reading files,
searching tracked content, and checks known not to write outputs or caches.

Serialize all writers and any command that may mutate shared state. This
includes builds, generators, package installs, cache-producing commands, tests
that rebuild outputs, and uncertain commands. A read-only role or instruction
not to edit does not make its commands safe; the controller must establish the
boundary. Repairs are writers and therefore serialize.

Sequential implementation belongs to `subagent-driven-development`, not this
skill. Use this skill for independent evidence gathering or review only.

## Dispatch Contract

Give each parallel agent a self-contained prompt with:

- **Role:** researcher, reviewer, or verifier appropriate to the read-only job.
- **Scope and goal:** one question, subsystem, or assessment.
- **Command boundary:** the exact allowed commands and why they do not mutate
  the shared checkout.
- **Constraints:** do not edit, install, build, generate, or repair.
- **Output:** the required findings, evidence, and format.

Example:

```text
Role: reviewer
Scope: assess the authentication flow only.
Allowed commands: read files and search tracked content; these commands do not
write shared state. Do not edit, test, install, build, or generate.
Return: findings with file:line citations and unresolved questions.
```

Dispatch independent prompts concurrently only after checking each contract.
Do not give agents implied authority outside their stated scope or commands.

## Controller Responsibilities

1. Confirm scope independence and command safety before dispatch.
2. Collect every result, integrate compatible evidence, and resolve conflicts.
3. Spot-check material findings against the checkout; agent summaries are leads,
   not proof.
4. Route any implementation or repair through the serialized implementer
   workflow, then run appropriate verification.

## Common Errors

- **Different files, concurrent edits:** still unsafe in one checkout; serialize.
- **Verifier means safe:** a test or check can write caches or rebuilt output;
  serialize unless proven non-mutating.
- **Dependent questions in parallel:** investigate the prerequisite first.
- **Vague prompt:** state role, scope, allowed commands, constraints, and output.
