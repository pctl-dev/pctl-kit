# Task: T-0005 Release workflow with trusted publishing

Status: Proposed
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
  - [ ] `node scripts/release-check.mjs v0.1.0` passes and `v0.1.1` fails with a fix
    (check: those commands)
  - [ ] CI still passes on the pull request (check: CI run)
  - [ ] the workflow runs end to end on `v0.1.0` and skips publishing (check: T-0007, step 3)

## Notes
