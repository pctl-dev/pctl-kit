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

No install step: the kit has no dependencies. CI also runs these on each pull request:

```sh
npm run coverage   # fails below the minimum in package.json
npm run smoke      # packs, installs and uses the package
npm ci --ignore-scripts && npm run lint
```

Mutation testing runs every week and by hand before a release (`.github/workflows/mutation.yml`): it
changes the code in small ways and checks that a test fails. See
[ADR 0011](docs/adr/0011-quality-strategy.md).

## Ground rules

- Read `AGENTS.md`. It applies to people as much as to agents.
- One change per pull request, with a test when behavior changes.
- No new runtime dependency without an ADR (`docs/adr/`).
- A change in `src/` or `templates/` needs a `qa-reviewer` verdict from a session that did not write it
  (ADR 0011). A person merges.
- Everything must work on Linux, macOS and Windows.
- Cite sources for any claim about how a tool or framework behaves.
- If your change alters what `pctl init` installs in other repositories, add an entry under
  `Unreleased` in `CHANGELOG.md` with **Upgrade notes**: what users who already installed the
  harness must do.

## How a release is made

1. Run the `mutation` workflow; its score must not be lower than in the last release. Then a release pull
   request moves the `Unreleased` entries in `CHANGELOG.md` under the new version and
   date, and sets the same version in `package.json`. `npm test` fails if the entry or its upgrade
   notes are missing.
2. After it is merged, the maintainer tags the resulting commit on `main` `v<version>` and pushes the
   tag.
3. `.github/workflows/release.yml` runs the tests, checks the tag, and waits for the maintainer's
   approval in the `npm-publish` environment. It then publishes through npm trusted publishing, with
   provenance and no stored token.

## How main is protected

Every change reaches `main` through a pull request, including the maintainer's own and, from 0.3,
the ones `pctl loop` opens. The ruleset lives in `.github/rulesets/main.json` and applies to the
default branch:

- **Require a pull request before merging**, with 0 required approvals while there is one
  maintainer; raise it to 1 and require code owner review when a second maintainer joins. Merge
  methods: merge commit or rebase, not squash, so each task card keeps its own commit and
  `PCTL-Task` trailer.
- **Require status checks to pass**: the seven `test (<os>, <node>)` jobs that `ci.yml` runs for a pull
  request (macOS only with Node 24; a release tag runs all nine), reported by the GitHub Actions app
  (`integration_id` 15368, as seen on this repository's check runs), with the branch up to date.
  `test/repository.test.mjs` fails if the list and the CI matrix drift apart.
- **Block force pushes** and **Restrict deletions**.
- Bypass: organization admins, for pull requests only, so even the maintainer cannot push to
  `main` directly. A merge that bypasses a failing check is an emergency measure and is logged in
  `PROGRESS.md` with the reason.

`.github/CODEOWNERS` names the maintainer as owner of every path. Tags are not covered by this
ruleset, so the release flow above is unchanged; `release.yml` still refuses a tag whose commit is
not on `main`.

To apply or update the ruleset (repository admin):

```sh
gh api -X POST repos/pctl-dev/pctl-kit/rulesets --input .github/rulesets/main.json
```

To change an existing ruleset, use `-X PUT` on `repos/pctl-dev/pctl-kit/rulesets/<id>`; the id is
listed by `gh api repos/pctl-dev/pctl-kit/rulesets`.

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
