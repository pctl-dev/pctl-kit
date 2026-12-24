# Task: T-0008 Protect main: pull requests, CI and code owners

Status: Done
Date: 2026-12-17

## Persona

Maintainer who wants every change, including their own and the loop's, to reach `main` through a
reviewed pull request.

## Context

- Why this task exists: `main` has no protection and commits so far went straight to it. The loop
  (ADR 0004) delivers pull requests and leaves merging to the owner; the repository must work the
  same way to be the reference implementation of PCTL.
- Input data: GitHub documentation on rulesets and `CODEOWNERS` (read 2026-12-17, see
  Notes); `.github/workflows/ci.yml` job names.

## Task

1. Create `.github/CODEOWNERS` naming the maintainer as owner of everything.
2. Write the ruleset to apply to `main` in `CONTRIBUTING.md`: pull request required, CI matrix
   required to pass, no force push, no deletion, linear history optional.
3. Maintainer step: apply the ruleset in the repository settings.

## Limits

- Constraints: the maintainer keeps a bypass only for emergencies, and its use is logged in
  `PROGRESS.md`; the release tag flow (T-0005) must still work.
- Acceptance criteria:
  - [x] a direct push to `main` is rejected (check: `git push` of a test commit to `main` fails)
  - [x] a pull request cannot merge while CI fails (check: pull request page)
  - [x] `CODEOWNERS` is recognized (check: GitHub shows no error on the file)

## Notes

### Documentation read (2026-12-17)

- Available rules for rulesets,
  <https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets>:
  "Require a pull request before merging" ("The pull request doesn't necessarily have to be
  approved, but it must be opened"), "Require status checks to pass" (checks entered by name;
  "Require branches to be up to date before merging" is the strict mode), "Block force pushes",
  "Restrict deletions".
- Creating rulesets,
  <https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository>:
  bypass modes "Always allow" and "For pull requests only"; a new ruleset starts "Disabled".
- Managing rulesets,
  <https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/managing-rulesets-for-a-repository>:
  Rule Insights lists "Actions where someone has bypassed one or more rulesets"; a ruleset can be
  imported from JSON in the UI. The page does not document the JSON shape.
- REST API for rules, <https://docs.github.com/en/rest/repos/rules>: body of
  `POST /repos/{owner}/{repo}/rulesets` (`name`, `target`, `enforcement`, `bypass_actors`,
  `conditions.ref_name.include` with `~DEFAULT_BRANCH`, `rules[].type` `pull_request`,
  `required_status_checks`, `non_fast_forward`, `deletion`). `OrganizationAdmin` ignores
  `actor_id`; `bypass_mode` `pull_request` applies to branch rulesets. The admin role's id for a
  `RepositoryRole` actor is not documented, so the ruleset uses `OrganizationAdmin`.
- About code owners,
  <https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners>:
  `.github/`, root or `docs/`; owners need write access; lines with invalid syntax are skipped and
  shown as errors when the file is opened on GitHub.

### Choices

- `.github/rulesets/main.json` holds the ruleset as the REST body, so it is reviewed and versioned
  like code; `CONTRIBUTING.md` gives the `gh api` command that applies it.
- Required approvals: 0 while there is one maintainer; raise with the second.
- Merge methods: merge and rebase. Squash would fold several task cards into one commit.
- Status checks: the nine CI matrix jobs by name, strict, pinned to the GitHub Actions app
  (`integration_id` 15368, read from this repository's check runs with `gh api`), so no other
  source can report them. `test/repository.test.mjs` compares the list with `ci.yml`.
- Bypass: `OrganizationAdmin` for pull requests only. The maintainer is an organization admin of
  `pctl-dev` (checked with `gh api`); a direct push to `main` is rejected for everyone.
- Before this card the repository had no ruleset and no branch protection (checked with `gh api`).

### Remaining (maintainer)

1. Check that `.github/CODEOWNERS` has no error once on GitHub:
   `gh api "repos/pctl-dev/pctl-kit/codeowners/errors?ref=main"`. The docs require explicit write
   access; organization admin may not count, in which case add the maintainer as a direct
   collaborator.
2. Apply: `gh api -X POST repos/pctl-dev/pctl-kit/rulesets --input .github/rulesets/main.json`.
3. Check the three criteria above: a test commit pushed to `main` is rejected; a pull request with
   a failing check cannot merge; `.github/CODEOWNERS` shows no error on GitHub.

### Applied (2026-12-18)

Ruleset `main` (id 29951846) is active, and `gh api repos/pctl-dev/pctl-kit/rules/branches/main` lists
its four rules. The CODEOWNERS errors endpoint returns no errors on `main`. Still to exercise: a
rejected direct push, and a pull request with a failing check.

### Exercised (2026-12-24)

- Direct push: an empty commit on top of `main`, pushed with `git push origin HEAD:refs/heads/main` by the
  maintainer's account (organization admin), was refused: "GH013: Repository rule violations found",
  "Changes must be made through a pull request", "9 of 9 required status checks are expected".
  `main` stayed at `58e73b3`.
- Failing check: pull request #11 added a test that fails on purpose. With all nine checks finished as
  failures, GitHub reported `mergeable: MERGEABLE` (no conflict) and `mergeStateStatus: BLOCKED`. Pull
  request #10, with the nine checks green, reported `CLEAN`, so the block came from the checks. No merge
  was attempted: the maintainer's account may bypass the ruleset in pull requests, so an attempt could
  have succeeded. Closed without merging and its branch deleted.

### Review

qa-reviewer (separate session): approved for the part checkable before the ruleset is applied.
Low risks taken: checks pinned to GitHub Actions, the release step no longer says "merge commit"
(rebase merges are allowed), and the test fails if the CI job gets a `name:`. Medium risk (owner
without explicit write access) is step 1 above.
