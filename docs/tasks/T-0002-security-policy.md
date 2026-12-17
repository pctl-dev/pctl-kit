# Task: T-0002 SECURITY.md

Status: Proposed
Date: 2026-12-17

## Persona

Maintainer responsible for how vulnerabilities in the CLI and its templates are reported and fixed.

## Context

- Why this task exists: `CONTRIBUTING.md` points to a `SECURITY.md` that does not exist; a published
  package needs a private reporting channel.
- Input data: plan T-0002; GitHub documentation on private vulnerability reporting
  [SOURCE REQUIRED: read before writing].

## Task

Write `SECURITY.md` as listed in the plan and point `CONTRIBUTING.md` to it.

## Limits

- Constraints: no personal e-mail address; reports go through GitHub security advisories.
- Acceptance criteria:
  - [ ] `SECURITY.md` states supported versions, private reporting, expected response and scope
    (check: review in the pull request)
  - [ ] `CONTRIBUTING.md` links `SECURITY.md` (check: `git grep -n "SECURITY.md" CONTRIBUTING.md`)
  - [ ] maintainer enabled private vulnerability reporting (check: repository Security tab shows
    "Report a vulnerability")

## Notes
