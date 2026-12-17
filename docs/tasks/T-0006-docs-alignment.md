# Task: T-0006 Documentation alignment for 0.1.x

Status: Proposed
Date: 2026-12-17

## Persona

Maintainer who keeps the map accurate: every file a reader is pointed to exists.

## Context

- Why this task exists: README still says 0.0.x; the `AGENTS.md` map does not list the new files.
- Input data: plan T-0006.

## Task

Update `README.md`, `AGENTS.md` and `CONTRIBUTING.md` as listed in the plan.

## Limits

- Constraints: `AGENTS.md` under 150 lines.
- Acceptance criteria:
  - [ ] every path named in the `AGENTS.md` map exists (check: review)
  - [ ] `node bin/pctl.mjs doctor` passes (check: that command)

## Notes
