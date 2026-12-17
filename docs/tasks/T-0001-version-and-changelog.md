# Task: T-0001 Version 0.1.0 and CHANGELOG with enforced upgrade notes

Status: Proposed
Date: 2026-12-17

## Persona

Maintainer of a CLI used by people who are not necessarily developers.

## Context

- Why this task exists: 0.1.0 is the first published version, and repositories that installed the
  harness need to know what changes for them in every release (spec, section 4).
- Input data: `docs/superpowers/plans/2026-12-17-release-0.1.x.md` (T-0001), `PROGRESS.md` log,
  Keep a Changelog 1.1.0 [SOURCE REQUIRED: read before writing].

## Task

Follow the plan, T-0001: tests first in `test/release.test.mjs`, then `scripts/release-check.mjs`,
then `package.json` 0.1.0 and `CHANGELOG.md`.

## Limits

- Constraints: built-ins only; no network; `scripts/` stays out of the published `files`.
- Acceptance criteria:
  - [ ] `checkChangelog` and `checkTag` behave as listed in the plan (check: `npm test`)
  - [ ] the repository's `CHANGELOG.md` has a `0.1.0` entry with "Upgrade notes" (check: `npm test`)
  - [ ] `node scripts/release-check.mjs v0.1.0` exits 0 (check: that command)
  - [ ] `node bin/pctl.mjs doctor` passes (check: that command)

## Notes
