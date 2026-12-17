# Security policy

## Supported versions

`pctl-kit` is in 0.x. Only the latest published minor version receives security fixes; upgrade with
`npx pctl-kit@latest`. Older versions are not patched.

## What is in scope

- The `pctl` CLI in this repository and the package published on npm as `pctl-kit`.
- The files `pctl init` installs in other repositories (templates, skills, agent settings), when they
  weaken a project's security: for example a permission rule that fails to block reading secrets, or
  a skill that tells an agent to run something unsafe.
- The release process (`.github/workflows/`), including the provenance of published versions.

Vulnerabilities in the agents themselves (Claude Code, Antigravity and others) or in a project's own
code belong to those projects.

## How to report

Report privately through GitHub: open the **Security** tab of
[pctl-dev/pctl-kit](https://github.com/pctl-dev/pctl-kit) and choose **Report a vulnerability**.
Please do not open a public issue, pull request or discussion for a vulnerability.

Include what you can: the version (`pctl --version`), the command or template involved, the
operating system and shell, the steps to reproduce, and the impact you expect.

## What to expect

- Acknowledgement of the report, normally within 7 days.
- An assessment and, if confirmed, a fix in a new release, with upgrade notes in `CHANGELOG.md`.
- A GitHub security advisory once a fix is available, crediting you unless you prefer otherwise.

This is a small project maintained in spare time; the dates above are a goal, not a contract.

## Secrets

The harness never needs your secrets. `pctl` reads only the project's files, makes no network
calls except where the documentation says so, and the installed `.gitignore` and agent settings
keep `.env` files and keys out of git and out of the agent's reach. If you find a case where that is
not true, it is in scope.
