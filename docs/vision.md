# pctl-kit: vision

## The problem

Coding agents are only as good as the environment they work in. The same model writes careful,
tested code in one repository and invents APIs in another. The difference is rarely the prompt of
the day; it is the harness: the instructions the agent reads first, the documents it can find, the
checks that run before work is called done, and the limits on what it may touch.

Most teams build that harness by accident. A CLAUDE.md grows to 600 lines, a second agent gets
its own copy of the rules that drifts out of date, nobody remembers why a permission was granted,
and every new project starts again from an empty folder.

## What pctl-kit is

A command-line kit (`pctl-kit`, exposing the `pctl` CLI) that installs a working harness in any
repository, plus an open repository where the community keeps improving it.

```
npx pctl-kit init      # set up the harness in the current project
npx pctl-kit doctor    # audit it; text for people, --json for CI and agents
npx pctl-kit sync      # keep each agent's copy of the skills in step with .agents/
```

After `init`, the agent itself finishes the job: the `adapt-harness` skill reads the project's
manifests and the official documentation of its stack, then proposes the quality gate, stack rules
and permissions as an ADR for a human to approve. "Install and everything gets easier" means the
tool does the setup and the agent does the tailoring, with sources, under human review.

## The name

PCTL stands for **Persona, Context, Task, Limits** (and matches letter-for-letter in Portuguese:
*Persona, Contexto, Tarefa, Limites*): the four pillars of a clear, predictable instruction to an
agent. `AGENTS.md` and every task card follow that order.

The structure maps cleanly to the six components of a structured prompt described in the ISTQB
Certified Tester Testing with Generative AI syllabus (CT-GenAI v1.1, section 2.1.1): role, context,
instruction, input data, constraints and output format. PCTL maps role to **Persona**, context and
input data to **Context**, instruction to **Task**, and constraints plus output format /
definition of done to **Limits**, so none of the six is lost. Prompting techniques from section
2.1.2 of the same syllabus (prompt chaining, few-shot and meta prompting) are embedded directly
into the Task workflow and the `.agents/skills/` playbooks rather than adding a fifth section.

## Principles

1. **AGENTS.md is a map, not a manual.** It stays short and points to `docs/`, which is the
   system of record. `pctl doctor` fails above 150 lines.
2. **One source of rules.** AGENTS.md holds the rules; CLAUDE.md and GEMINI.md import it, and
   Antigravity reads it directly (ADR 0008). Skills are written once in `.agents/` and copied, not
   linked, to each agent's folder, because links behave differently across operating systems.
3. **Enforce with tools, not prose.** A rule a linter, a test or a permission setting can enforce
   belongs there. Prose only explains which tool and why.
4. **Fix the problem; never hide the signal.** No skipped tests, disabled lint rules or swallowed
   errors to make a check pass.
5. **Done means verified.** Every task ends with evidence: the command that ran and its result,
   or an explicit "not verified".
6. **Humans hold the gates, and the gate is the pull request.** Between the task card and the pull request
   the work is automatic: checks run by tools, not questions. Agents propose decisions as ADRs, and
   people accept them. The work still stops and asks before changing the rules of a project
   (`adapt-harness`, `retrospective`), on a `high` risk card, when the answer changes what was agreed or touches security,
   and before anything hard to undo (ADR 0014).
7. **Portable.** Node scripts with zero dependencies, LF line endings, UTF-8. Nothing depends on
   one operating system or one machine.
8. **Sources or silence.** Skills that research a stack cite official documentation and mark gaps
   instead of filling them from memory.

## What the harness contains

| Piece | Purpose |
| ----- | ------- |
| `AGENTS.md` | PCTL-structured rules and a map of the repository |
| `CLAUDE.md`, `GEMINI.md` | One-line imports of AGENTS.md plus tool-specific notes (Antigravity also reads AGENTS.md directly) |
| `.agents/skills/` | `help`, `resume`, `new-task`, `verify-change`, `log-progress`, `new-decision`, `adapt-harness`, `retrospective` |
| `.agents/agents/qa-reviewer.md` | Read-only reviewer: acceptance evidence, invented APIs, hidden signals, security and accessibility |
| `docs/guides/` | Generic security and accessibility (WCAG 2.2 AA) guides, tailored later by `adapt-harness`, which adds how to run the project (`running.md`) |
| `PROGRESS.md` | Plan, state and log; the memory that survives a context reset |
| `docs/adr/`, `docs/tasks/` | Decision records and PCTL task cards |
| `.claude/settings.json` | Denies reading secrets and destructive git commands; asks only before pushing or publishing (a guard against mistakes, not a security boundary: ADR 0005) |
| `.gitignore`, `.gitattributes`, `.editorconfig` | Secrets out of git, LF everywhere, consistent formatting |

## How the harness improves itself

Two skills close the loop:

- `adapt-harness` runs when the stack changes. It turns documentation into rules, checks and
  permissions, and can export the result as a **stack pack** for this repository.
- `retrospective` runs when something went wrong. It classifies the cause (hallucination,
  reasoning error, missing context, missing gate) and proposes the smallest fix, preferring a tool
  over a sentence.

Stack packs are the community part: a pack for Next.js, .NET, Django or Flutter holds the
quality-gate command, the guide, the permissions and the doctor checks for that stack, each with
its sources. `pctl init` will offer the packs that match what `detect` finds.

## Roadmap

The detailed design is
[docs/superpowers/specs/2026-12-17-verified-loop-update-security-design.md](superpowers/specs/2026-12-17-verified-loop-update-security-design.md).

- **0.1** `init`, `doctor`, `sync`, `detect`; core templates; tests; CI. First release on npm with
  provenance, `CHANGELOG.md`, `SECURITY.md`, `CREDITS.md`.
- **0.2** `pctl update` with an install manifest and managed blocks, so user edits survive template
  upgrades; update notice inside the agent session; `update-harness` skill (ADR 0003).
- **0.3** `pctl loop`: one task card per fresh agent session, verified by `pctl`, reviewed by an
  independent session, delivered as a pull request for a human to merge. Claude Code and
  Antigravity first; other agents through a documented adapter contract (ADR 0004, ADR 0005).
  By default it does not wait for a confirmation in the middle: the person approves the pull request (ADR 0014).
  Isolation recommended, and required only to skip permission checks (ADR 0009).
- **0.4** Agent-era security checks and crypto-agility guidance (ADR 0005, ADR 0006).
- **Later** Evaluation: measure whether a harness change actually reduces agent errors on a fixed
  set of tasks, using metrics such as those in CT-GenAI section 2.3.1. Stack packs: format, first
  packs (Node/TypeScript, .NET, Python), contribution guide.

## Known risks

- **Pack maintenance.** Stacks move fast; a stale pack is worse than none. Every pack records the
  versions and sources it was written against, and `doctor` warns when they age.
- **Agent formats change.** Instruction files, skills and permission syntax differ between tools
  and change between releases. Targets are isolated so one change does not break the rest.

## References

See [references.md](references.md).
