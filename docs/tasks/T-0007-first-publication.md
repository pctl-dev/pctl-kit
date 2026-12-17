# Task: T-0007 First publication and trusted publishing (maintainer)

Status: Proposed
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
  - [ ] `pctl-kit@0.1.0` on npm (check: `npm view pctl-kit@0.1.0 version`)
  - [ ] `pctl-kit@0.1.1` published by the workflow with provenance
    (check: `npm audit signatures` in a scratch project)
  - [ ] token publishing disallowed (check: npm package settings)
  - [ ] `npx pctl-kit@0.1.1 init --yes` and `doctor` pass in an empty folder (check: those commands)

## Notes
