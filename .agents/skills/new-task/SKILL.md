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
4. Find what is still unknown before any code is written. Look in the repository first; do not ask what you can
   find out. Then ask one question at a time, starting with the ones whose answer would change the design, each
   with the answer you recommend. Point out what the user may not have considered. Stop when what is left would
   not change the work, and write the assumptions you made in the card.
5. Add the task to `PROGRESS.md` (Next or Now).
