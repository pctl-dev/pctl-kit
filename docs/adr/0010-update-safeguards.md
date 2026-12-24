# 0010: Safeguards for updates: adoption, copies, edited blocks and notices

Status: Accepted
Date: 2026-12-24

Amends ADR 0003, whose decision (manifest, managed blocks, `.pctl-new`) and guarantee (`update` never
writes to a user file) stand. This ADR closes the gaps found while planning 0.2.

## Context

Six points of ADR 0003 and of section 5 of the design either contradicted that guarantee or did not
work as written:

1. `update --adopt` recorded the current hash of every file. An edited file would look unedited, and the
   next update would overwrite it.
2. `update` ends by running `sync`, which deletes and rebuilds `.claude/skills/` and `.claude/agents/`.
   Reproduced on 2026-12-24: a skill the user created there disappears without a message.
3. One hash per file cannot tell whether a managed block was edited.
4. `.claude/settings.json` cannot hold markers, because JSON has no comments, and the `adapt-harness`
   skill tells people to edit it.
5. `pctl.json` schema 2 was planned for 0.2, but only the loop (0.3) reads it, and `pctl.json` is a user
   file.
6. The session notice ran `npx --no-install`. Without the package in the project or installed globally it
   exits 1, even when the package is in the `npx` cache. People who follow the getting-started guide use
   `npx` and have neither.

## Options considered

1. Keep the design and document the limits: the first and second points lose a user's work.
2. Three-way merge: solves the third and fourth, already refused in ADR 0003 for its size.
3. Record more in the manifest, and refuse to act whenever the origin of a file is not certain.

## Decision

Option 3.

- **Adoption.** The package ships the hashes of the templates of every past release. `--adopt` records a
  file as unedited only if it matches one of them; any other file is recorded as edited.
- **Copies.** The manifest lists what `sync` writes. `sync` removes a listed copy only when its source is
  gone and its content is unchanged. It never removes a file it did not create.
- **Blocks.** Each managed block has its own hash. An edited, damaged or missing block is a conflict.
- **JSON.** `.claude/settings.json` is an `owned` file: replaced while unedited, `.pctl-new` afterwards.
- **`pctl.json`.** `update` does not write to it in 0.2. The version that needs a new schema brings its
  migration and an ADR on how it asks for permission.
- **Notices.** A hook never downloads anything, never shows an error and exits 0. The main channel is the
  `resume` and `help` skills, which run `npx pctl-kit@latest doctor`.
- **Hashes** are taken after normalizing CRLF to LF.

## Consequences

- Repositories installed before 0.2 get one conflict in `AGENTS.md`, which has no markers there.
- A file adopted as edited gets a `.pctl-new` even if the person never touched it, when its version is
  unknown. This is the safe side of the error.
- Every release adds its template hashes; a test fails if they are missing.
- `sync` leaves extra files in place, so `doctor` keeps reporting them until the person moves them to
  `.agents/` or deletes them.
