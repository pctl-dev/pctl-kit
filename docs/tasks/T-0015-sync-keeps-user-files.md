# Task: T-0015 `sync` keeps what it did not create

Status: Proposed
Date: 2026-12-24

## Persona

Maintainer fixing a loss of user work.

## Context

- Why this task exists: `pctl sync` deletes skills and subagents the user created in `.claude/`, without a message, and
  `update` will run it.
- Input data: `docs/superpowers/plans/2026-12-24-update-0.2.md`, T-0015; ADR 0010; `src/sync.mjs`.

## Task

Follow the plan, T-0015.

## Limits

- Constraints: the failing test comes first; `.agents/` stays the only place where the kit's skills are edited.
- Acceptance criteria:
  - [ ] a skill of the user in `.claude/skills/mine/` survives `sync`, with and without a manifest
    (check: `npm test`)
  - [ ] `sync` still removes an unchanged copy whose source is gone (check: `npm test`)
  - [ ] no message says that `sync` deletes the user's files (check: review, both locales)

## Notes

Reproduced on 2026-12-24 with the current `main`: `init`, create `.claude/skills/mine/SKILL.md`, `sync`;
the folder `mine` is gone.
