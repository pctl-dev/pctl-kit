# Task: T-0014 Install manifest

Status: In progress
Date: 2026-12-24

## Persona

Maintainer of an installer that must know, months later, which files it wrote and which were edited.

## Context

- Why this task exists: without a record of what `init` installed, no update can tell a user's file from the kit's.
- Input data: `docs/superpowers/plans/2026-12-24-update-0.2.md`, sections "Manifest" and T-0014; ADR 0003; ADR 0010; `src/init.mjs`.

## Task

Follow the plan, T-0014.

## Limits

- Constraints: the files `init` creates today stay byte-identical; a kept user file is never listed.
- Acceptance criteria:
  - [ ] `init` in an empty folder lists every created template file (check: `npm test`)
  - [ ] a user file that `init` kept is absent from the manifest (check: `npm test`)
  - [ ] `init` writes nothing through a link (check: `npm test`)
  - [ ] a missing, invalid or newer manifest gives an exact next step, not a crash (check: `npm test`)

## Notes

Paused on 2027-01-01, with the code written and not finished. Decisions taken while writing it:

- `init` writes no manifest where the harness was already installed without one (`pctl.json` or `adapt-harness` is
  there): a list with only the missing files would look complete. `doctor` then points to `update --adopt`.
- A file that `init` writes always gets a new entry, also when it was deleted or with `--force`; other entries do not
  change. `kitVersion` changes only with `--force`.
- `AGENTS.md` and the other files with blocks are listed with no block until T-0016.
- The fix of `doctor` names `update --adopt`, which only exists after T-0018: no release before that.

Left to do:

1. Three tests fail: a `pt-BR` message that the accent check refuses; the list of commands accepted in a `fix`
   (`update`, `doctor`); and this repository's own `doctor`, which now warns that it has no manifest. The last one
   stays as an expected warning until T-0018, where this repository adopts its files.
2. Write `test/manifest.test.mjs`, one test per acceptance criterion, and try to break it.
3. Compare the output of `init` with the one of `main`, in both locales: it must be the same, plus the manifest.
4. `CHANGELOG.md`, both getting-started guides, the vision, T-0018 and `PROGRESS.md`.
5. Independent review, then the pull request.
