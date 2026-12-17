# Changelog

All notable changes to `pctl-kit` are recorded here. The format follows
[Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/) (while in 0.x, a minor version may break things).

One addition to that format: every release has an **Upgrade notes** subsection saying what changes
for repositories that already installed the harness, even when the answer is "None". A test
(`test/release.test.mjs`) and the release workflow refuse a release without it.

## [Unreleased]

## [0.1.0] - 2026-12-17

First release published on npm. Versions 0.0.1 and 0.0.2 were never published; their changes are
included here.

### Added

- `pctl init`: installs the harness, with an interactive wizard or flags (`--yes`, `--lang`,
  `--comm-lang`, `--docs-lang`, `--code-lang`, `--agents`, `--force`); never overwrites existing
  files without `--force`.
- `pctl doctor`: audits the harness (`AGENTS.md` size, imports, `.gitignore` secrets, line endings,
  skills sync, `pctl.json`); text or `--json`; exit code 1 on failure, for CI.
- `pctl sync`: copies `.agents/` skills to each configured agent folder; `--verify` checks the copies.
- `pctl detect`: lists stacks, agents, project language and local OS and shell.
- Two configuration layers: `pctl.json` (committed) and `pctl.local.json` (git-ignored).
- Project-facing templates in `en` and `pt-BR`, kept in parity by tests; skills `help`, `resume`,
  `new-task`, `log-progress`, `new-decision`, `adapt-harness`, `retrospective`; `qa-reviewer`
  subagent; security and accessibility guides.
- Release checks: `CHANGELOG.md` upgrade notes and tag version (`scripts/release-check.mjs`).

### Changed

- Node.js 22 or later is required (Node 20 reached end of life).
- Templates follow the four PCTL pillars: Persona, Context, Task, Limits.

### Upgrade notes

- First published release: there is nothing to upgrade from the registry.
- Repositories that copied the harness from the git repository before this release can check it
  with `npx pctl-kit doctor`. Automatic updates (`pctl update`, with `--adopt` for existing
  installs) arrive in 0.2.

[Unreleased]: https://github.com/pctl-dev/pctl-kit/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/pctl-dev/pctl-kit/releases/tag/v0.1.0
