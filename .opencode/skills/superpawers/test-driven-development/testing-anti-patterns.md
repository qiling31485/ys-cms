# Testing Anti-Patterns

Use this reference when changing tests, fixtures, or test doubles.

## Test observable behavior, not double internals

A test should normally assert an outcome a consumer can observe: a returned
value, stored record, emitted event, rendered result, or boundary request.
Do not make a double's existence, helper state, or call sequence the outcome
unless that interaction is itself the public effect at a real dependency
boundary.

```text
weak
given a replacement notifier
when publish succeeds
then replacement notifier recorded one call

behavior-focused
given a subscriber
when publish succeeds
then subscriber receives the published message

legitimate boundary interaction
given a real payment-gateway boundary replaced by a recording double
when checkout succeeds
then the boundary receives a charge for the approved amount
```

The final assertion is appropriate when sending that charge is the system's
observable contract. It is not appropriate merely to prove that a replacement
was installed.

## Do not add production hooks only for tests

Keep production interfaces driven by production needs. If cleanup, inspection,
or setup is only needed by tests, prefer a test utility, fixture owner, or
boundary seam instead of adding a production method solely for tests.

```text
avoid
production session exposes reset_for_test

prefer
test fixture creates session resources
test fixture removes those resources after each test
```

Add a production operation when it has a real production lifecycle or consumer
need; its usefulness to tests is not sufficient by itself.

## Understand side effects before replacing a dependency

Before using a test double, identify what the real dependency returns, changes,
publishes, persists, or validates. Preserve effects the behavior under test
requires, or replace a lower-level external operation instead.

```text
given register_account writes an account and sends a welcome message
when testing duplicate-account rejection
then keep the account write
and replace only message delivery if it is irrelevant or external
```

Run or inspect the real path when the dependency effects are unclear. A double
that removes a required effect can make a test fail or pass for the wrong
reason.

## Use the smallest faithful fixture

Include the fields, states, and relationships the exercised path relies on,
with values consistent with the real contract. Do not build every optional
field or unrelated record, and do not omit required data just because the
current assertion does not read it directly.

```text
over-complete
given a customer fixture with every optional profile, order, and preference
when only an active account identifier is used

under-faithful
given an order without the currency required by total formatting

faithful
given an active account with its identifier
and an order with amount and currency
when total formatting runs
then the displayed total uses that currency
```

Derive fixtures from the boundary contract and the exercised path. Update them
when that contract or path legitimately changes.

## Avoid brittle specifications

Assert only details required by the behavior contract. Exact private helper
calls, incidental ordering, internal data shapes, and broad snapshots couple a
test to implementation choices and make safe refactoring costly.

```text
brittle
when a report is generated
then formatter step two runs after formatter step one

durable
when a report is generated
then the report contains the required totals and headings
```

Use an interaction assertion when the ordering or payload is contractually
observable at a real boundary; otherwise assert the resulting behavior.

## Isolate shared state

Each test must establish and clean up its own mutable state. A test must not
depend on another test having run first or on a particular execution order.

```text
for each test
  create a unique workspace
  seed only this test's records
  run the behavior
  remove the workspace and records
```

If a test passes alone but fails in a suite, find and isolate the shared state
instead of depending on ordering or adding delays.

## Keep integration evidence at boundaries

Focused tests provide fast behavior feedback. Also retain proportionate
integration evidence where adapters, serialization, persistence, transport, or
other boundaries could invalidate a faithful double.

```text
given the real storage adapter and an isolated store
when an account is saved and loaded
then the loaded account matches the persisted contract
```

Choose the smallest integration path that demonstrates the boundary contract;
do not treat unit-level doubles as proof that the real boundary works.

## Review prompts

- Is the assertion a consumer-visible result or a required boundary effect?
- If using a double, which real side effects does it replace or preserve?
- Does the fixture include everything the exercised contract requires, and no
  unrelated universe of data?
- Would an internal refactor preserve this test's intent?
- Can this test run in any order with isolated state?
- What integration evidence covers the boundary that this test double replaces?
