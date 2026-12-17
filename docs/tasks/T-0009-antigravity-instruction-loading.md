# Task: T-0009 Verify how Antigravity loads project instructions

Status: Proposed
Date: 2026-12-17

## Persona

Maintainer who ships Antigravity as a first-class target and must not ship a file it ignores.

## Context

- Why this task exists: the `GEMINI.md` template holds only `@AGENTS.md` plus notes, and the doctor
  check `import-gemini.md` passes as soon as that line is present. There are practical reports that
  `agy` on Windows does not resolve `@` imports in `GEMINI.md`. If that holds for project files, an
  Antigravity user gets no rules and a green `doctor`.
- Input data: `templates/locales/{en,pt-BR}/GEMINI.md`; `src/doctor.mjs` (`checkImports`);
  Antigravity documentation on instruction files, imports and `AGENTS.md` support
  [SOURCE REQUIRED: read before deciding].

## Task

1. Read the official documentation: which files `agy` reads, whether it reads `AGENTS.md` natively,
   whether `@` imports are resolved, and whether this differs by OS.
2. Confirm by experiment on Windows and one of Linux or macOS: a project whose `AGENTS.md` holds a
   unique rule, asked in a fresh `agy` session whether it knows the rule.
3. Fix according to what is found: keep the import, rely on native `AGENTS.md` reading, or have
   `init` and `sync` write the rules where `agy` reads them. Record the choice in an ADR if the
   template or `sync` changes.
4. Make the doctor check test the mechanism that actually works, not the presence of a line.

## Limits

- Constraints: both locales; no symlinks or hard links in the repository (vision, principle 2).
- Acceptance criteria:
  - [ ] documentation read and cited in the card notes (check: review)
  - [ ] experiment result recorded per OS in the card notes (check: review)
  - [ ] doctor fails on a project where `agy` would not load the rules (check: `npm test`)
- Blocks T-0007: the first release must not ship an Antigravity setup that is known to be unverified.

## Notes
