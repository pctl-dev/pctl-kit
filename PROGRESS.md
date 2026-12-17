# Progress

## Now

- 0.1.x: first npm release and open-source hygiene. Plan:
  `docs/superpowers/plans/2026-12-17-release-0.1.x.md`; cards `docs/tasks/T-0001` to `T-0010`.
- State on 2026-12-17, branch `release/0.1.x`, pull request #3 (open, not merged): T-0001, T-0003,
  T-0004, T-0006 and T-0010 done; T-0002, T-0005, T-0008 and T-0009 wait on maintainer steps listed
  in the pull request and in each card (enable private vulnerability reporting, create the
  `npm-publish` environment, apply the `main` ruleset, run the five `agy` checks on Linux or
  macOS). CI: the last runs were slowed by macOS runner capacity; one job was cancelled by GitHub
  for that reason, not by a test.
- Next: merge #3 after CI is green, the maintainer steps above, then T-0007 (first publication).

## Next

- Before 0.2: T-0011, doctor checks return message keys instead of English text.
- 0.2: `pctl update` with install manifest and managed blocks, update notice, `update-harness`
  skill (ADR 0003). Then migrate the existing adopter repositories with `update --adopt`
  (list kept by the maintainer, outside this repository).
- 0.3: `pctl loop` for Claude Code and Antigravity, sandbox policy, pull-request delivery and
  notifications (ADR 0004, ADR 0005).
- 0.4: agent-era security checks and crypto-agility (ADR 0005, ADR 0006).
- Later: evaluation workstream and stack packs.
- Open `[SOURCE REQUIRED]` items are listed in the spec, section 13; each is resolved before the
  step that depends on it.

## Log

| Date | What changed | Verified how |
| ---- | ------------ | ------------ |
| 2026-12-02 | Initial skeleton and vision | `npm test`; `node bin/pctl.mjs doctor` |
| 2026-12-02 | 0.0.2: Node >= 22 (20 is end of life), CI on Node 22/24/26, actions v7 pinned by commit SHA; `help` skill | `npm test`; CI run |
| 2026-12-02 | Security and accessibility guides; qa-reviewer with attack checklist (both generalized from a real project) | `npm test`; CI run |
| 2026-12-12 | Two-layer config (`pctl.json`, `pctl.local.json`), `en`/`pt-BR` bundled templates with parity tests, project-language & OS/shell detection, interactive `init` wizard & flags, localized `doctor` output, ADR 0002 | `npm test`; `node bin/pctl.mjs doctor` |
| 2026-12-13 | Rebranded to `pctl-kit` (`pctl`) and simplified templates to the 4-pillar PCTL framework (Persona, Context, Task, Limits) | `npm test`; `node bin/pctl.mjs doctor` |
| 2026-12-17 | Spec for updates, verified loop and security reviewed against AGENTS.md and accepted; ADRs 0003 to 0007 accepted (0005 split into agent security and 0006 crypto-agility; 0007 doctor warning level); roadmap aligned in vision.md and CONTRIBUTING.md; npm trusted publishing facts verified; 0.1.x plan and cards T-0001 to T-0007 | npm docs read; `npm test`; `node bin/pctl.mjs doctor` |
| 2026-12-17 | Cards T-0008 (protect main), T-0009 (Antigravity instruction loading), T-0010 (Claude Code permission syntax) added to 0.1.x as blockers of the first release; T-0011 (doctor message keys) before 0.2 | Review; `npm test`; `node bin/pctl.mjs doctor` |
| 2026-12-17 | T-0001: version 0.1.0, `CHANGELOG.md` with upgrade notes enforced by `scripts/release-check.mjs` and `test/release.test.mjs` | `npm test`; `node scripts/release-check.mjs v0.1.0`; doctor |
| 2026-12-17 | T-0002: `SECURITY.md` (scope, private reporting, response goals); `CONTRIBUTING.md` links it. Pending: maintainer enables private vulnerability reporting | Review; doctor |
| 2026-12-17 | T-0003: `CREDITS.md` (contributors and adopted ideas); `docs/references.md` gains the sources read for the 2026-12-17 design and release work | Review |
| 2026-12-17 | T-0004: issue templates (bug, feature request as a PCTL card), blank issues off, security routed to `SECURITY.md`; pull-request checklist mirrors "Done means" | Review |
| 2026-12-17 | T-0005: `release.yml` (tag, test matrix via `workflow_call`, tag on `main`, npm version, skip if published, trusted publishing from the `npm-publish` environment) | `node scripts/release-check.mjs`; YAML parse; first run pending (T-0007) |
| 2026-12-17 | T-0006: README status and links, `AGENTS.md` map (and a joined-line defect fixed), release process and upgrade-notes rule in `CONTRIBUTING.md` | Map paths checked; `npm test`; doctor |
| 2026-12-17 | T-0010: Claude Code permission rules checked against the docs and by experiment; template denies force pushes in any position and covers the PowerShell tool; `deny-secret-reads` parses the settings JSON | Headless `claude -p` experiment (card notes); `npm test`; doctor |
| 2026-12-17 | T-0009 (Windows part): Antigravity reads `AGENTS.md` directly and treats a bare `@` line as a file reference, not an import; ADR 0008; doctor check `agents-md-bytes` (24,000-byte limit); `GEMINI.md` notes corrected. Pending: Linux or macOS run | Antigravity docs; five `agy -p` runs (card notes); `npm test`; doctor |
| 2026-12-17 | T-0008: `.github/CODEOWNERS`, ruleset for `main` in `.github/rulesets/main.json` (pull request, nine CI checks, no force push or deletion, bypass for pull requests only), documented in `CONTRIBUTING.md` and checked against `ci.yml` by `test/repository.test.mjs`. Pending: maintainer applies the ruleset | GitHub docs; `npm test`; doctor |
