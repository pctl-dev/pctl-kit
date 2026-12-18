# Task: T-0002 SECURITY.md

Status: Done
Date: 2026-12-17

## Persona

Maintainer responsible for how vulnerabilities in the CLI and its templates are reported and fixed.

## Context

- Why this task exists: `CONTRIBUTING.md` points to a `SECURITY.md` that does not exist; a published
  package needs a private reporting channel.
- Input data: plan T-0002; GitHub documentation on private vulnerability reporting
  (read 2026-12-17: https://docs.github.com/en/code-security/security-advisories/working-with-repository-security-advisories/configuring-private-vulnerability-reporting-for-a-repository, https://docs.github.com/en/code-security/getting-started/adding-a-security-policy-to-your-repository).

## Task

Write `SECURITY.md` as listed in the plan and point `CONTRIBUTING.md` to it.

## Limits

- Constraints: no personal e-mail address; reports go through GitHub security advisories.
- Acceptance criteria:
  - [x] `SECURITY.md` states supported versions, private reporting, expected response and scope
    (check: review in the pull request)
  - [x] `CONTRIBUTING.md` links `SECURITY.md` (check: `git grep -n "SECURITY.md" CONTRIBUTING.md`)
  - [x] maintainer enabled private vulnerability reporting (check: repository Security tab shows
    "Report a vulnerability")

## Notes

- To enable (maintainer): repository Settings, "Security and quality", "Advanced Security",
  "Private vulnerability reporting", Enable. Reporters then see "Report a vulnerability".
- The docs read do not give a direct URL for the report form, so `SECURITY.md` points to the
  Security tab instead of a guessed link.
- Enabled on 2026-12-18; `gh api repos/pctl-dev/pctl-kit/private-vulnerability-reporting` returns
  `{"enabled":true}`.
