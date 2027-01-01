# 0011: Quality strategy: sensors before autonomy

Status: Accepted
Date: 2026-12-24

## Context

`pctl-kit` is the reference implementation of PCTL, and from 0.3 an agent loop will change repositories,
this one included. A loop is only as good as what stops it. ISTQB CTFL v4.0.1 (section 1.3) sets the
limits: testing shows the presence of defects, not their absence, and exhaustive testing is impossible. The
goal is therefore not "no defects" but: **no known risk without a sensor, and a sensor for the sensors**.

Where the repository stands, by CTFL test level and type (sections 2.2.1 and 2.2.2), on 2026-12-24:

| Level or type | Today | Gap |
| --- | --- | --- |
| Component, component integration | 95 tests; `src` and `scripts` at 94.9% lines, 86.2% branches | no minimum enforced |
| System | CI runs `doctor` from `bin/` on nine combinations | the npm package is never installed and used |
| System integration | manual experiments with Claude Code and Antigravity | not repeated when they change |
| Acceptance | observation planned (T-0012) | not done |
| White-box | measured by hand | no mutation testing |
| Non-functional | portability | security scanning is off; time is not measured |
| Static testing | pull-request review | no linter |
| Independence (1.5.3) | `qa-reviewer` exists | optional; this repository does not have it installed |

Measured on 2026-12-24 in a scratch copy (macOS, Node 22.23.5):

- **Mutation testing** (StrykerJS 10.2.0, `doctor.mjs` and `sync.mjs`): 411 mutants, 81.0% killed, 81
  seconds. `doctor.mjs` has 100% line and branch coverage and an 80.6% score. Among the survivors: `.env`,
  `*.pem` or `*.key` can be removed from the entries `doctor` requires in `.gitignore` and no test fails; so
  can the limit of 150 lines be off by one. Coverage alone would never show this.
  `test/i18n.test.mjs` was left out: it reads the source as text and fails on instrumented code, so a few
  survivors (empty `fixKey`) are caught by the normal suite.
- **Linters:** Biome 2.6.12 reports four errors and one warning, all style; oxlint 1.99.0 reports none.
  Each installs one package besides its platform binary. StrykerJS brings 166.
- **Package smoke test:** `npm pack`, install the file, `init`, `doctor`: under a second, and it passes.
- **Coverage limits** are built into Node (`--test-coverage-lines` and similar, since 22.8.0, stability
  "Experimental": <https://nodejs.org/docs/latest-v22.x/api/cli.html>).

## Options considered

1. Built-ins only: coverage limits, package smoke test and hand-written mutations. Nothing to audit, but
   hand-written mutations only cover what their author imagined.
2. Development dependencies in the pull-request gate, mutation included: the strongest gate, the slowest,
   with 166 more packages (202 with the runner in use) on every change.
3. Split by cost: fast and dependency-light checks on each change; expensive ones on a schedule. This is
   the distribution suggested by Böckeler, <https://www.martinfowler.com/articles/harness-engineering.html>, who
   names mutation testing as a check to run after integration.

## Decision

Option 3.

- **ADR 0001 stands:** zero runtime dependencies. Development tools have exact versions, a committed lockfile
  and are installed with `npm ci --ignore-scripts`. `npm test` keeps working with no install.
- **The mutation tool lives apart,** in `tools/mutation/`, and only its workflow installs it. On 2026-12-24
  `npm audit` reported six moderate findings in its tree (denial of service in `minimatch`, `glob` and
  `qs`). They need hostile patterns or queries, which this use does not have; the root has none.
- **Every pull request:** tests on seven combinations (nine until 2027-01-01; macOS with Node 22 and 26 now
  runs only for a release tag, because waiting for macOS machines often delayed merges); minimum coverage on
  one of them (95% lines, 85% branches, raised over time, never lowered to make a change pass); package
  smoke test on the three systems; linter (Biome).
- **Every week and before a release:** mutation testing over `src/`. A lower score than the last release
  blocks the release until the survivors are killed or accepted with a written reason.
- **Independent review:** a change under `src/` or `templates/` needs a `qa-reviewer` verdict from a session
  that did not write it, recorded in the card. It can veto; it never approves a merge. The merge stays
  with a person.
- **Tests come from the risk:** a card that writes to users' files or touches secrets names its risks and
  the technique used for each (boundary values, state transition, property test).
- **An escaped defect** becomes a failing test first, then a fix, then a note on which sensor missed it.

## Consequences

- The new checks are steps of the matrix jobs, so the `main` ruleset already requires them.
- One more place to keep up to date: tool versions and the lockfile.
- Tests that read source text must be left out of mutation runs, so they are used sparingly.
- The evaluation workstream (design, section 8) measures the harness itself; this ADR covers the code.
