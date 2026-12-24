# Task: T-0018 `update --adopt`

Status: Proposed
Date: 2026-12-24

## Persona

Maintainer bringing repositories installed before the manifest into the update path.

## Context

- Why this task exists: repositories installed with 0.1.x, or copied from Git, have no manifest.
- Input data: `docs/superpowers/plans/2026-12-24-update-0.2.md`, T-0018; ADR 0010; release tags.

## Task

Follow the plan, T-0018.

## Limits

- Constraints: a file whose origin is not certain is adopted as edited; `--adopt` inserts no markers. The list of
  adopter repositories stays outside this repository.
- Acceptance criteria:
  - [ ] with 0.1.0 installed and one skill edited, `--adopt --apply` then `update --apply` leaves the skill
    unchanged and creates its `.pctl-new` (check: `npm test`)
  - [ ] a test fails if the current version is missing from `templates/history.json` (check: `npm test`)
  - [ ] trial on a copy of one adopter repository recorded in the notes, without naming it (check: review)

## Notes
