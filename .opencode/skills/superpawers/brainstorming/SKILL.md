---
name: brainstorming
description: Use when defining or changing behavior and the work has not yet been designed, approved, and scoped - 头脑风暴：需求不明确或无设计方案时，先讨论再动手
---

# Brainstorming Ideas Into Designs

Help turn ideas into approved designs through natural collaborative dialogue. Specs are reserved for larger work that needs durable implementation chunks before one or more plans execute those chunks.

Start by understanding the current project context, then ask questions one at a time to refine the idea. Once you understand what you're building, present the design and get user approval.

<HARD-GATE>
Do NOT invoke any implementation skill, write any code, scaffold any project, or take any implementation action until you have presented a design and the user has approved it. This applies to EVERY project regardless of perceived simplicity.
</HARD-GATE>

## Anti-Pattern: "This Is Too Simple To Need A Design"

Every project goes through this process. A todo list, a single-function utility, a config change — all of them. "Simple" projects are where unexamined assumptions cause the most wasted work. The design can be short (a few sentences for truly simple projects), but you MUST present it and get approval.

## Checklist

You MUST create a task for each of these items that applies to the chosen handoff path and complete them in order:

1. **Explore project context** — check files, docs, recent commits; dispatch researcher agent for complex codebases
2. **Ask clarifying questions** — one at a time, understand purpose/constraints/success criteria
3. **Propose 2-3 approaches** — with trade-offs and your recommendation
4. **Present design** — in sections scaled to their complexity, get user approval after each section
5. **Decide whether a spec is required** — use the scope gate below
6. **Set up feature branch** — invoke `using-git-branches` before producing any committed artifact (spec, plan, or code)
7. **If spec required, write design doc** — save to `.superpawers/specs/YYYY-MM-DD-<topic>-design.md` and commit on the branch
8. **If spec required, select and close artifact review** — self-review always; select a spec reviewer only when risk, ambiguity, or an explicit human request gives it meaningful expected value; adjudicate and close selected findings before user approval
9. **Transition to planning** — invoke `writing-plans` with either the approved chat design summary or the user-approved spec

## Process Flow

```dot
digraph brainstorming {
    "Explore project context" [shape=box];
    "Ask clarifying questions" [shape=box];
    "Propose 2-3 approaches" [shape=box];
    "Present design sections" [shape=box];
    "User approves design?" [shape=diamond];
    "Spec required?" [shape=diamond];
    "Set up feature branch\n(spec path)" [shape=box];
    "Set up feature branch\n(lightweight path)" [shape=box];
    "Use chat-approved design summary" [shape=box];
    "Write design doc on branch" [shape=box];
    "Spec self-review\n(fix inline)" [shape=box];
    "Select spec review?" [shape=diamond];
    "Spec reviewer checks / closes fixes" [shape=box];
    "User reapproves changed design?" [shape=diamond];
    "User reviews spec?" [shape=diamond];
    "Invoke writing-plans skill" [shape=doublecircle];

    "Explore project context" -> "Ask clarifying questions";
    "Ask clarifying questions" -> "Propose 2-3 approaches";
    "Propose 2-3 approaches" -> "Present design sections";
    "Present design sections" -> "User approves design?";
    "User approves design?" -> "Present design sections" [label="no, revise"];
    "User approves design?" -> "Spec required?" [label="yes"];
    "Spec required?" -> "Set up feature branch\n(spec path)" [label="yes"];
    "Spec required?" -> "Set up feature branch\n(lightweight path)" [label="no"];
    "Set up feature branch\n(spec path)" -> "Write design doc on branch";
    "Set up feature branch\n(lightweight path)" -> "Use chat-approved design summary";
    "Use chat-approved design summary" -> "Invoke writing-plans skill";
    "Write design doc on branch" -> "Spec self-review\n(fix inline)";
    "Spec self-review\n(fix inline)" -> "Select spec review?";
    "Select spec review?" -> "Spec reviewer checks / closes fixes" [label="risk, ambiguity, or human request"];
    "Select spec review?" -> "User reviews spec?" [label="no separate review value"];
    "Spec reviewer checks / closes fixes" -> "User reapproves changed design?" [label="intent/scope change"];
    "Spec reviewer checks / closes fixes" -> "User reviews spec?" [label="closed"];
    "User reapproves changed design?" -> "Write design doc on branch" [label="no, revise"];
    "User reapproves changed design?" -> "Spec reviewer checks / closes fixes" [label="yes, same reviewer closes"];
    "User reviews spec?" -> "Write design doc on branch" [label="changes requested"];
    "User reviews spec?" -> "Invoke writing-plans skill" [label="approved"];
}
```

**Terminal states:** After design approval, invoke `using-git-branches` before editing or committing any artifact. Use the spec gate, then invoke `writing-plans`. If that scope gate does not require a spec, pass the approved chat design summary directly to `writing-plans`. User design approval remains required before planning. Do not bypass the approved design by invoking arbitrary implementation skills from brainstorming: its terminal owning handoff is `writing-plans`.

Select spec review only when risk, ambiguity, or an explicit human request gives it meaningful expected value. User design approval remains required before planning.

## The Process

**Understanding the idea:**

- Check out the current project state first (files, docs, recent commits)
- For complex codebases, dispatch a researcher agent (`task` with `subagent_type: "superpawers-researcher"`) to explore existing patterns, dependencies, and constraints before asking questions. Resume it for clarification or follow-up; for suspicious hallucinated or unsupported claims, use a fresh independent researcher to confirm or refute them and adjudicate the cited evidence. The researcher reports back with structured findings you can use to ask more informed questions.
- Before asking detailed questions, assess scope: if the request describes multiple independent subsystems (e.g., "build a platform with chat, file storage, billing, and analytics"), flag this immediately. Don't spend questions refining details of a project that needs to be decomposed first.
- If the project is too large for one design cycle, help the user decompose into sub-projects: what are the independent pieces, how do they relate, what order should they be built? Then brainstorm the first sub-project through the normal design flow. Each sub-project gets its own design → plan → implementation cycle, with a spec only when the scope gate requires one.
- For appropriately-scoped projects, ask questions one at a time to refine the idea
- Prefer multiple choice questions when possible, but open-ended is fine too
- Only one question per message - if a topic needs more exploration, break it into multiple questions
- Focus on understanding: purpose, constraints, success criteria

**Exploring approaches:**

- Propose 2-3 different approaches with trade-offs
- Present options conversationally with your recommendation and reasoning
- Lead with your recommended option and explain why

**Presenting the design:**

- Once you believe you understand what you're building, present the design
- Scale each section to its complexity: a few sentences if straightforward, up to 200-300 words if nuanced
- Ask after each section whether it looks right so far
- Cover: architecture, components, data flow, error handling, testing
- Be ready to go back and clarify if something doesn't make sense

**Design for isolation and clarity:**

- Break the system into smaller units that each have one clear purpose, communicate through well-defined interfaces, and can be understood and tested independently
- For each unit, you should be able to answer: what does it do, how do you use it, and what does it depend on?
- Can someone understand what a unit does without reading its internals? Can you change the internals without breaking consumers? If not, the boundaries need work.
- Smaller, well-bounded units are also easier for you to work with - you reason better about code you can hold in context at once, and your edits are more reliable when files are focused. When a file grows large, that's often a signal that it's doing too much.

**Working in existing codebases:**

- Explore the current structure before proposing changes. Follow existing patterns.
- Where existing code has problems that affect the work (e.g., a file that's grown too large, unclear boundaries, tangled responsibilities), include targeted improvements as part of the design - the way a good developer improves code they're working in.
- Don't propose unrelated refactoring. Stay focused on what serves the current goal.

## After the Design

Every brainstorm ends with a design presented in chat and explicit user approval. The approval record can be either the chat-approved design summary or a committed spec file, depending on scope.

**Scope Gate: When to Write a Spec**

Write a spec when the approved design needs to survive beyond the current chat because the work may need durable implementation chunks before planning:

- The feature spans multiple planned capabilities, phases, or independent subsystems
- Architecture choices affect future work, not just the immediate implementation
- The work may need decomposition into multiple chunks, even if one plan later covers several chunks
- Scope boundaries are unclear enough that they need to be written down
- Multiple agents, sessions, or users need a stable reference
- The user explicitly asks for a spec

Do not write a spec when the approved chat design is enough to write one coherent implementation plan:

- The work is bounded to one feature area
- Acceptance criteria are clear
- No durable architecture decision needs a separate record
- The plan can capture all implementation context without repeating a separate spec

Decision question: **Can this become one good implementation plan from the approved chat design without losing durable chunk boundaries?** If yes, skip the spec. If no, write the spec first.

**Branch setup (before any commit):**

- Once the design is approved but before writing any spec, plan, or code artifact, invoke `using-git-branches` to create or verify the feature branch and check a clean test baseline.
- All spec, plan, and implementation commits land on that branch.

**Lightweight Path: Chat-Approved Design Summary**

- Use this path when the scope gate does not require a spec.
- Carry the approved chat design summary into `writing-plans` as the design reference.
- Do not write `.superpawers/specs/...` just to restate the same design.

**Spec Path: Written Design Doc**

- Write the validated design (spec) to `.superpawers/specs/YYYY-MM-DD-<topic>-design.md`
  - (User preferences for spec location override this default)
- Specs are design artifacts, not implementation plans. Do not invoke `writing-plans` to learn how to format a spec. `writing-plans` consumes the approved spec later.
- Follow the complete spec format in **Spec Authoring Contract** below.
- Define chunks by durable scope, not by plan filenames. A later plan may cover one chunk, multiple chunks, or part of a large chunk.
- Write clearly and concisely (avoid jargon, state requirements precisely)
- Commit the design document to git

## Spec Authoring Contract

Every written spec MUST include this structure before self-review or reviewer dispatch:

```markdown
---
kind: spec
status: active
id: <stable-spec-id>
created: YYYY-MM-DD
updated: YYYY-MM-DD
---

# <Spec Title>

## Implementation Chunks

### Chunk: <stable-chunk-id>
Status: planned
Goal: <one-sentence outcome>
Acceptance:
- <observable acceptance criterion>
```

Use lowercase slug IDs such as `query-tooling`, not sentence-style titles. Chunk IDs are durable scope labels for future plans to claim through `covers_chunks`.

**Spec Self-Review:**
After writing the spec document, look at it with fresh eyes:

1. **Placeholder scan:** Any "TBD", "TODO", incomplete sections, or vague requirements? Fix them.
2. **Internal consistency:** Do any sections contradict each other? Does the architecture match the feature descriptions?
3. **Scope check:** Are implementation chunks clear enough for planning, and can each chunk be covered by one or more executable plans?
4. **Format check:** Does the spec have required frontmatter and `## Implementation Chunks` following the Spec Authoring Contract?
5. **Ambiguity check:** Could any requirement be interpreted two different ways? If so, pick one and make it explicit.

Fix any issues inline before deciding whether a reviewer adds meaningful value.

**Spec review selection:**
For written specs, select a spec reviewer only when risk, ambiguity, or an explicit human request gives the review meaningful expected value. If review is selected, dispatch the configured `superpawers-reviewer` with `spec-document-reviewer-prompt.md` in this directory and pass the spec path, not broad session history. The reviewer checks planning readiness only. User review remains required for the written spec. If review is not selected, proceed directly to user review.

Adjudicate every selected finding. Ordinary local specificity or typo fixes need
no design reapproval. For an accepted change to intent, architecture, public
behavior/API, requirements, or scope, obtain explicit user approval of that
change **before** closure. Then re-run self-review and resume the **same
reviewer `task_id`** with only the accepted findings, changed context, fix
summary, and narrow diff; it closes those findings and direct fix regressions,
not a new broad review. Unselected review is not a pending gate.

**User Review Gate:**
After selected review closure, or directly after self-review when no reviewer
was selected, ask the user to review the written spec before proceeding:

> "Spec written and committed to `<path>`. Please review it and let me know if you want to make any changes before we start writing out the implementation plan."

Wait for the user's response. If they request changes, classify them first:
ordinary local fixes need no design reapproval; a change to intent,
architecture, public behavior/API, requirements, or scope needs explicit user
approval of the change. Re-run self-review and, when review was selected,
resume the same reviewer with bounded changed context **after** that approval.
Return to this final written-spec user approval gate after reviewer closure;
only then proceed.

**Implementation:**

- Invoke `writing-plans` to create a detailed implementation plan from either the approved chat design summary or the committed spec chunks, then execute it through `subagent-driven-development`.

## Key Principles

- **One question at a time** - Don't overwhelm with multiple questions
- **Multiple choice preferred** - Easier to answer than open-ended when possible
- **YAGNI ruthlessly** - Remove unnecessary features from all designs
- **Explore alternatives** - Always propose 2-3 approaches before settling
- **Incremental validation** - Present design, get approval before moving on
- **Be flexible** - Go back and clarify when something doesn't make sense
