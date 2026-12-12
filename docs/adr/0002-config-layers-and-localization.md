# 0002: Configuration layers and hybrid localization

Status: Accepted
Date: 2026-12-12

## Context

Installing `pctto` into non-English repositories (such as Brazilian Portuguese projects) produced
mixed-language files because every template shipped in English only. At the same time, projects
needed a structured way to configure separated language roles (agent chat, project documentation,
and code/commits), active coding agents, shared project preferences, and personal/machine
environment details (OS, shell, personal chat language) without violating ADR 0001 (zero runtime
dependencies) or leaking machine-specific state into Git.

## Options considered

1. Keep all templates strictly in English and rely only on prose instructions: zero template
   duplication, but non-English repositories immediately receive mixed-language files before an
   agent even runs.
2. Add YAML/TOML parsers and translate every internal `.agents/` skill into every language:
   familiar syntax, but adds runtime dependencies (violating ADR 0001) and multiplies skill
   maintenance across N languages, complicating future `pctto update` (Roadmap 0.2).
3. Two JSON configuration layers (`pctto.json` committed for shared project settings;
   `pctto.local.json` git-ignored for local OS/shell and personal overrides) plus hybrid
   localization: bundled `en` and `pt-BR` project-facing templates kept in parity by automated
   tests, canonical English `.agents/` skills that read both config files, and `adapt-harness`
   fallback localization for any other BCP 47 language.

## Decision

Option 3.

- `pctto.json` (`schemaVersion: 1`) stores shared `language` (`communication`, `docs`, `code`),
  `agents`, and compact `preferences`.
- `pctto.local.json` (enforced in `.gitignore` alongside `CLAUDE.local.md` by `pctto doctor`)
  stores detected local `environment` (`os`, `shell`), optional personal `language.communication`,
  and personal workflow notes.
- This updates the repository constraint in `AGENTS.md` from "every template is in English" to
  "bundled project-facing templates ship in `en` and `pt-BR` with parity tests; internal `.agents/`
  skills remain in English".

## Consequences

- `en` and `pt-BR` repositories receive consistent, single-language files from day zero, while any
  other BCP 47 language is supported through `adapt-harness`.
- Every change to a project-facing template must be applied to both `templates/locales/en/` and
  `templates/locales/pt-BR/`; `test/templates.test.mjs` enforces structural parity and the 150-line
  `AGENTS.md` limit.
- `schemaVersion: 1` prepares a clean migration path for `pctto update` (Roadmap 0.2).
