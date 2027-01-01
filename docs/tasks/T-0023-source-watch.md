# Task: T-0023 Notice when a trusted source changes

Status: Proposed (postponed on 2027-01-01 until users of the kit need it; not part of 0.2)
Date: 2026-12-24

## Persona

Maintainer who wants the kit to learn about changes before its users do.

## Context

- Why this task exists: a standard cited by the design was published in final form and nothing noticed.
- Input data: ADR 0012; `docs/references.md`; section 13 of the design.

## Task

1. Create `docs/sources.json` from the references already read, tier 1 first.
2. `scripts/source-watch.mjs`, built-ins only: fetch, reduce to text, hash, compare, report. A source that
   does not answer is reported as such, never as unchanged.
3. Weekly workflow with read access to the code and permission to open issues, nothing else. One open issue
   at a time, updated instead of repeated.
4. A test links `docs/sources.json` and the documents: every source listed is cited, and every file named as
   dependent exists.

## Limits

- Constraints: no model and no secret in the workflow; tests do not reach the network; text from a page is quoted in the
  issue as data and cut to a short length.
- Acceptance criteria:
  - [ ] changed, unchanged and unreachable sources are told apart (check: `npm test` with injected `fetch`)
  - [ ] the workflow opens one issue for a changed hash (check: manual run linked in the notes)
  - [ ] the workflow has no write permission on code (check: review of `permissions`)

## Notes

First items for the agent step: NIST IR 8547 (final, October 2026) for ADR 0006, and the OWASP Top 10 for
Agentic Applications 2026 for ADR 0005. Both must be read in full before the documents change.
