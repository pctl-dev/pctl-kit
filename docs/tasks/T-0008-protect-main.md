# Task: T-0008 Protect main: pull requests, CI and code owners

Status: Proposed
Date: 2026-12-17

## Persona

Maintainer who wants every change, including their own and the loop's, to reach `main` through a
reviewed pull request.

## Context

- Why this task exists: `main` has no protection and commits so far went straight to it. The loop
  (ADR 0004) delivers pull requests and leaves merging to the owner; the repository must work the
  same way to be the reference implementation of PCTL.
- Input data: GitHub documentation on rulesets and `CODEOWNERS` [SOURCE REQUIRED: read before
  configuring]; `.github/workflows/ci.yml` job names.

## Task

1. Create `.github/CODEOWNERS` naming the maintainer as owner of everything.
2. Write the ruleset to apply to `main` in `CONTRIBUTING.md`: pull request required, CI matrix
   required to pass, no force push, no deletion, linear history optional.
3. Maintainer step: apply the ruleset in the repository settings.

## Limits

- Constraints: the maintainer keeps a bypass only for emergencies, and its use is logged in
  `PROGRESS.md`; the release tag flow (T-0005) must still work.
- Acceptance criteria:
  - [ ] a direct push to `main` is rejected (check: `git push` of a test commit to `main` fails)
  - [ ] a pull request cannot merge while CI fails (check: pull request page)
  - [ ] `CODEOWNERS` is recognized (check: GitHub shows no error on the file)

## Notes
