---
name: defense-in-depth
description: Use when a fix validates at only one point in the data flow, when a bug could recur through different code paths, or when the same invalid data could reach internal functions from multiple callers - 安全加固：修复漏洞时确保全链路防护，防止同问题从其他路径复现
---

# Defense-in-Depth Validation

## Principle

Validate at each exposed layer only when distinct callers or bypass paths can
reach the operation; source validation is sufficient for a controlled
single-entry flow that structurally excludes invalid data.

This is not a ritual of four duplicate checks. First trace the value and map
the actual callers. Add an invariant where an independently reachable boundary
could otherwise bypass the check that precedes it.

## Decide Where a Check Belongs

- **Entry or adaptor:** validate input when this boundary accepts callers that
  can supply invalid data.
- **Domain or service:** enforce an operation invariant when direct callers can
  bypass entry validation.
- **Operation or environment guard:** enforce context-specific safety when the
  operation can be reached without an earlier guard.
- **Diagnostic assertion:** record or assert relevant state before an operation
  when it is independently reachable and the context is needed to investigate
  a breach. It aids diagnosis; it is not a substitute for enforcement.

Do not add a check solely because a layer exists. In a controlled single-entry
flow, validate at the source when that validation structurally prevents invalid
data from reaching the operation.

## Apply the Invariant

```text
invariant: request is authorized and amount is within the permitted range

adaptor(request):
  reject unless request has required fields
  service(request)

service(request):                 # direct callers exist
  reject unless invariant holds
  perform(request)

perform(request):                 # callable from an administrative path
  reject unless invariant holds
  reject unless current context permits this operation
  diagnostic_assert(invariant, current context)
  execute(request)
```

Only retain the checks justified by the reachable paths. If `service` and
`perform` can only be called through `adaptor`, and the adaptor's validation
structurally excludes invalid requests, source validation alone is sufficient.

## Verify

1. List the real entry points, direct callers, adapters, and context-specific
   paths.
2. For every proposed check, name the bypass path it blocks.
3. Exercise those paths and confirm the applicable exposed boundary rejects the
   invalid operation.
4. Remove ritual duplicates that no path can bypass.

## Relationship to Debugging

Use **superpawers:systematic-debugging** first to establish the earliest
evidence-supported trigger. Defense in depth then prevents that trigger from
reaching the operation through the paths that actually remain exposed.
