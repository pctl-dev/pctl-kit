# Task: T-0019 Version check and notices

Status: Proposed
Date: 2026-12-24

## Persona

Maintainer telling people about a new version without disturbing their work.

## Context

- Why this task exists: nothing tells users that a new version exists.
- Input data: `docs/superpowers/plans/2026-12-24-update-0.2.md`, "Verified facts" and T-0019; ADR 0007; ADR 0010.

## Task

Follow the plan, T-0019.

## Limits

- Constraints: no test reaches the network; a hook never downloads, never shows an error and exits 0; `init` makes no
  request.
- Acceptance criteria:
  - [ ] newer, equal, timeout, invalid answer, cache hit and each way to skip are tested with an injected
    `fetch` (check: `npm test`)
  - [ ] a warning leaves the exit code of `doctor` at 0 (check: `npm test`)
  - [ ] a Claude Code session without the package shows no error, on macOS and on Windows without Git Bash
    (check: experiment in the notes)
  - [ ] whether `agy` runs `.agents/hooks.json` is recorded, and the hook is shipped only if it works
    (check: experiment in the notes)

## Notes
