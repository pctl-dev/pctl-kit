# Task: T-0009 Verify how Antigravity loads project instructions

Status: Done
Date: 2026-12-17

## Persona

Maintainer who ships Antigravity as a first-class target and must not ship a file it ignores.

## Context

- Why this task exists: the `GEMINI.md` template holds only `@AGENTS.md` plus notes, and the doctor
  check `import-gemini.md` passes as soon as that line is present. There are practical reports that
  `agy` on Windows does not resolve `@` imports in `GEMINI.md` (the maintainer's observation, for a
  user-level file). If that holds for project files, an
  Antigravity user gets no rules and a green `doctor`.
- Input data: `templates/locales/{en,pt-BR}/GEMINI.md`; `src/doctor.mjs` (`checkImports`);
  Antigravity documentation on instruction files, imports and `AGENTS.md` support (read
  2026-12-17, see Notes).

## Task

1. Read the official documentation: which files `agy` reads, whether it reads `AGENTS.md` natively,
   whether `@` imports are resolved, and whether this differs by OS.
2. Confirm by experiment on Windows and one of Linux or macOS: a project whose `AGENTS.md` holds a
   unique rule, asked in a fresh `agy` session whether it knows the rule.
3. Fix according to what is found: keep the import, rely on native `AGENTS.md` reading, or have
   `init` and `sync` write the rules where `agy` reads them. Record the choice in an ADR if the
   template or `sync` changes.
4. Make the doctor check test the mechanism that actually works, not the presence of a line.

## Limits

- Constraints: both locales; no symlinks or hard links in the repository (vision, principle 2).
- Acceptance criteria:
  - [x] documentation read and cited in the card notes (check: review)
  - [x] experiment result recorded per OS in the card notes (check: review)
  - [x] doctor fails on a project where `agy` would not load the rules (check: `npm test`)
- Blocks T-0007: the first release must not ship an Antigravity setup that is known to be unverified.

## Notes

### Documentation read (2026-12-17)

- Antigravity rules, <https://antigravity.google/docs/rules>: files read are `AGENTS.md`,
  `GEMINI.md`, `.agents/AGENTS.md`, `.agents/GEMINI.md` and `.agents/rules/*.md`, "in the folder
  where you start `agy` or any parent folder up to the repository root"; not from subfolders below
  the workspace; rules are "cumulative rather than replacement-based"; `@filename` "does not inline
  file contents", `@[label](path)` does; "24 KB (`24,000` bytes) per-file limit" and a
  "20,000-token aggregate rules budget". No OS differences are documented. `GEMINI.md` is not
  called legacy.
- Gemini CLI, <https://geminicli.com/docs/cli/gemini-md/>: `@file.md` imports are resolved;
  `GEMINI.md` is the default file name, changed with `context.fileName`. The page says that for
  "Unpaid tier and Google One users: Gemini CLI was replaced by Antigravity CLI on June 18th, 2026".

### Experiment, Windows 11, `agy` 1.6.0

Throwaway git repositories, one fresh `agy -p` session each, asked not to use tools and to report
the project codeword from the instructions already in context.

| Setup | Answer |
| --- | --- |
| `AGENTS.md` only, session started in a subfolder | codeword found |
| `AGENTS.md` plus the template `GEMINI.md` (`@AGENTS.md`) | codeword found |
| `GEMINI.md` with a bare `@RULES.md`, codeword only in `RULES.md` | UNKNOWN |
| `GEMINI.md` with `@[rules](RULES.md)`, codeword only in `RULES.md` | codeword found |
| `AGENTS.md` of 30,069 bytes, one codeword at the start and one at the end | first found, second UNKNOWN; the agent reported the file as truncated |

### Experiment, macOS 26.6, `agy` 1.5.23 (2026-12-22)

Same five setups in throwaway git repositories, one fresh `agy -p` session each, asked not to use
tools and to report the project codeword from the instructions already in context.

| Setup | Answer |
| --- | --- |
| `AGENTS.md` only, session started in a subfolder | codeword found |
| `AGENTS.md` plus the template `GEMINI.md` (`@AGENTS.md`) | codeword found |
| `GEMINI.md` with a bare `@RULES.md`, codeword only in `RULES.md` | UNKNOWN |
| `GEMINI.md` with `@[rules](RULES.md)`, codeword only in `RULES.md` | codeword found |
| `AGENTS.md` of 30,042 bytes, one codeword at the start and one at the end | first found, second UNKNOWN; the agent reported the file as truncated (`<truncated 6075 bytes>`) |

### Outcome

The template works on Windows and macOS because Antigravity reads `AGENTS.md` itself, not because
of the import line, which it treats as a file reference. Decision in ADR 0008: keep `@AGENTS.md`
for Gemini CLI, correct the note in both `GEMINI.md` templates, and add the doctor check
`agents-md-bytes` (fails above 24,000 bytes), the failure an Antigravity user can actually hit.

Not covered by `doctor`: the 20,000-token aggregate budget, under which Antigravity can demote
`AGENTS.md` to a pointer when global rules are large, and `@[label](path)` expansion before the
byte limit. The macOS run confirmed the exact same behavior as Windows, closing the remaining
acceptance criteria.

### Review

First review (qa-reviewer, separate session): rejected for an overclaim in ADR 0008 ("a green
`doctor` gets the whole `AGENTS.md`") and a missing qualifier on the Gemini CLI date. Both fixed.

Re-review: approved. The macOS run on 2026-12-22 confirmed the same five setups.
