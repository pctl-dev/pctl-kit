# Task: T-0027 Risk, test techniques and defects in the installed harness

Status: Proposed
Date: 2026-12-24

## Persona

Test lead who gives people without a QA background the smallest process that finds important defects early.

## Context

- Why this task exists: this repository follows several CTFL practices that the harness does not install in other
  projects ([istqb-map.md](../istqb-map.md)).
- Input data: CTFL v4.0.1, sections 1.4.4, 2.2.3, 4.2 to 4.4, 5.1.3, 5.2 and 5.5; `docs/tasks/_template.md` and
  the `new-task` skill in both locales.

## Task

1. Task card: product risks (what can go wrong, likelihood, impact) and, for each important one, the test
   technique and the criterion that covers it. A low-risk card stays as short as today.
2. `new-task`: entry criteria. The card is ready when each criterion can be checked and no open question
   blocks it. The skill proposes the technique: boundaries for limits, partitions for kinds of input, decision table
   for combined rules, state transition for flows.
3. Defects: a short report (how to reproduce, expected, actual, severity, state) and the rule of ADR 0011: failing
   test first, then the fix, then which check missed it.
4. `doctor` warns when a card is marked Done with open criteria (ADR 0007).

## Limits

- Constraints: no ISTQB vocabulary without an explanation in plain words; `AGENTS.md` stays under 150 lines; both
  locales change together.
- Acceptance criteria:
  - [ ] a card written by the skill for a risky change names risk, technique and criterion (check: runs in
    Claude Code and Antigravity, recorded in the notes)
  - [ ] a card for a text change gains no more than two lines (check: same runs)
  - [ ] the `doctor` warning has tests, and both locales are in parity (check: `npm test`)

## Notes

Changes the templates, so it goes together with managed blocks (T-0016) in 0.2.
