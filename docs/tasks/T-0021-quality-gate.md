# Task: T-0021 Quality gate: coverage, package, linter and mutation

Status: In progress
Date: 2026-12-24

## Persona

Maintainer with a QA background who wants tools, not promises, to stop a defect.

## Context

- Why this task exists: the suite was green while four of seven defects injected into T-0011 went unnoticed.
- Input data: ADR 0011; `.github/workflows/ci.yml`; `.github/rulesets/main.json`.

## Task

1. Kill the survivors that matter first: one test per entry of `REQUIRED_IGNORES` (each one missing makes
   `doctor` fail and name it), and the exact limits of 150 lines and 24,000 bytes.
2. Cover what the CLI tests skip: the `sync` command and the interactive wizard called through `run`.
3. Add minimum coverage to one CI combination, and the package smoke test on the three systems.
4. Add the linter job; fix what it reports instead of switching rules off.
5. Add the weekly mutation workflow and record the first score in the notes.
6. Maintainer step: switch on secret scanning, push protection and code scanning, and update the ruleset.

## Limits

- Constraints: `npm test` needs no install; the pull-request gate does not get noticeably slower than today.
- Acceptance criteria:
  - [ ] removing any entry of `REQUIRED_IGNORES` fails a test (check: `npm test` on a mutated copy)
  - [ ] a change that lowers coverage below the minimum fails CI (check: throwaway pull request, as in T-0008)
  - [ ] the packed file installs and passes `init` and `doctor` on Linux, macOS and Windows (check: CI job)
  - [ ] mutation score of `src/` recorded (check: workflow run linked in the notes)
  - [ ] ruleset and `ci.yml` list the same checks (check: `npm test`)

## Notes

Baseline of 2026-12-24 in ADR 0011. On that day the GitHub API reported secret scanning, push protection
and Dependabot security updates as disabled and code scanning as not configured.

Implemented on 2026-12-24. Coverage of `src/` and `scripts/release-check.mjs`: 98.9% lines, 92.6% branches
(minimum 95 and 85). Node measures only files that a test loads, so a test loads all of `src/`: without it,
the independent review removed the largest test file and the minimum still passed. The new checks are steps of the matrix jobs, so the ruleset does not change. The
mutation tool is in `tools/mutation/`, apart from the root (ADR 0011).

First full mutation score, on a local copy: 61.2% of 1,861 mutants, although the tests ran 98% of the lines.
`config.mjs` went from 69.9% to 98.6% and `init.mjs` from 63.5% to 90.0% with new tests, which also found
a defect (`$` in preferences). Lowest and still open: `prompt.mjs` 34.6% and `detect.mjs` 42.4%;
`i18n.mjs` (38.2%) is measured without its own tests, which read the source as text.

Step 6, same day: with the maintainer's approval, secret scanning, push protection and code scanning
(CodeQL default setup) were switched on, and the GitHub API confirmed it. Secret scanning alerts right
after: 0.
