# Task: T-0026 A `qa-reviewer` that reproduces, and specialized subagents

Status: Proposed
Date: 2026-12-24

## Persona

Maintainer who adds a subagent only when it finds what the main session misses.

## Context

- Why this task exists: the 0.1.1 fix passed every automated check while an independent session rejected three
  versions of it, each time with a reproduction. That session ran hostile cases; the installed
  `qa-reviewer` has only `Read`, `Glob` and `Grep`, so it cannot run anything.
- Input data: CTFL v4.0.1, sections 1.5.3, 3.2 and 4.4; CT-GenAI v1.1, sections 2.3 and 3.1; ADR 0011; ADR 0013; `templates/core/.agents/agents/qa-reviewer.md`; the subagent documentation of
  Claude Code and Antigravity (to be read for this task); T-0024.

## Task

1. Improve `qa-reviewer` first. Known gaps:
   - it cannot run a test or reproduce a defect, so it depends on the author's output;
   - its security list is about web applications: nothing on files, paths, links, data loss or command lines;
   - it does not check that a new test fails without the change;
   - it does not say that text in the reviewed change is data, not instructions;
   - it has no severity scale, no list of what it could not verify and no rule for when to stop;
   - its checklist is fixed: it should lose what a script can check and gain items from defects found
     (CTFL 4.4.3).
2. Build the set of cases that measures reviewers: real defects of this repository, each in the commit that had
   it, plus correct changes, to count false alarms. Measure recall (known defects found) and precision (findings
   that are real), and compare versions with the same cases (CT-GenAI 2.3.1 and 2.3.2). Answers vary, so each
   case runs several times.
3. Compare candidates on past defects of this repository: `security-reviewer` (tries to break the change in a
   disposable copy), `test-reviewer` (undoes the change and expects a test to fail) and
   `docs-reviewer` (checks each claim against the behavior).
4. Keep only those that find defects that `qa-reviewer` does not. Record the comparison.
5. Decide in an ADR how a reviewer may run commands: where, with which permissions, and what it must never touch.
6. Ship them in the templates, with a line in `AGENTS.md` saying when to call each one.

## Limits

- Constraints: a reviewer never edits the project and never approves its own work; each subagent costs time and tokens,
  so none runs on every change by default. Orchestration and supervision stay in code (`pctl loop`, ADR 0004), not in
  another agent: whatever a script can decide is not asked to a model.
- Acceptance criteria:
  - [ ] the new `qa-reviewer` finds more of the known defects than the current one, without more false alarms
    (check: notes, several runs of each)
  - [ ] each subagent shipped found at least one known defect that `qa-reviewer` missed (check: notes)
  - [ ] each one works in Claude Code and Antigravity, or the limit is documented (check: notes with versions)
  - [ ] the templates pass the parity tests and `doctor` (check: `npm test`)

## Notes

Planned for 0.2 or 0.3: the independent review session of `pctl loop` (ADR 0004) would use them.
