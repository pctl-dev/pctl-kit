# Task: T-0010 Verify Claude Code permission rules in the template

Status: Proposed
Date: 2026-12-17

## Persona

Maintainer who treats a safety rail that does not match anything as worse than none, because it
looks protected.

## Context

- Why this task exists: `templates/core/.claude/settings.json` denies `Read(./.env)`,
  `Read(./**/*.pem)`, `Bash(git push --force *)` and similar, and asks before `Bash(git push *)`. The
  pattern syntax has not been checked against the current Claude Code documentation, and the
  `deny-secret-reads` doctor check only looks for the text `Read(./.env)`.
- Input data: the template; `src/doctor.mjs` (`checkSecretReads`); Claude Code settings and
  permissions documentation [SOURCE REQUIRED: read before changing].

## Task

1. Read the permissions documentation and record, for each rule in the template, whether its syntax
   matches what is intended (relative paths, globs, Bash prefix matching).
2. Confirm by experiment in a scratch project: each deny rule blocks, each ask rule asks.
3. Fix the template and, if needed, the doctor check, so that it verifies the rules the template
   relies on.

## Limits

- Constraints: no real secrets in the scratch project; the template change is noted in `CHANGELOG.md`
  with upgrade notes.
- Acceptance criteria:
  - [ ] every rule cited against the documentation in the card notes (check: review)
  - [ ] experiment result recorded in the card notes (check: review)
  - [ ] `npm test` and `node bin/pctl.mjs doctor` pass (check: those commands)
- Blocks T-0007.

## Notes
