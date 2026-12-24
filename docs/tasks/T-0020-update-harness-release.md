# Task: T-0020 `update-harness` skill, documentation and release 0.2.0

Status: Proposed
Date: 2026-12-24

## Persona

Maintainer writing for people who do not program.

## Context

- Why this task exists: conflicts need someone to explain them and merge them; the release makes the work available.
- Input data: `docs/superpowers/plans/2026-12-24-update-0.2.md`, T-0020; `CONTRIBUTING.md`; both getting-started guides.

## Task

Follow the plan, T-0020.

## Limits

- Constraints: both guides change together. Tag, approval and publication are done by the maintainer.
- Acceptance criteria:
  - [ ] on Linux, macOS and Windows, with the previous version installed, `update --adopt --apply` and then
    `doctor` pass (check: CI job)
  - [ ] independent `qa-reviewer` session approved the whole change (check: verdict in the notes)
  - [ ] `CHANGELOG.md` has 0.2.0 with upgrade notes (check: `npm test`)

## Notes
