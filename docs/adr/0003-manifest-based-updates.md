# 0003: Manifest-based updates

Status: Accepted
Date: 2026-12-17
Amended by: ADR 0010 (adoption, copies, edited blocks, JSON files and notices)

## Context

Repositories that ran `pctl init` keep the templates of that day. The kit changes often, nothing
tells users a new version exists, and re-running `init --force` would overwrite their edits. See
the design in `docs/superpowers/specs/2026-12-17-verified-loop-update-security-design.md`, section 5.

## Options considered

1. Re-run `init --force`: simple, destroys user edits.
2. Copier-style three-way merge: regenerate the old template, diff against the project, apply the
   new template. Robust, but needs a diff and merge engine (a dependency or several hundred lines).
3. Install manifest with hashes plus managed blocks: files the kit owns are replaced only if their
   hash still matches what was installed; files the user owns are touched only inside
   `pctl:begin`/`pctl:end` regions; anything else becomes a `.pctl-new` file and a reported
   conflict.

## Decision

Option 3. `pctl init` writes `.pctl/manifest.json` with `kitVersion` and a SHA-256 per installed
file. `pctl update` is a dry run by default and applies with `--apply`.

This ADR defines "user file" for the rule "never overwrite a user file without `--force`": a file
absent from the manifest, an `owned` file whose hash differs from the recorded one, and every byte of
a `managed-blocks` file outside its markers. `update` writes only to unedited `owned` files and
inside markers; it never writes to a user file, with or without `--force`.

`pctl doctor` reports a new version from the npm registry as a warning (timeout, daily cache, off in
CI and on request; ADR 0007). The agent is told through a Claude Code `SessionStart` hook that runs
only the already installed binary and never downloads a new one or, where no hook exists, through
the `resume` and `help` skills. `update` runs from the published package and does not need `git`.

## Consequences

- User edits are never overwritten; the worst case is a conflict file the `update-harness` skill
  helps resolve.
- Every template that a user is expected to edit needs managed-block markers, in both locales.
- Repositories installed before this change need one `update --adopt`.
- Every release needs upgrade notes in `CHANGELOG.md`, enforced by a test.
- `.pctl/` holds only committed, shareable state; machine and run state live elsewhere.
