# Contributing to pctl-kit

Thank you for helping. pctl-kit is small on purpose; the bar for new code is that it makes agents
measurably better or setup measurably easier.

## Getting started

```sh
git clone https://github.com/pctl-dev/pctl-kit.git
cd pctl-kit
npm test
node bin/pctl.mjs doctor
```

No install step: there are no dependencies.

## Ground rules

- Read `AGENTS.md`. It applies to people as much as to agents.
- One change per pull request, with a test when behavior changes.
- No new runtime dependency without an ADR (`docs/adr/`).
- Everything must work on Linux, macOS and Windows.
- Cite sources for any claim about how a tool or framework behaves.

## Loop adapters (coming in 0.3)

`pctl loop` will ship adapters for Claude Code and Antigravity. Adapters for other agents (Codex,
Cursor, Copilot and others) are open for contributors. The adapter contract (`probe()`, `run()`,
`parse()`) and the probe an adapter must pass will be documented here with the 0.3 release; see
`docs/adr/0004-verified-loop.md` for the design.

## Stack packs (planned after 0.4)

A stack pack teaches the harness one technology. It will contain:

- the quality-gate command (format, lint, type check, tests)
- a guide for `docs/guides/<stack>.md` with the rules agents most often get wrong
- permissions agents may use without asking
- doctor checks specific to the stack
- the versions it was written against and the URLs of its sources

The easiest way to write one is to run the `adapt-harness` skill in a real project of that stack
and export the approved result.

## Reporting problems

Open an issue with the command you ran, what you expected and what happened. For security issues,
see `SECURITY.md` once it exists, or open an issue asking for a private contact.
