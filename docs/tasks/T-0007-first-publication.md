# Task: T-0007 First publication and trusted publishing (maintainer)

Status: In progress
Date: 2026-12-17

## Persona

The maintainer, acting in the browser on npmjs.com and GitHub. Not for an agent.

## Context

- Why this task exists: npm only allows a trusted publisher for a package that already exists, and
  the configuration must complete a publish within 2 days.
- Input data: plan T-0007; https://docs.npmjs.com/trusted-publishers;
  https://docs.npmjs.com/cli/v12/commands/npm-trust.

## Task

Follow the plan, T-0007, steps 1 to 8, after T-0001 to T-0006 and T-0008 to T-0010 are merged.

## Limits

- Constraints: configure the trusted publisher only when 0.1.1 is ready to tag.
- Acceptance criteria:
  - [x] `pctl-kit@0.1.0` on npm (check: `npm view pctl-kit@0.1.0 version`)
  - [x] `pctl-kit@0.1.1` published by the workflow with provenance
    (check: `npm audit signatures` in a scratch project)
  - [ ] token publishing disallowed (check: npm package settings)
  - [x] `npx pctl-kit@0.1.1 init --yes` and `doctor` pass in an empty folder (check: those commands)

## Notes

- 2026-12-31: `pctl-kit@0.1.1` published by the workflow after the maintainer's approval, inside the 2-day
  window. `npm audit signatures` reported one verified registry signature and one verified attestation; the
  provenance names `release.yml`, the tag `v0.1.1` and commit `7ea94ac`. The 43 files of the package are
  equal to the tag. `init --yes` and `doctor` passed from the registry in an empty folder (macOS).
- The registry answered 404 for the new version for a little over a minute after the publish step succeeded.
- Pending (maintainer): step 7, require two-factor authentication and disallow tokens.
