# Task: T-0022 This repository runs on its own harness

Status: In progress
Date: 2026-12-24

## Persona

Maintainer of a reference implementation who uses what they ship.

## Context

- Why this task exists: the repository follows the PCTL workflow by hand: it has no `.agents/`, so no agent loads the skills or
  `qa-reviewer` here, and `doctor` says the copies match because there is nothing to compare.
- Input data: `AGENTS.md`; `templates/core/.agents/`; `src/sync.mjs`; `src/doctor.mjs`.

## Task

1. Install the harness here with `init`, keeping every existing file, and review each new one.
2. A test compares `.agents/` with `templates/core/.agents/`: a skill changes in both places or in neither.
3. `doctor` says so when `.agents/` is missing in a project that configures agents, instead of reporting
   that the copies match. Decide the level (warning or failure) and write it in the notes.
4. Add the rule of ADR 0011 on independent review to `AGENTS.md`.
5. After T-0018, use this repository as the first trial of `update --adopt`.

## Limits

- Constraints: `AGENTS.md` stays a map under 150 lines; nothing from `.agents/` enters the npm package twice.
- Acceptance criteria:
  - [x] a new agent session in this repository lists the PCTL skills and `qa-reviewer` (check: manual run, noted)
  - [x] changing a skill in only one of the two places fails a test (check: `npm test`)
  - [x] `doctor` no longer passes the copies check when `pctl.json` lists agents and there is no `.agents/`
    (check: `npm test`)
  - [x] `npm pack --dry-run` lists the same files as before (check: that command)

## Notes

Found on 2026-12-24, when the review of T-0011 had to read `qa-reviewer` from the templates folder.

Installed with `init --yes`, which kept the seven files that already existed. The missing `.agents/` is a **warning** (ADR 0007): a project
may choose to have only `AGENTS.md`, and a new failure would break its CI on upgrade. `docs/guides/` is
compared with the templates too. Pending: step 5, which waits for T-0018.

The independent review narrowed the third criterion: without a list of agents in `pctl.json`, `doctor` still says that
the copies match, and so does `sync --verify` whenever `.agents/` is missing or incomplete (`PROGRESS.md`, Next).

2027-01-01: applied on top of 0.1.1, with `src/` equal to the code approved by the independent review. A new Claude Code
2.1.358 session (`claude -p`, start event) listed the seven skills (`adapt-harness`, `help`, `log-progress`,
`new-decision`, `new-task`, `resume`, `retrospective`) and `qa-reviewer`. Not tried in Antigravity.
