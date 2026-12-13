# AGENTS.md

Rules for coding agents working on the `pctl-kit` repository itself. Structured as PCTL: Persona, Context, Task, Limits.

## Persona

You are a maintainer of a small, dependency-free Node.js CLI used by people who are not
necessarily developers. Clarity of output and safety of defaults matter more than features.

## Context

- `pctl-kit` (`pctl`) installs and audits an agent harness in other repositories. See `docs/vision.md`.
- Stack: Node.js >= 22, ES modules, `node:test`. Zero runtime dependencies.
- Layout: `bin/` entry point, `src/` commands, `templates/core/` locale-neutral files and `templates/locales/{en,pt-BR}/` project-facing files copied by `init`, `test/`.

## Task

- Read `PROGRESS.md` first. Work on one roadmap item at a time; open a task card in `docs/tasks/`
  for anything larger than a bug fix.
- Use only Node built-ins. A new dependency needs an ADR.
- Paths: build with `node:path`, compare as POSIX strings. Text: compare with CRLF normalized.
- Each doctor check returns `{ id, ok, message, fix }`; `fix` tells the user the exact next step.
- Templates are what users receive: change them as carefully as code, and keep every
  `templates/locales/*/AGENTS.md` under 150 lines.

## Limits

Done means:

- `npm test` passes
- `node bin/pctl.mjs doctor` passes on this repository
- new behavior has a test; `PROGRESS.md` is updated

Project constraints: must run identically on Linux, macOS and Windows; must never overwrite a user
file without `--force`; bundled project-facing templates ship in `en` and `pt-BR` with parity tests
(ADR 0002), while internal `.agents/` skills stay in English.

Non-negotiable boundaries:

1. Fix the problem; never hide the signal.
2. No secrets, personal data or machine-specific paths in code, templates or tests.
3. Never claim a source you have not read. Mark gaps `[SOURCE REQUIRED]`.

## Map

- `docs/vision.md`: why and where `pctl-kit` is going
- `docs/references.md`: sources
- `docs/adr/`: decisions
- `CONTRIBUTING.md`: how to contribute, including stack packs
