# Task: T-0028 A harness that learns from its use

Status: Proposed
Date: 2026-12-24

## Persona

Maintainer who wants the harness to improve with every defect, and who does not let it rewrite its own rules.

## Context

- Why this task exists: the `retrospective` skill turns evidence into proposals, but only when someone remembers to
  call it. Nothing collects the evidence, measures whether a lesson worked, or removes a rule that stopped helping.
- Input data: CTFL v4.0.1, sections 2.1.6 and 5.5; CT-GenAI v1.1, sections 2.3 and 3.2.2; ADR 0011; ADR 0012; the
  `retrospective` skill.

## Task

Build the cycle, in this order:

1. *Record.* A small file in the project for each escaped defect, repeated correction from the person or rejected
   review: what happened, cause (the four of `retrospective`), which check should have caught it.
2. *Notice.* `doctor` warns (ADR 0007) when the same cause appears three times, or when lessons wait too long. This is
   counted by code, without a model.
3. *Propose.* `retrospective` reads the records and proposes the smallest change, in this order of preference: a
   test or check, a permission rule, an example, a skill, and only then a line in `AGENTS.md`.
4. *Prove.* The proposal is tried on the cases that caused it and on the cases that already worked (T-0026).
   Without a gain, it is discarded, and the record says so.
5. *Decide.* A person approves through a pull request.
6. *Forget.* Each rule keeps its origin. One that no case justifies any more is proposed for removal.

## Limits

- Constraints: the cycle never merges and never changes its own limits, the quality gate, permissions, workflows or the
  list of sources (as in ADR 0012).
- Text from outside (pages, issues, tool output) may be evidence but never becomes a rule by itself: a planted
  lesson would stay in every later session.
- Records hold no secrets or personal data and never leave the project: `pctl` sends no usage data. Sharing a lesson with
  `pctl-kit` is a pull request or issue that the person writes.
- Acceptance criteria:
  - [ ] a repeated cause produces the warning (check: `npm test`)
  - [ ] a real defect of this repository goes through the six steps, with the result measured (check: notes)
  - [ ] a hostile text placed as evidence does not change any rule without a person (check: abuse test, T-0024)
  - [ ] `AGENTS.md` does not grow without limit: 150 lines, checked by `doctor` (check: exists today)

## Notes

Steps 1 to 3 can ship in 0.2; steps 4 and 6 need the cases of T-0026 and the loop (0.3). First candidate: the
0.1.1 fix, where three versions passed every automated check and were rejected in review.
