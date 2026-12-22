# 0008: Antigravity reads AGENTS.md directly

Status: Accepted
Date: 2026-12-17

## Context

The harness keeps the rules in `AGENTS.md` and ships a `GEMINI.md` whose first line is
`@AGENTS.md`, on the assumption that Antigravity follows that line as an import. The doctor check
`import-gemini.md` passed as soon as the line was present. The maintainer had seen `agy` on Windows
ignore an `@` import in a user-level `GEMINI.md`, which raised the question for project files
(T-0009).

Sources read on 2026-12-17:

- Antigravity rules documentation, <https://antigravity.google/docs/rules>: `AGENTS.md`,
  `GEMINI.md`, `.agents/AGENTS.md`, `.agents/GEMINI.md` and `.agents/rules/*.md` are read "in the
  folder where you start `agy` or any parent folder up to the repository root"; rules are
  cumulative; a bare `@filename` "does not inline file contents", while `@[label](path)` does; each
  rule file has a 24,000-byte limit.
- Gemini CLI documentation, <https://geminicli.com/docs/cli/gemini-md/>: `@file.md` in `GEMINI.md`
  imports the file; `GEMINI.md` is the default context file name. The page states that, for unpaid
  tier and Google One users, Gemini CLI was replaced by Antigravity CLI on 2026-06-18.

Experiments with `agy` 1.6.0 on Windows 11 and `agy` 1.5.23 on macOS 26.6, recorded in T-0009:
`AGENTS.md` alone is loaded, also from a subfolder; a bare `@RULES.md` in `GEMINI.md` loads
nothing; `@[rules](RULES.md)` loads the file; an `AGENTS.md` over 24,000 bytes (30,069 bytes on
Windows; 30,042 bytes on macOS) is cut at the limit and a rule at its end is lost.

## Options considered

1. Keep `GEMINI.md` as it is and change nothing: the setup works, but for a different reason than
   the one documented, and the real failure (a long `AGENTS.md`) is not checked.
2. Switch `GEMINI.md` to `@[AGENTS](AGENTS.md)`: Antigravity would load the rules twice, once from
   `AGENTS.md` and once inlined, spending the shared rules budget.
3. Remove `GEMINI.md`: Antigravity is unaffected, but Gemini CLI users lose the import, and
   `detect` uses the file to recognize Antigravity projects.
4. Keep the bare `@AGENTS.md` line, say in the template that Antigravity reads `AGENTS.md` itself,
   and check what can actually break: the size of `AGENTS.md` in bytes.

## Decision

Option 4. `GEMINI.md` keeps `@AGENTS.md`, which imports the rules for Gemini CLI and is only a file
reference for Antigravity, so nothing is loaded twice. A new doctor check, `agents-md-bytes`, fails
when `AGENTS.md` exceeds 24,000 bytes. The `import-gemini.md` check stays, for Gemini CLI.

## Consequences

- A green `doctor` means `AGENTS.md` is not cut by the 24,000-byte limit. It does not guarantee the
  file is inlined: when global and `always_on` rules together exceed the 20,000-token budget,
  Antigravity "demotes the largest rule files from inline text to lightweight pointers", and the
  limit is counted after `@[label](path)` includes are expanded. `doctor` sees neither; both stay
  open in T-0009.
- The 150-line limit and the 24,000-byte limit are independent: long lines can pass the first and
  fail the second.
- The experiments cover Windows 11 and macOS 26.6, with identical results (Linux was not run
  separately; Antigravity documents no OS differences). If a future release or OS differs, this
  ADR is revised.
- If Antigravity changes its limit or its file list, the check and this ADR change with it; the
  sources above are the ones to re-read.
