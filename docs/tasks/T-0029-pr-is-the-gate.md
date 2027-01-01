# Task: T-0029 The pull request is the gate, and it carries the evidence

Status: Done
Date: 2027-01-01

## Persona

Maintainer of a kit for any coding agent, who removes a step for each one added.

## Context

- Why this task exists: the harness asked for confirmations that the loop cannot answer, and the maintainer wants the
  person to decide in the pull request and nowhere else. For that, approving has to be cheap and informed.
- Input data: ADR 0009; ADR 0014; T-0010; <https://howborisusesclaudecode.com/> (26 parts, the recap, origins and
  dreaming pages and the guide on skills, read on 2027-01-01). It is a fan-made collection of public statements by the
  team behind Claude Code: practice reported by its authors, not controlled evidence.

## Task

1. Reduce the `ask` rules to `git push` and `npm publish`, in the template and here (ADR 0014).
2. Adopt the ideas below that do not depend on one tool; write down the ones left out and why.
3. Independent review of the change (ADR 0011).

| Idea in the source | Decision |
| ------------------ | -------- |
| Give the agent a way to check its own work, end to end (parts 1, 11, 19, 26) | Adopted: skill `verify-change` |
| The `verify` skill belongs to the project: its build command and its own ways to break (part 26) | Adopted: `docs/guides/running.md`, proposed by `adapt-harness`, followed by `verify-change` |
| Structure the code so that each part can be verified on its own (recap) | Adopted: `AGENTS.md` |
| Each pull request brings its proof: reproduction and table of cases (part 23) | Adopted: `verify-change`, card template |
| Fix the class of problem, in code before prose (parts 15, 21) | Adopted: `retrospective` |
| Remove rules that no longer help (parts 20, 22) | Adopted: `retrospective`, step 4 |
| Find the unknowns first; one question at a time, those that change the design first (part 18, recap) | Adopted: `new-task` |
| When an edge case forces a deviation, take the conservative option, log it, go on (part 18) | Adopted: `AGENTS.md`, card template |
| Say which decisions the reviewer should read first (parts 18, 24) | Adopted: `verify-change` |
| A stop condition that can be checked, with a limit of attempts (parts 12, 19) | Already in ADR 0004; `verify-change` gains the limit |
| The author does not judge the work; small context per step (part 14) | Already in ADR 0004 and ADR 0011 |
| Goal, constraints and acceptance criteria before starting (part 10) | Already the PCTL card |
| Less effort to build, more to verify; try a small slice before a long run (parts 19, 25) | For the 0.3 plan |
| Whoever reads untrusted content gets no powerful action (part 14) | For T-0025 and the 0.3 plan |
| Threat model written in the repository (part 26) | Already T-0024 |
| Agents that approve pull requests (part 26) | Rejected: the person is the gate (ADR 0014) |
| No planning step with newer models (part 15) | Rejected for the card: it holds the acceptance criteria, not the steps |
| Many agents at once, everything in the cloud | Left out: cost, and it depends on the tool |
| Skills that download their own new version | Rejected: it changes instructions without anybody reading them |

## Limits

- Constraints: nothing that works in only one agent, except the settings file of that agent; `AGENTS.md` stays under
  150 lines; `en` and `pt-BR` say the same.
- Acceptance criteria:
  - [x] the template asks only before pushing or publishing, and this repository uses the same file (check: `npm test`)
  - [x] every skill is named in `AGENTS.md` of both locales, in `help` and in the vision (check: `npm test`)
  - [x] `init` in an empty folder installs `verify-change` for both agents, and `doctor` passes (check: that command)
  - [x] `adapt-harness` and `verify-change` name the same guide, and this repository has its own (check: `npm test`)
  - [x] independent review recorded below (check: verdict of `qa-reviewer`)

## Notes

No measurement shows that these changes reduce errors. That is the evaluation workstream (design, section 8).

### Evidence (2027-01-01, macOS, Node 22.23.5)

| Case | Before | Expected | Result |
| ---- | ------ | -------- | ------ |
| `npm test`, coverage, linter, `doctor`, package check | 157 tests | all pass | 160 tests; 98.9% of lines, 92.7% of branches; all pass |
| `init --yes` and `doctor` in an empty folder, `en` and `pt-BR` | also asked before `npm install`, `curl`, `wget` and `docker` | asks before `git push` and `npm publish` only; `verify-change` for both agents | as expected; `doctor` passes |
| Skill removed from the list in `AGENTS.md` (`en`, `pt-BR`), `help` or the vision | no test | a test fails | fails in the four |
| `docker` added to `ask`; `git clean` removed from `deny`; this repository's settings different from the template | only the `git push` rule was checked | a test fails | fails in the three |
| Commands and cases of `docs/guides/running.md`, run one by one (macOS) | no guide | the results in its table | as expected |
| Path of the guide changed in one skill; guide missing in the map of `AGENTS.md`; another file in `docs/guides/` | no test | a test fails | fails in the four (the map in each locale) |

Read first: the decision of ADR 0014, and its consequences for `npm install`, `curl` and `docker`.

Not verified: how each agent acts on the new texts, in Claude Code or Antigravity; `auto` mode with the new rules; Linux and
Windows before the CI of the pull request. Everything about the loop is design: there is no code yet.

### Review

First verdict of `qa-reviewer` (separate session): **rejected**. Two high risks: `retrospective` let the agent work under
rules not yet approved, and ADR 0014 did not say that `docker` can delete data, that `curl` can send it and that a
wide `allow` rule loses the confirmation. Also: nothing forbade the agent to merge, upgrade notes were incomplete,
the test of skill names did not protect the new skill, and stops, consent and delivery were ambiguous. All corrected,
without changing the list of permissions chosen by the maintainer.

Second verdict, same reviewer: **approved**, with no high or medium risk. It read the files and ran nothing. Its five low
remarks were corrected after the verdict, in text and one comment of a test: the exceptions in the vision, a question
of the agent in the loop, a card stopped by the secret scan, and who starts a run (left open for the 0.3 plan).

Third verdict, on the guide `running.md` added after the approval at the request of the maintainer: **rejected**. High risk:
`adapt-harness` told the agent to install and start the project before the approval, which could reach a real database.
Medium: the agent could correct the guide to hide a defect, the guide written by `verify-change` had no rule about secrets,
and the check of the `pt-BR` templates gave a false pass in the same folder. All corrected.

Fourth verdict, same reviewer: **approved**, with no high or medium risk, by reading only. Its four low remarks were corrected
after the verdict, in text: where the local configuration points is asked before any command that uses it and is written
in the guide; the limits also cover the quality gate; and the review of the loop examines a change in the guide.
