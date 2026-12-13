# Progress

## Now

- 0.1: CLI skeleton (`init`, `doctor`, `sync`, `detect`), core templates, tests, CI.

## Next

- Publish `pctl-kit` to npm and set up trusted publishing.
- 0.2: `pctl update` with managed blocks.
- 0.3: stack pack format and the first packs.

## Log

| Date | What changed | Verified how |
| ---- | ------------ | ------------ |
| 2026-12-02 | Initial skeleton and vision | `npm test`; `node bin/pctl.mjs doctor` |
| 2026-12-02 | 0.0.2: Node >= 22 (20 is end of life), CI on Node 22/24/26, actions v7 pinned by commit SHA; `help` skill | `npm test`; CI run |
| 2026-12-02 | Security and accessibility guides; qa-reviewer with attack checklist (both generalized from a real project) | `npm test`; CI run |
| 2026-12-12 | Two-layer config (`pctl.json`, `pctl.local.json`), `en`/`pt-BR` bundled templates with parity tests, project-language & OS/shell detection, interactive `init` wizard & flags, localized `doctor` output, ADR 0002 | `npm test`; `node bin/pctl.mjs doctor` |
| 2026-12-13 | Rebranded to `pctl-kit` (`pctl`) and simplified templates to the 4-pillar PCTL framework (Persona, Context, Task, Limits) | `npm test`; `node bin/pctl.mjs doctor` |
