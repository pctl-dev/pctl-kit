# Task: T-0024 Threat model and abuse tests of the CLI

Status: Proposed
Date: 2026-12-24

## Persona

Security tester authorized by the maintainer, working only on this repository.

## Context

- Why this task exists: `pctl` runs inside repositories that other people wrote, and from 0.2 it also updates them and uses the
  network. Its protections were added case by case, without a model.
- Input data: ADR 0005; ADR 0011; `SECURITY.md`; OWASP Top 10 for Agentic Applications 2026 (to be read).

## Task

1. Write `docs/threat-model.md`: what is protected, who may attack (a cloned repository, a package, an answer
   from the network, text an agent reads), entry points, controls and accepted risks.
2. For each entry point, an abuse test that fails without its control.
3. Repeat before each minor release, by a session that did not write the code, together with T-0017 and
   T-0019 for 0.2 and with the loop for 0.3.
4. Guide for installed projects, in both locales: security tests only with written permission from the owner
   of the system, with scope and dates; which kinds of tool to use on each change and which before a release.

## Limits

- Constraints: only this repository and disposable folders are attacked. A weakness in a published version is reported
  privately (`SECURITY.md`) and appears here only after the fix is released.
- Acceptance criteria:
  - [ ] every entry point of the threat model has at least one abuse test or an accepted risk with a reason
    (check: review)
  - [ ] abuse tests run on Linux, macOS and Windows (check: CI)
  - [ ] the independent session records its verdict in the notes (check: review)

## Notes

Planned for 0.2, before the release. The loop part belongs to 0.3.
