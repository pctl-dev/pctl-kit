---
name: retrospective
description: Improve the harness from evidence of what went wrong. Use after a bug escaped, after repeated corrections from the human, or at the end of a milestone.
---

# retrospective

Read `pctl.json` and `pctl.local.json`: present proposals in `language.communication`, and write
approved rule or documentation updates in `language.docs`.

1. Gather evidence: recent `PROGRESS.md` entries, surprises recorded in task cards, reverted
   commits, review comments, failures the quality gate did not catch.
2. For each recurring problem, classify the cause:
   - hallucination: the agent invented an API, file, requirement or fact
   - reasoning error: the logic was wrong even though the facts were right
   - missing context: the information existed but the agent was not pointed to it
   - missing gate: a tool could have caught it and did not run
3. Propose the smallest fix for each, one that prevents the whole class of problem and not only this case. Take
   the first that works: a test, type, linter rule or CI check; a permission rule; a skill or guide; a line in
   AGENTS.md. Prose is the last resort: it costs attention in every session.
4. Propose what to remove too: rules that a tool already enforces, that repeat another or that nobody needed.
5. Present the proposals to the human and stop. Apply only what is approved, and log it in PROGRESS.md.
   If the human prefers to decide in a pull request, put the proposals in a separate branch that holds nothing else,
   and do not work under the new rules until the human merges it. This matters most for permissions, `AGENTS.md`,
   `.agents/` and CI: you do not change the rules you are working under.
