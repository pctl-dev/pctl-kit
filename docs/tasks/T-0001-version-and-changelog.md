# Task: T-0001 Version 0.1.0 and CHANGELOG with enforced upgrade notes

Status: Done
Date: 2026-12-17

## Persona

Maintainer of a CLI used by people who are not necessarily developers.

## Context

- Why this task exists: 0.1.0 is the first published version, and repositories that installed the
  harness need to know what changes for them in every release (spec, section 4).
- Input data: `docs/superpowers/plans/2026-12-17-release-0.1.x.md` (T-0001), `PROGRESS.md` log,
  Keep a Changelog 1.1.0 (https://keepachangelog.com/en/1.1.0/, read 2026-12-17).

## Task

Follow the plan, T-0001: tests first in `test/release.test.mjs`, then `scripts/release-check.mjs`,
then `package.json` 0.1.0 and `CHANGELOG.md`.

## Limits

- Constraints: built-ins only; no network; `scripts/` stays out of the published `files`.
- Acceptance criteria:
  - [x] `checkChangelog` and `checkTag` behave as listed in the plan (check: `npm test`)
  - [x] the repository's `CHANGELOG.md` has a `0.1.0` entry with "Upgrade notes" (check: `npm test`)
  - [x] `node scripts/release-check.mjs v0.1.0` exits 0 (check: that command)
  - [x] `node bin/pctl.mjs doctor` passes (check: that command)

## Notes

- Keep a Changelog does not define an "Upgrade notes" subsection; `CHANGELOG.md` declares it as
  this project's addition, and `scripts/release-check.mjs` enforces it.
- The 0.1.0 date is the day the entry was written. If the publication (T-0007) happens on another
  day, update the date in the same pull request that prepares the release.
- Verified: `npm test` (67 passed); `node scripts/release-check.mjs v0.1.0` exits 0 and `v0.1.1`
  exits 1 with a fix; `node bin/pctl.mjs doctor` passes.
