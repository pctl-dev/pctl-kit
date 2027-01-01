# Changelog

All notable changes to `pctl-kit` are recorded here. The format follows
[Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/) (while in 0.x, a minor version may break things).

One addition to that format: every release has an **Upgrade notes** subsection saying what changes
for repositories that already installed the harness, even when the answer is "None". A test
(`test/release.test.mjs`) and the release workflow refuse a release without it.

## [Unreleased]

### Added

- `doctor` warns when `pctl.json` lists agents and there is no `.agents/` folder; before, it said that the
  copies matched.
- Skill `verify-change`: run the real thing, try to break it and write the evidence in the card and the pull request.
  The task card has room for deviations and evidence.
- `adapt-harness` proposes `docs/guides/running.md`: how to start the project, how to use it and what usually breaks.
  `verify-change` follows it, and writes it when it is missing.
- `AGENTS.md` asks for code whose parts can be checked separately.

### Changed

- The `.claude/settings.json` template asks only before `git push` and `npm publish`. It no longer asks before
  `npm install`, `curl`, `wget` and `docker`; what is denied does not change (ADR 0014).
- `new-task` asks one question at a time, first the ones that change the design; `resume` goes on without asking when
  you asked it to continue, the card is clear and the tree is healthy; `retrospective` prefers a check over a sentence and also proposes what
  to remove. `AGENTS.md`: a small doubt in the middle of the work is recorded as an assumption and does not stop it;
  the agent never approves or merges a pull request on its own.

### Upgrade notes

- `init` keeps your `.claude/settings.json`. To get the new behaviour, remove the `npm install`, `npm i`, `curl`, `wget`,
  `docker` and `Invoke-*` lines from `permissions.ask`. Before that, know what you give up. In `auto` mode only the
  classifier of Claude Code then judges commands that run code from third parties, send data out or delete Docker data.
  In the default mode it keeps asking, unless you allowed a wider rule such as `Bash(npm *)`. Keep the lines if you
  prefer to confirm each one.
- `init` adds `verify-change`, but never changes files you already have, so the new texts of `AGENTS.md`, of
  `docs/tasks/_template.md` and of the skills `adapt-harness`, `help`, `new-task`, `resume` and `retrospective` do not arrive by themselves.
  To get them, run `npx pctl-kit@latest init` in an empty folder, compare and copy what you want: the skills go to
  `.agents/skills/`, and `npx pctl-kit sync` then updates the copies. In `AGENTS.md`, what changed is the list of
  skills, the rule about doubts, the line about code that can be checked in parts, the last item of "done", boundary 6
  and the line of the map about guides.
- If your project already went through `adapt-harness`, you do not need to repeat it to get `docs/guides/running.md`: the
  agent writes it the first time it uses `verify-change`.
- The new warning does not change the exit code. To get the skills and the reviewer, run
  `npx pctl-kit init`: it keeps your files. If `.claude/` has skills or subagents of your own, `doctor` then fails
  until you copy them to `.agents/`; do that before `sync`, which deletes what is not there.

## [0.1.1] - 2026-12-30

### Added

- `doctor` can report warnings: shown with their own label and fix, they do not change the exit code
  (ADR 0007). No check uses them yet.

### Security

- `init` never writes outside the project, with or without `--force`. In 0.1.0, running it in a repository
  prepared for that, with links or with file names containing `\`, could create or replace files elsewhere.
- `sync` changes nothing when `.claude` is a link: it would delete and write files in the folder it leads to.
- Links in `.agents/` are never followed or copied: one could bring a secret, or a file from outside the
  project, into a commit, or make `sync` delete the only copy of a skill. `sync` stops and names the link;
  `doctor` reports it.
- `sync` reads every file before it deletes a copy, so a file it cannot read no longer costs the copies.
- Control characters, invisible format characters and line breaks in names and messages that come from the
  project are replaced before they are shown: they could hide or forge lines of a report.

### Fixed

- `doctor` crashed when `AGENTS.md` was a folder, and several commands when a link led to itself.
- A mistyped option shows a short message instead of a stack trace.
- A preference with `$` followed by certain characters (for example `$$` or `$&`) reached `AGENTS.md`
  changed.

### Upgrade notes

- Use this version instead of 0.1.0, above all in repositories you did not write. Nothing changes in the
  files already installed.
- If a file of the harness is a link in your project (for example `CLAUDE.md` leading to `AGENTS.md`), `init`
  keeps the link, now also with `--force`.
- If `.agents/` has links, also to other places of the same project, put the real files there: `sync` stops
  and `doctor` fails until they are replaced. Links in `.claude/` that lead to `.agents/` are still accepted.
- `doctor` also fails now when `.agents`, `.agents/skills` or `.agents/agents` is a file, and when
  `.claude/skills` or `.claude/agents` has a broken link: remove it or put the real content there.
- If your preferences contain `$`, compare the preferences line of `AGENTS.md` with `pctl.json`.

## [0.1.0] - 2026-12-22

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
- `doctor` check `agents-md-bytes`: fails when `AGENTS.md` exceeds 24,000 bytes, the most
  Antigravity reads of a rule file (ADR 0008).
- Getting-started guide for people who do not program, in English and Brazilian Portuguese; `init`
  ends with its address and with a sentence to paste into the agent.

### Changed

- Node.js 22 or later is required (Node 20 reached end of life).
- Templates follow the four PCTL pillars: Persona, Context, Task, Limits.
- `.claude/settings.json` template: secret-read rules use `**/` patterns; force pushes are denied
  with `--force` or `-f` in any position, `--force-with-lease` and `+branch` (combined short
  flags such as `-fu` still ask); every rule has a PowerShell counterpart, because Bash rules do not
  cover Claude Code's PowerShell tool, and `curl`/`wget` also ask as `Invoke-WebRequest`,
  `Invoke-RestMethod`, `curl.exe` and `wget.exe`.
- `GEMINI.md` template: says that Antigravity reads `AGENTS.md` directly and that the `@AGENTS.md`
  line serves Gemini CLI.
- `doctor` check `deny-secret-reads` parses `.claude/settings.json`: it requires deny rules for
  both `.env` and `.env.*`, and fails with its own message when the file is not valid JSON.

- `init`, wizard and `doctor` messages in plain words, with correct Portuguese spelling. Every
  `doctor` fix gives the exact next step, as an `npx pctl-kit` command that works without a global
  install, and none recommends `--force`, which replaces every installed file.

### Fixed

- `pctl init` deleted skills and subagents the user already had in `.claude/skills/` and
  `.claude/agents/`. It now adds only what is missing; `--force` replaces the files of the kit and
  still deletes nothing. It does not write skills or subagents through a link, which could lead
  outside the project.

### Upgrade notes

- First published release: there is nothing to upgrade from the registry.
- Repositories that copied the harness from the git repository before this release can check it
  with `npx pctl-kit doctor`. Automatic updates (`pctl update`, with `--adopt` for existing
  installs) arrive in 0.2.
- Those repositories keep a passing `deny-secret-reads` check with the old `Read(./.env)` and
  `Read(./.env.*)` rules. To deny force pushes in any form and cover the PowerShell tool, copy the
  `deny` and `ask` lists from `templates/core/.claude/settings.json` into
  `.claude/settings.json`, keeping your own entries. These rules guard against mistakes; they are
  not a security boundary (ADR 0005).
- Scripts that compare the `message` or `fix` text of `doctor --json` must use `id` and `ok`
  instead: the text changed.
- `pctl sync` still replaces `.claude/skills/` and `.claude/agents/` with the content of `.agents/`.
  Copy your own skills to `.agents/` before running it.
- Running `pctl init` again no longer refreshes `.claude/` after an edit in `.agents/`: use `pctl sync`.
- `pctl doctor` may now fail on an `AGENTS.md` over 24,000 bytes even when it has fewer than 150
  lines: move detail into `docs/`.

[Unreleased]: https://github.com/pctl-dev/pctl-kit/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/pctl-dev/pctl-kit/releases/tag/v0.1.0
