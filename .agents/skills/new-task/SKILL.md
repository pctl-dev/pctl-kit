---
name: new-task
description: Turn a request into a task card with acceptance criteria before writing code. Use when a new piece of work starts.
---

# new-task

Read `pctl.json` and `pctl.local.json`: write the task card in `language.docs`, discuss open
questions in `language.communication`, and honor shared project preferences.

1. Copy `docs/tasks/_template.md` to `docs/tasks/<yyyy-mm-dd>-<short-name>.md`.
2. Fill in each PCTL section (Persona, Context, Task, Limits). Put input data in Context, and put
   constraints plus acceptance criteria under Limits; do not skip them.
3. Write acceptance criteria that can be checked by a test or a command. If a criterion can only
   be checked by a person, say who and how.
4. List open questions. If any blocks the work, ask them now.
5. Add the task to `PROGRESS.md` (Next or Now).
