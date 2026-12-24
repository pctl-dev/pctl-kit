# Task: T-0014 Install manifest

Status: Proposed
Date: 2026-12-24

## Persona

Maintainer of an installer that must know, months later, which files it wrote and which were edited.

## Context

- Why this task exists: without a record of what `init` installed, no update can tell a user's file from the kit's.
- Input data: `docs/superpowers/plans/2026-12-24-update-0.2.md`, sections "Manifest" and T-0014; ADR 0003; ADR 0010; `src/init.mjs`.

## Task

Follow the plan, T-0014.

## Limits

- Constraints: the files `init` creates today stay byte-identical; a kept user file is never listed.
- Acceptance criteria:
  - [ ] `init` in an empty folder lists every created template file (check: `npm test`)
  - [ ] a user file that `init` kept is absent from the manifest (check: `npm test`)
  - [ ] `init` writes nothing through a link (check: `npm test`)
  - [ ] a missing, invalid or newer manifest gives an exact next step, not a crash (check: `npm test`)

## Notes
