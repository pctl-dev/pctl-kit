# Task: T-0005 Release workflow with trusted publishing

Status: Done
Date: 2026-12-17

## Persona

Maintainer who wants every release traceable to a tag and approved by a person.

## Context

- Why this task exists: after the manual first publish, releases come from tags through GitHub
  Actions with trusted publishing (OIDC) and automatic provenance.
- Input data: plan T-0005 and its verified facts; `.github/workflows/ci.yml`;
  https://docs.npmjs.com/trusted-publishers.

## Task

Add `workflow_call` to `ci.yml` and create `release.yml` as listed in the plan.

## Limits

- Constraints: actions pinned by SHA; `id-token: write` only on the publish job; publish only from
  the `npm-publish` environment; never publish a version that already exists.
- Acceptance criteria:
  - [x] `node scripts/release-check.mjs v0.1.0` passes and `v0.1.1` fails with a fix
    (check: those commands)
  - [x] CI still passes on the pull request (check: CI run)
  - [x] the workflow runs end to end on `v0.1.0` and skips publishing (check: T-0007, step 3)

## Notes

- Node 24 currently ships npm 11.21.3 (nodejs.org/dist/index.json, 2026-12-17), above the 11.5.1
  minimum; the workflow still checks the version and fails with a fix if it drops.
- Added beyond the plan: the tagged commit must be on `main` (reviewed through a pull request), and
  a `release` concurrency group prevents two publishes at once. `npm pack --dry-run` is logged
  before publishing.
- Maintainer configuration (T-0007): create the `npm-publish` environment with the maintainer as
  required reviewer and, if offered, restrict it to tags matching `v*`.
- 2026-12-18: all nine CI jobs passed on pull request #3. The `npm-publish` environment exists with
  the maintainer as required reviewer; it is not restricted to `v*` tags yet.
- YAML parsed with PyYAML; the workflow itself is exercised for the first time by the `v0.1.0` tag.
- 2026-12-30: the `v0.1.0` run was approved and passed; it found the version on npm and skipped the
  publish step (https://github.com/pctl-dev/pctl-kit/actions/runs/50966455220).
- 2026-12-31: the `v0.1.1` run published the package (https://github.com/pctl-dev/pctl-kit/actions/runs/52690331344).
  Its first attempt stopped before publishing: GitHub had no macOS machine for two of the test jobs.
  "Re-run failed jobs" was enough; the tag did not change.
