# 0007: Warning level for doctor checks

Status: Accepted
Date: 2026-12-17

## Context

Every doctor check returns `{ id, ok, message, fix }`, and any failed check makes `pctl doctor` exit
with 1, which is what CI relies on. Planned checks are advisory: a newer kit version exists, a GitHub
Action is not pinned, a loop session combines private data, untrusted content and an exfiltration
channel. Failing CI for them would push users to switch the checks off; leaving them out would hide
the signal.

## Options considered

1. Keep a single level and make advisory checks pass with a note: hides the signal.
2. Make advisory checks fail: CI breaks for reasons outside the change under review, for example a
   new release on npm.
3. Add an optional `level` field. Absent means `error`; `"warn"` is reported with its own label and
   fix but does not change the exit code.

## Decision

Option 3. The contract becomes `{ id, ok, message, fix, level? }`. `--json` output includes the
level. A warning still carries an exact `fix`.

## Consequences

- `formatReport` and the localized messages gain a warning label in `en` and `pt-BR`.
- Existing checks are unchanged; only new advisory checks use `"warn"`.
- A future `--strict` flag can turn warnings into failures for teams that want it.
