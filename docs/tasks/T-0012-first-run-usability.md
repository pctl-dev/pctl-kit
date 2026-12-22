# Task: T-0012 First run that a non-developer can follow

Status: In progress
Date: 2026-12-18

## Persona

Maintainer writing for someone who uses a coding agent but does not know terms such as ADR, harness
or quality gate.

## Context

- Why this task exists: the persona in `AGENTS.md` includes people who are not developers, but the
  first run does not serve them. Seen on 2026-12-18 with `init --yes --lang pt-BR` in an empty
  folder: 31 files appear, the Portuguese messages have no accents ("Proximo passo", "peca"), and the
  next step is to "run the skill `adapt-harness`".
- Input data: `src/i18n.mjs`, `src/doctor.mjs`, `test/cli.test.mjs` (asserts "Proximo passo"),
  `README.md`.

## Task

1. Correct the Portuguese spelling of every `pt-BR` message.
2. End `init` with one sentence the person can copy and paste into the agent, in both locales.
3. Explain or replace jargon in `init` and `doctor` messages; every `fix` says the exact next step.
4. Write a getting-started guide in English and Brazilian Portuguese: what to install, the one
   command, what to say to the agent, what the files are for, what to do when lost. Link it from
   `README.md`.
5. Watch two or three people from the target audience do the first run without help, and record
   where they stop, with no personal data.

## Limits

- Constraints: no new dependency; messages stay in parity between locales; no file removed from
  `init` in this task. If the observations show that 31 files are the obstacle, open a card for a
  minimal `init`.
- Out of scope: the `doctor` message structure. T-0011 changes it and runs after this card, so it
  moves the corrected text.
- Acceptance criteria:
  - [x] `pt-BR` messages are spelled with accents (check: `npm test`, with a list of unaccented
    words that must not appear)
  - [x] accented output is readable in PowerShell, Command Prompt and a macOS or Linux terminal
    (check: manual run, recorded in the notes)
  - [x] `init` prints a sentence to paste into the agent, in both locales (check: `npm test`)
  - [x] no `init` or `doctor` message uses a listed jargon term without explaining it, and every
    `fix` names a command or an edit (check: `npm test` with the term list; review)
  - [x] the guide exists in both languages and is linked from `README.md` (check: review)
  - [ ] observations recorded and turned into cards or discarded with a reason (check: review)
- Planned for 0.1.0 (first set for 0.1.1; moved on 2026-12-19, before the first publication). The observations (last criterion) may finish after the release, but before work
  on 0.3 starts.

## Notes

- 2026-12-19, found while writing "it does not change your files": `init` deleted skills and subagents
  the user already had in `.claude/`, because it called `sync`, which replaces the folder.
  Reproduced in a temporary folder and fixed here; regression tests in `test/cli.test.mjs`. `sync`
  still replaces the folder, as documented, and the `doctor` fix says to copy own files to `.agents/`
  first. Telling a user's file from a stale copy needs the manifest of ADR 0003.
- 2026-12-19: the old fixes said `pctl init`, which does not exist for someone who used `npx`, and one
  recommended `--force`, which replaces every installed file. Both are refused by a test.
- 2026-12-19: PowerShell runs no scripts by default on Windows clients, so `npx` (`npx.ps1`) may fail
  there; the guide uses Command Prompt. Source: Microsoft Learn, "about_Execution_Policies".
- 2026-12-19, accented output: correct in PowerShell 5.1 and Command Prompt with captured output and
  code page 65001. Later the same day the maintainer ran `init --lang pt-BR` in a Command Prompt window
  and `doctor` in a Windows PowerShell 5.1 window, both on Windows 11: accents correct (code page not
  recorded).
- 2026-12-22, accented output on macOS 26.6 (`zsh`, `LANG="pt_BR.UTF-8"`, Node 26.13.1): `init --yes
  --lang pt-BR` and `doctor` run against a temporary folder; all Portuguese accents rendered
  correctly (`Próximo passo`, `instruções`, `configurações`, `válido`, `verificações`).
- 2026-12-19, independent review: two false messages corrected (document language for `pt-PT`;
  `pctl.local.json` described as private when the project's own `.gitignore` does not cover it), and
  `init` now points to `doctor` when something needs attention. Left for T-0011, which restructures
  the messages: failed checks that read like descriptions, and English fragments such as
  "differs: help/SKILL.md" in Portuguese output. Known and older than this card: the wizard asks for a
  personal language even when an existing `pctl.local.json` is kept.
- 2026-12-19, two more review rounds: `init` no longer crashes on links or writes skills through them;
  last verdict approved. Open, for the ADR 0003 work: when the whole `.claude` folder is a link,
  `init` still creates `settings.json` through it.
- Pending: observations with two or three people.
