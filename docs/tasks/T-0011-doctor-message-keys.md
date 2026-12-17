# Task: T-0011 Doctor checks return message keys, not English text

Status: Proposed
Date: 2026-12-17

## Persona

Maintainer preparing `doctor` for many new checks (0.2 to 0.4) in two languages.

## Context

- Why this task exists: `localizeCheckResult` in `src/doctor.mjs` translates by parsing the English
  message with regular expressions. Each new check, and the `level` field from ADR 0007, adds another
  parser that breaks silently when the English text changes.
- Input data: `src/doctor.mjs`, `src/i18n.mjs`, `test/i18n.test.mjs`, ADR 0007.

## Task

1. Each check returns `{ id, ok, level?, key, params, fixKey, fixParams }` internally; `message` and
   `fix` are rendered from the catalog for the chosen locale.
2. Keep the public result shape `{ id, ok, message, fix, level? }` for `--json` and for callers of
   `runDoctor`, so nothing outside changes.
3. Add `level` support and a warning label in `en` and `pt-BR` (ADR 0007).
4. A test fails when a check key is missing from any bundled locale.

## Limits

- Constraints: no behaviour change for existing checks; `--json` output identical except for the
  optional `level`.
- Acceptance criteria:
  - [ ] no regular expression parses a check message in `src/doctor.mjs` (check: review)
  - [ ] catalog parity test for check keys (check: `npm test`)
  - [ ] `pctl doctor --json` output unchanged on this repository (check: compare before and after)
- Prerequisite for 0.2 (`kit-version` and manifest checks).

## Notes
