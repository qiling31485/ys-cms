---
name: using-superpawers
description: Use when deciding which SuperPawers skill should govern a new task or workflow step, before taking any other action - SuperPawers入口：主入口，自动路由到对应skill处理
---

<SUBAGENT-STOP>
If you were dispatched as a subagent to execute a specific task, skip this skill.
</SUBAGENT-STOP>

<ENTRY-GATE>
If a skill plausibly matches the task category or was explicitly requested, load
it before acting. If the match is wrong, switch to the better skill rather than
acting without the router.
</ENTRY-GATE>

## Common Entry Points

Pick the first matching entry point and invoke that skill before acting:

**Repository-owned skill routing takes precedence over the general entries below:**

1. A new or changed skill whose behavior, design, or scope is not explicitly
   approved starts in `brainstorming`; do not treat authoring as approval.
2. An approved repository change starts with `using-git-branches`, then
   `writing-plans` and `subagent-driven-development`. The planning/SDD workflow
   owns execution and standard branch finishing.

Built-in OpenCode configuration, agents, and skills are not repository-owned
skill work: use `customize-opencode` instead.

| Situation | Start with |
|-----------|------------|
| About to dispatch a subagent or do research, review, implementation, or verification | `use-superpawers-subagents` |
| Work without an approved design, including a new feature, behavior change, vague request, or implementation request | `brainstorming` |
| Approved design that still needs an implementation plan | `writing-plans` |
| Approved plan or existing task list, ready to execute | `subagent-driven-development` |
| Bug, test failure, or unexpected behavior | `systematic-debugging` |
| Incoming human or external review feedback | `receiving-code-review` |
| Need a review before merge or at a milestone | `requesting-code-review` |
| Multiple independent investigations in parallel | `dispatching-parallel-agents` |
| Need to inspect many specs/plans or find active, stale, ambiguous, or uncovered work | `plan-management` |
| About to claim work is done, passing, or fixed | `verification-before-completion` |
| All tasks complete, ready to merge, PR, or discard | `finishing-a-development-branch` |

Supporting technique skills (`test-driven-development`, `using-git-branches`,
and `defense-in-depth`) are normally invoked by the workflow skill that needs
them.

## Instruction Priority

User instructions, including `AGENTS.md`, take precedence over SuperPawers
skills; SuperPawers skills take precedence over default system behavior.

## How to Access Skills

Use the `skill` tool. Do not read skill files directly with the `read` tool.

## Available Agents

| `subagent_type` | Purpose |
|----------------|---------|
| `superpawers-researcher` | Explores the codebase and reports cited leads |
| `superpawers-implementer` | Implements normal tasks using the selected validation mode |
| `superpawers-implementer-heavy` | Implements clear-goal coarse tasks using the selected validation mode |
| `superpawers-reviewer` | Reviews quality and design compliance |
| `superpawers-verifier` | Runs tests, lint, and typecheck independently |

Use the explicit `subagent_type` when dispatching a Task. The available model
for each type is configured in its agent definition.

## Skill Priority

When multiple skills apply, use this order:

0. `use-superpawers-subagents` before any subagent dispatch or subagent-worthy
   research, review, implementation, or verification.
1. Process skills such as `brainstorming` and `systematic-debugging`.
2. Workflow skills such as `writing-plans` and `subagent-driven-development`.
3. Quality gates such as `verification-before-completion` and review skills.

Any subagent-worthy work routes through `use-superpawers-subagents`; never
dispatch `explore` or `general`.

## Repo Constraints

Never use `git add -f` or `--force` to bypass `.gitignore`. If a skill asks for
an ignored artifact, leave it on disk and do not force-add it.

## User Instructions

Instructions state what to change, not permission to bypass the applicable
workflow.
