# Task: T-0011 Doctor checks return message keys, not English text

Status: Done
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
  - [x] no regular expression parses a check message in `src/doctor.mjs` (check: review)
  - [x] catalog parity test for check keys (check: `npm test`)
  - [x] `pctl doctor --json` output unchanged on this repository (check: compare before and after)
- Prerequisite for 0.2 (`kit-version` and manifest checks).

## Notes

### Outcome (2026-12-24)

- Checks return catalog keys; `runDoctor(root, locale = "en")` renders them. `formatReport` now
  formats results already rendered in the same locale instead of translating English ones.
- `failures(results)` leaves warnings out; the exit code, the summary and the closing note of `init`
  use it. No check emits a warning yet: the first will be `kit-version` (0.2).
- The key test reads `src/doctor.mjs` and needs whole string literals; it rejects keys built by
  concatenation or template strings.
- Compared with 0.1.0 in five projects (empty, complete, two broken ones, no `pctl.json`): `--json`,
  `en` and `pt-BR` text identical. Removing a `pt-BR` key, or naming one that does not exist, fails
  the tests.
- Not covered: the details inside `{problems}` and `{errors}` come from `src/sync.mjs` and
  `src/config.mjs` in English, as before. T-0012 left this item here, together with failed checks that
  read like descriptions (for example "PROGRESS.md: what was done and what comes next"). Both change
  text, which this card's limits exclude; they are listed under "Next" in `PROGRESS.md`.
- Review (2026-12-24, by the agent session that committed the change, after reading `qa-reviewer`):
  output compared again with 0.1.0 in 13 projects, two system locales, text and `--json` (52 runs), no
  difference. Of seven mutations, four passed the tests: `level` dropped from the result, `{file}`
  left in a fix, warnings counted in the exit code, and `doctor` ignoring the locale. Tests added; all
  seven now fail.
- Independent `qa-reviewer` session (2026-12-24): approved, no high or medium risk. It ran 336
  comparisons with 0.1.0 (56 projects) and 21 mutations, of which two survived. Its four low risks were
  fixed: a check without `fixKey` broke `doctor` only on the day it failed (test added); warnings in
  the closing note of `init` had no test; `AGENTS.md` described the old internal shape; the
  `PROGRESS.md` row was out of date.
