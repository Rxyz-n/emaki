---
name: implement
description: Implement a piece of work based on a spec or set of tickets.
---

Implement the work described by the user in the spec or tickets.

If the user passes a ticket reference, fetch it (and its spec, if any) from the issue tracker and state its title before starting. If the reference is ambiguous, ask.

Call the Skill tool with `test-driven-development` where possible, at pre-agreed seams.

Run typechecking regularly, single test files regularly, and the full test suite once at the end.

Once done, report to the user:

- What was done, with specific files as `path/to/file.ts:line`.
- What was not done or not tested, and why.
- Edge cases: those handled, and those known to be unhandled.
- Assumptions made and open questions.
- The results of typechecking and the full test suite run.
