# pctl-kit

Harness engineering kit for AI coding agents. One command gives any repository the instructions,
skills, quality gates and safety rails that make Claude Code, Codex, Antigravity and other agents
work well, and keeps them in step as the project grows.

> Status: 0.1.x, the first releases on npm. Interfaces may still change between minor versions;
> [CHANGELOG.md](CHANGELOG.md) says what changes and how to upgrade. Feedback and contributions are
> welcome.

## Quick start

New to coding agents or to the terminal? Follow the step-by-step guide:
[Getting started](docs/getting-started.md) |
[Primeiros passos (Português)](docs/getting-started.pt-BR.md).

```sh
npx pctl-kit init      # set up the harness in the current project
npx pctl-kit doctor    # check it
```

Installing globally (`npm install -g pctl-kit`) also exposes the short `pctl` command (`pctl init`, `pctl doctor`, `pctl sync`, `pctl detect`).

Then open your agent and send it the sentence that `init` prints at the end, which starts the
`adapt-harness` skill. It reads your stack, checks the
official documentation and proposes the quality gate, rules and permissions for you to approve.
Lost at any point? Ask your agent for `help`: it tells you where the work stands and what to do next.

## Commands

| Command | What it does |
| ------- | ------------ |
| `pctl init [dir] [options]` | Sets up the harness with an interactive wizard (or `--yes`, `--lang`, `--comm-lang`, `--docs-lang`, `--code-lang`, `--agents`, `--force`); keeps existing files unless `--force` |
| `pctl doctor [dir] [--json]` | Audits the harness (`pctl.json`, `.gitignore`, `AGENTS.md`, skills sync); exits 1 on failure, so it fits CI |
| `pctl sync [dir] [--verify]` | Copies `.agents/` skills to each configured agent folder, or verifies the copies |
| `pctl detect [dir]` | Lists detected stacks, agents, project language and local OS/shell environment |

## Configuration

`pctl init` creates two JSON files:

- `pctl.json` (committed): shared project settings (`language.communication`, `language.docs`, `language.code`, `agents`, and short `preferences`).
- `pctl.local.json` (git-ignored): personal and machine-specific settings (`environment.os`, `environment.shell`, optional personal `language.communication` override, and personal workflow notes).

Project-facing templates ship natively in `en` and `pt-BR`; any other BCP 47 language is stored in `pctl.json` and localized by the `adapt-harness` skill on first run.

## Why "PCTL"

**P**ersona, **C**ontext, **T**ask, **L**imits (in Portuguese: **P**ersona, **C**ontexto, **T**arefa, **L**imites): the four pillars of a clear, predictable instruction to an agent. See [docs/vision.md](docs/vision.md) for the full rationale and roadmap.

## Requirements

Node.js 22 or later. No other dependencies. Works on Linux, macOS and Windows.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Stack packs for your favorite framework are the most
valuable contribution. Security issues: [SECURITY.md](SECURITY.md). People and ideas behind the
project: [CREDITS.md](CREDITS.md).

## License

[MIT](LICENSE)
