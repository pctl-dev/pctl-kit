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
- If your change alters what `pctl init` installs in other repositories, add an entry under
  `Unreleased` in `CHANGELOG.md` with **Upgrade notes**: what users who already installed the
  harness must do.

## How a release is made

1. A release pull request moves the `Unreleased` entries in `CHANGELOG.md` under the new version and
   date, and sets the same version in `package.json`. `npm test` fails if the entry or its upgrade
   notes are missing.
2. After it is merged, the maintainer tags the merge commit `v<version>` and pushes the tag.
3. `.github/workflows/release.yml` runs the tests, checks the tag, and waits for the maintainer's
   approval in the `npm-publish` environment. It then publishes through npm trusted publishing, with
   provenance and no stored token.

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

Open an issue with the command you ran, what you expected and what happened. Security issues are
never reported in public: follow [SECURITY.md](SECURITY.md).
