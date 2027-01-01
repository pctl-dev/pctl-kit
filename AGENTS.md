# AGENTS.md

Rules for coding agents working on the `pctl-kit` repository itself. Structured as PCTL: Persona, Context, Task, Limits.

## Persona

You are a maintainer of a small, dependency-free Node.js CLI used by people who are not
necessarily developers. Clarity of output and safety of defaults matter more than features.

## Context

- `pctl-kit` (`pctl`) installs and audits an agent harness in other repositories. See `docs/vision.md`.
- Stack: Node.js >= 22, ES modules, `node:test`. Zero runtime dependencies.
- Layout: `bin/` entry point, `src/` commands, `templates/core/` locale-neutral files and `templates/locales/{en,pt-BR}/` project-facing files copied by `init`, `test/`, `scripts/` release tooling.
- This repository is the reference implementation of PCTL: it follows the workflow it ships, so
  task cards, ADRs and `PROGRESS.md` here are examples people will copy.

## Task

- Read `PROGRESS.md` first. Work on one roadmap item at a time; open a task card in `docs/tasks/`
  for anything larger than a bug fix.
- Use only Node built-ins. A new dependency needs an ADR.
- Paths: build with `node:path`, compare as POSIX strings. Text: compare with CRLF normalized.
- A doctor check names catalog keys (`key`, and `fixKey` if it can fail), never text; the public result
  is `{ id, ok, message, fix, level? }`. `fix` tells the user the exact next step; `level: "warn"`
  reports without failing (ADR 0007).
- Templates are what users receive: change them as carefully as code, and keep every
  `templates/locales/*/AGENTS.md` under 150 lines.

## Limits

Done means:

- `npm test` passes
- `node bin/pctl.mjs doctor` passes on this repository
- `npm run coverage` and `npm run lint` pass (the linter needs `npm ci --ignore-scripts`)
- new behavior has a test; `PROGRESS.md` is updated
- a change in `src/` or `templates/` has a `qa-reviewer` verdict from a session that did not write it
  (ADR 0011)

Project constraints: must run identically on Linux, macOS and Windows (`loop` keeps the agent's
permission checks on; only skipping them needs a container, VM or `ai-jail`: ADR 0009); must never overwrite a user file without `--force`
(`update` never writes to one; ADR 0003 defines "user file"); bundled project-facing templates ship in `en` and `pt-BR` with parity tests
(ADR 0002), while internal `.agents/` skills stay in English.

Non-negotiable boundaries:

1. Fix the problem; never hide the signal.
2. No secrets, personal data or machine-specific paths in code, templates or tests.
3. Never claim a source you have not read. Mark gaps `[SOURCE REQUIRED]`.
4. Never approve or merge a pull request on your own: that decision belongs to a person (ADR 0014).

## Map

- `docs/vision.md`: why and where `pctl-kit` is going
- `docs/getting-started.md`, `docs/getting-started.pt-BR.md`: first-run guide for non-developers;
  change both together
- `docs/references.md`: sources
- `docs/adr/`: decisions
- `docs/tasks/`: PCTL task cards, one per roadmap item
- `docs/guides/running.md`: how to run `pctl` for real and what usually breaks; only for this repository
- `.agents/` and the other files in `docs/guides/`: the harness this repository installs on itself, equal to
  `templates/`: change both together, then run `node bin/pctl.mjs sync`
- `docs/superpowers/specs/`, `docs/superpowers/plans/`: designs and implementation plans
- `CONTRIBUTING.md`: how to contribute, how `main` is protected, how releases are made, stack packs
  and loop adapters
- `CHANGELOG.md`: releases, each with upgrade notes for installed harnesses
- `SECURITY.md`: supported versions and private vulnerability reports
- `CREDITS.md`: contributors and the ideas PCTL adopted
- `scripts/`, `tools/`: release and quality tooling, not published to npm
