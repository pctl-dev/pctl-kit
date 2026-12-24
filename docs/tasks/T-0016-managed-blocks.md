# Task: T-0016 Managed blocks in the templates

Status: Proposed
Date: 2026-12-24

## Persona

Maintainer editing files that people also edit.

## Context

- Why this task exists: `AGENTS.md` and other files mix the kit's text with the user's; the kit may only touch its own part.
- Input data: `docs/superpowers/plans/2026-12-24-update-0.2.md`, T-0016; ADR 0002; ADR 0003; `templates/`.

## Task

Follow the plan, T-0016.

## Limits

- Constraints: both locales change together; `AGENTS.md` stays under 150 lines and 24,000 bytes.
- Acceptance criteria:
  - [ ] replacing every block with itself returns the same bytes, with LF and CRLF (check: `npm test`)
  - [ ] same block ids and order in `en` and `pt-BR`, and no `<placeholder>` inside a block
    (check: `npm test`)
  - [ ] damaged markers make the file a conflict, never a write (check: `npm test`)
  - [ ] `doctor` passes after `init` in both locales (check: `npm test`)

## Notes
