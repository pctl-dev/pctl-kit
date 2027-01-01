---
name: verify-change
description: Prove that a change works by running the real thing and trying to break it. Use before calling a task done or opening a pull request, whenever behavior changed; not for documentation alone.
---

# verify-change

Read `pctl.json` and `pctl.local.json`: write the evidence in `language.docs`, and use commands that work in
`environment.shell`.

Reading the code again is not evidence, and neither is an edit that applied without errors.

1. **Run the quality gate** from AGENTS.md (Limits). The limits of step 2 apply here too.
2. **Run the real thing** the way a user would. Follow `docs/guides/running.md`, which says how to start this project, how
   to use it and what usually breaks. In general: start the service and call it, open the page and use it, run
   the command. Prefer the real program to a mock.
   Whatever the guide says, never use production, real personal data or paid services, never send anything to other
   people (e-mail, messages, webhooks), and never test on data that has no copy. If neither the
   guide nor the repository says where the local configuration points, ask before you run anything that uses it.
   For a bug, reproduce it before the fix and show that the same steps now pass.
3. **Try to break it.** Start with what usually breaks here, from the same guide, then choose the cases that fit
   the change: empty, huge or odd input, the limit and one past it, the same action twice, stopping halfway, no
   permission, no network.
   A result that differs from the guide is a defect until you prove otherwise. Correct the guide only when the card asks
   for the new behavior, or when the guide was already wrong before your change; say so in the evidence.
   If there is no guide, write one page with what you ran: commands, test data, how to stop it, what usually breaks.
   Mark what you did not run, and name environment variables, never their values.
4. **Turn what must stay true into a test.** A check worth repeating belongs in the test suite, not in a manual run.
5. **Write the evidence** in the task card and, when there is one, in the pull request:

   | Case | Before | Expected | Result |
   | ---- | ------ | -------- | ------ |

   Then, in a few lines: the decisions the reviewer should read first, what differs from the card and why, and
   **what was not verified**. If something did not build or start, give the error. Mask secrets and personal
   data: a pull request may be public.

Fix what fails and run the steps again. After three attempts without progress, stop and report what you know.
