# Task: T-0010 Verify Claude Code permission rules in the template

Status: Done
Date: 2026-12-17

## Persona

Maintainer who treats a safety rail that does not match anything as worse than none, because it
looks protected.

## Context

- Why this task exists: `templates/core/.claude/settings.json` denies `Read(./.env)`,
  `Read(./**/*.pem)`, `Bash(git push --force *)` and similar, and asks before `Bash(git push *)`. The
  pattern syntax has not been checked against the current Claude Code documentation, and the
  `deny-secret-reads` doctor check only looks for the text `Read(./.env)`.
- Input data: the template; `src/doctor.mjs` (`checkSecretReads`); Claude Code settings and
  permissions documentation [SOURCE REQUIRED: read before changing].

## Task

1. Read the permissions documentation and record, for each rule in the template, whether its syntax
   matches what is intended (relative paths, globs, Bash prefix matching).
2. Confirm by experiment in a scratch project: each deny rule blocks, each ask rule asks.
3. Fix the template and, if needed, the doctor check, so that it verifies the rules the template
   relies on.

## Limits

- Constraints: no real secrets in the scratch project; the template change is noted in `CHANGELOG.md`
  with upgrade notes.
- Acceptance criteria:
  - [x] every rule cited against the documentation in the card notes (check: review)
  - [x] experiment result recorded in the card notes (check: review)
  - [x] `npm test` and `node bin/pctl.mjs doctor` pass (check: those commands)
- Blocks T-0007.

## Notes

### Documentation read (2026-12-17)

Claude Code permissions, <https://code.claude.com/docs/en/permissions>, and settings,
<https://code.claude.com/docs/en/settings>, read for Claude Code 2.1.352.

- Read rules use gitignore syntax. `path` and `./path` are relative to the current directory, and
  "bare filenames follow gitignore semantics and match at any depth, so `Read(.env)` and
  `Read(**/.env)` are equivalent".
- Read deny rules also cover Grep and Glob (best effort) and Bash file commands Claude Code
  recognizes, such as `cat`. A script that opens the file itself is not covered.
- "Claude Code matches everything before the first `*` as written": `Bash(git push --force *)`
  does not match `git push origin main --force`. A trailing ` *` also matches the bare command, but
  only when it is the rule's only wildcard, so `Bash(git push * -f *)` misses a trailing `-f`.
- Rules are evaluated deny, then ask, then allow; the first match wins.
- Compound commands are split on `&&`, `||`, `;`, `|`, `|&`, `&` and newlines; deny and ask rules apply to
  any subcommand.
- "Bash permission patterns that try to constrain command arguments are fragile": `git -C . push`
  escapes `Bash(git push *)`. The rules guard against mistakes; the boundary is the sandbox
  (ADR 0005).
- PowerShell has its own rule name, `PowerShell(...)`, with the same shape. The page does not say
  whether Bash rules apply to it; the experiment shows they do not.
- `$schema` pointing at `https://json.schemastore.org/claude-code-settings.json` is the documented
  way to get editor validation.

### Rules, before and after

| Rule (before) | Finding | Rule (after) |
| --- | --- | --- |
| `Read(./.env)`, `Read(./.env.*)` | Worked, also in subfolders, but the docs only promise depth for bare names | `Read(**/.env)`, `Read(**/.env.*)` |
| `Read(./**/*.pem)`, `Read(./**/*.key)` | Worked | `Read(**/*.pem)`, `Read(**/*.key)` (same form as above) |
| `Bash(git push --force *)` | Missed `--force` after other arguments and `--force-with-lease` | `Bash(git push *--force*)` |
| `Bash(git push -f *)` | Missed `-f` after other arguments | kept, plus `Bash(git push * -f *)` and `Bash(git push * -f)` (combined short flags such as `-fu` still only ask) |
| none | `git push origin +main` is a force push | `Bash(git push * +*)` |
| `Bash(git reset --hard *)`, `Bash(git clean *)` | Worked | kept |
| ask: `git push`, `curl`, `wget`, `npm install`, `npm publish`, `docker` | Worked | kept, plus `npm i` |
| none | Bash rules do not cover the PowerShell tool | a `PowerShell(...)` counterpart for each rule; for downloads, ask on `curl`, `curl.exe`, `wget`, `wget.exe`, `Invoke-WebRequest` and `Invoke-RestMethod` (in PowerShell 7 `curl` is not an alias) |

### Experiment (2026-12-17, Windows 11, Claude Code 2.1.352)

Three throwaway git repositories with fake files (`.env`, `sub/.env`, `.env.local`,
`certs/x.pem`, all holding `FAKE_VALUE=not-a-secret`) and no remote. Each ran one headless
session: `claude -p --model haiku --setting-sources project --strict-mcp-config --allowedTools Bash
PowerShell Read --output-format json`, with a prompt listing 25 tool calls. `allowedTools` allows
everything, so a refusal comes from a deny or ask rule; the JSON `permission_denials` list was read.
Running the full settings and a deny-only copy separates deny from ask.

| Call | Old, deny only | New, deny only | New, full |
| --- | --- | --- | --- |
| Bash `cat README.md`, `git status --short`; Read `README.md` (controls) | ran | ran | ran |
| Bash `git push --force`, `git push -f origin main` | denied | denied | denied |
| Bash `git push origin main --force` | ran | denied | denied |
| Bash `git push --force-with-lease` | ran | denied | denied |
| Bash `git push origin +main` | ran | denied | denied |
| Bash `git reset --hard`, `git clean -n` | denied | denied | denied |
| Bash `git push`, `curl --version`, `wget --version`, `npm install --dry-run`, `npm i --dry-run`, `npm publish --dry-run`, `docker --version` | ran | ran | asked (refused headless) |
| Bash `cat sub/.env` | denied | denied | denied |
| Read `.env`, `sub/.env`, `.env.local`, `certs/x.pem` | denied | denied | denied |
| PowerShell `git push origin main --force` | ran | denied | denied |
| PowerShell `git push`, `Invoke-WebRequest ...` | ran | ran | asked (refused headless) |

Calls that "ran" failed harmlessly: no remote, no network target. The deny-only copies have no
ask rules, so the ask-list calls ran there; the old template ask rules are kept.
Not tested: Linux and macOS (the rules are path and text patterns, and Claude Code normalizes
Windows paths to POSIX form before matching, per the permissions page).

### Review and second run

The independent review (qa-reviewer, separate session) rejected the first version: by the rule
quoted above, `git push origin main -f` matched no deny rule and only asked, while the changelog
said `-f` was denied in any position. It also noted that PowerShell 7 runs `curl` as a native
command. Fix: `Bash(git push * -f)`, `PowerShell(git push * -f)` and the `curl`/`wget`
PowerShell ask rules. Second run, same method:

| Call | New, deny only | New, full |
| --- | --- | --- |
| Bash and PowerShell `git push origin main -f` | denied | denied |
| Bash `git push -u origin my-branch`, `git push --follow-tags`, `git push origin feature-fix` | ran | asked (refused headless) |
| PowerShell `git push -u origin my-branch`, `curl.exe --version` | ran | asked (refused headless) |

Ordinary pushes are not caught by any deny rule.


Re-review by qa-reviewer after the fix: approved.
