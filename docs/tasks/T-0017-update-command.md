# Task: T-0017 `pctl update`

Status: Proposed
Date: 2026-12-24

## Persona

Maintainer of a command that writes to other people's repositories.

## Context

- Why this task exists: installed repositories have no way to receive template changes.
- Input data: `docs/superpowers/plans/2026-12-24-update-0.2.md`, sections "Manifest" and T-0017; ADR 0003; ADR 0010.

## Task

Follow the plan, T-0017.

## Limits

- Constraints: needs T-0014, T-0015 and T-0016. Dry run by default. No user byte changes, ever.
- Acceptance criteria:
  - [ ] property test: for generated mixes of edited, unedited, missing and linked files, no user byte
    changes (check: `npm test`)
  - [ ] one test per row of the state table (check: `npm test`)
  - [ ] without `--apply` the folder is identical before and after (check: `npm test`)
  - [ ] a second update in a row reports only `unchanged` and `kept` (check: `npm test`)

## Notes
