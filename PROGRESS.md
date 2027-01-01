# Progress

## Now

- 0.1.x: first npm release and open-source hygiene. Plan:
  `docs/superpowers/plans/2026-12-17-release-0.1.x.md`; cards `docs/tasks/T-0001` to `T-0010`.
- State on 2027-01-01: `pctl-kit@0.1.1` is on npm, published by the workflow with provenance, and the security
  advisory GHSA-c65p-qp46-7rfw is public.
- T-0012 (first run for non-developers), moved to 0.1.0: messages, pasteable sentence, guide and
  accented output on Windows and macOS done. Pending: observations with people (may finish after 0.1.0).
- Pending from 0.1.1: the last maintainer step of T-0007 (require two-factor authentication and disallow
  tokens on npm).
- 0.2 plan accepted: `docs/superpowers/plans/2026-12-24-update-0.2.md`; ADR 0010; cards T-0013 (done) to
  T-0020. Before its code: T-0022 (this repository runs on its own harness).
- ADR 0014 accepted: the person approves the pull request, and the loop never waits in the middle. T-0029 applies it to the
  installed harness.
- ADR 0011 and ADR 0012 accepted. Also for 0.2: T-0024 (threat model and abuse tests, before the release) and
  T-0025 (prompt injection).

## Next

- From T-0012 and T-0011, no card yet: failed checks that read like descriptions, and English details
  ("differs: help/SKILL.md", `pctl.json` field errors) in `pt-BR` `doctor` output.
- From the review of the 0.1.1 fix, no card yet: `doctor` misses an extra file in a skill of `.claude/` that is
  a link; it stops without a report when `.agents` cannot be read; flag emoji made of tag characters
  are shown broken.
- From the reviews of T-0021 and T-0022, no card yet: `sync --verify` says that the copies match when `.agents/` is
  missing or incomplete; the package check does not compare the version it prints; `release-check` accepts a
  release with entries left under `Unreleased`.
- 0.2: `pctl update` with install manifest and managed blocks, update notice, `update-harness`
  skill (ADR 0003). Then migrate the existing adopter repositories with `update --adopt`
  (list kept by the maintainer, outside this repository).
- 0.3: `pctl loop` for Claude Code and Antigravity, isolation policy, pull-request delivery and
  notifications (ADR 0004, ADR 0005). ADR 0014: no pause between cards by default. ADR 0009: isolation
  recommended, and required only to skip permission checks.
- 0.4: agent-era security checks and crypto-agility (ADR 0005, ADR 0006).
- Later: evaluation workstream and stack packs.
- Postponed until users of the kit need them: T-0023 (follow trusted sources), and the proposals T-0026 to T-0028
  (specialized subagents, risk and defects, learning loop), kept in the branch `docs/t-0026-subagents`.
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
| 2026-12-18 | Pull request #3 merged (its red CI was a macOS runner GitHub never allocated; the re-run passed). T-0002 done; `npm-publish` environment created; `main` ruleset applied | `gh api` reads of each setting; `npm test`; doctor |
| 2026-12-19 | ADR 0009 proposed (attended loop by default, permission checks always on, isolation recommended instead of required); card T-0012 (first-run usability) for 0.1.1 | Agent documentation and the Ralph, `bmad-loop` and `bmalph` sources read (ADR 0009); `npm test`; doctor |
| 2026-12-19 | T-0012: plain-language messages with correct Portuguese spelling, sentence to paste into the agent, getting-started guide in two languages. Fixed: `init` deleted the user's own skills and subagents in `.claude/` | Deletion reproduced before the fix; `npm test`; doctor; first run in an empty folder |
| 2026-12-19 | ADR 0009 accepted by the maintainer; `AGENTS.md`, ADRs 0004 and 0005, the design and the vision follow it | Review; `npm test`; doctor |
| 2026-12-22 | T-0009 closed and ADR 0008 updated after macOS 26.6 (`agy` 1.5.23) confirmed all five instruction-loading setups; T-0012 accented `pt-BR` output confirmed on macOS (`zsh`, `pt_BR.UTF-8`) | Five `agy -p` runs (T-0009); `init`/`doctor` run on macOS (T-0012); `npm test`; doctor |
| 2026-12-24 | T-0011: doctor checks return catalog keys instead of English text parsed by regular expressions; `level: "warn"` supported in the report and exit code (ADR 0007); tests for missing, unused and mismatched keys | `npm test`; doctor; output compared with 0.1.0; mutations; independent `qa-reviewer` session: approved (card notes) |
| 2026-12-24 | T-0008 done: a direct push to `main` was refused and a pull request with failing checks was blocked. T-0013 done: 0.2 plan and ADR 0010 accepted, design corrected, cards T-0014 to T-0020 opened. ADR 0011 (quality strategy), ADR 0012 (source watch) and cards T-0021 to T-0024 proposed | `git push` refused (GH013); `gh pr view 11`; documentation and `npx` experiments listed in the plan; StrykerJS, linters and package install tried in a scratch copy (ADR 0011); `npm test`; doctor |
| 2026-12-24 | Fix for 0.1.1: in a repository with hostile links or names, `init` and `sync` write and delete nothing outside the project and copy nothing through a link, and text from the project cannot disguise the output (ADR 0013) | Four rounds of independent review (three versions rejected); 1,320 link cases; output compared with 0.1.0; `npm test`; doctor |
| 2026-12-24 | T-0021: minimum coverage, linter and package check in CI; weekly mutation testing; tests for `config.mjs`, `init.mjs`, `sync` and the interactive setup, which found a defect in preferences with `$`. ADR 0011 and ADR 0012 accepted. Pending: throwaway pull request with low coverage, first run of the mutation workflow | Two independent review sessions (the first rejected two gaps in the checks, now closed); 61.2% of 1,861 mutants on the first local run; `npm test`; doctor |
| 2026-12-31 | 0.1.1 published by the release workflow (T-0005 done, T-0007 waits for the npm token setting). T-0021: first mutation score from the workflow and four of five criteria checked | Package equal to the tag; `npm audit signatures`; `init` and `doctor` from the registry; 70.9% of 1,989 mutants; `REQUIRED_IGNORES` mutated entry by entry; `npm test`; doctor |
| 2027-01-01 | Lighter process: one macOS job for each pull request and three for a release; T-0021 closed with one criterion not tested; T-0023 postponed. Security advisory of 0.1.1 published | `npm test`; doctor; coverage; linter; jobs of the pull request. The release run with nine jobs was not tried |
| 2027-01-01 | T-0022: harness installed in this repository and kept equal to the templates by tests; `doctor` warns when agents are configured and `.agents/` is missing. Pending: step 5, which waits for T-0018 | Independent review on 2026-12-24: code approved; `npm test`; doctor |
| 2027-01-01 | T-0029 and ADR 0014: confirmations only before pushing and publishing; skill `verify-change`; `new-task`, `resume`, `retrospective`, `AGENTS.md` and card template follow the pull request as the human gate; guide `docs/guides/running.md`, proposed by `adapt-harness` | `npm test`; doctor; `init` and `doctor` in an empty folder; independent review in four rounds, two of them rejected (card) |
