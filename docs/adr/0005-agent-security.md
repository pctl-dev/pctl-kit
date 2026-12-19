# 0005: Agent security posture for unattended mode

Status: Accepted
Date: 2026-12-17
Amended by: ADR 0009 (isolation is recommended, and required only to skip the agent's permission
checks; the order of layers, the native-sandbox last resort, `--i-accept-no-sandbox` and the Windows
exception below no longer apply)

## Context

Unattended agents raise the cost of any mistake: a compromised dependency, a prompt injection or a
destructive command runs with nobody watching. See the design, sections 7.1 and 7.3.
Cryptography, first proposed in this ADR, moved to ADR 0006.

## Options considered

1. Build a PCTL sandbox: full control, but sandboxing is OS-specific, security-critical work outside
   the scope of a small CLI with no dependencies.
2. Rely only on each agent's own sandbox: zero work, but protection changes with the agent and some
   sandboxes offer opt-out escape hatches.
3. Require a sandbox layer for unattended mode, preferably outside the agent (`ai-jail`, WSL 2 with
   `ai-jail`, or a devcontainer), with the agent's native sandbox accepted only as a warned last
   resort, detected by `pctl` on the host. Add agent-era checks (Docker socket, lethal trifecta,
   pinned actions, hashed third-party skills, hooks that never download new code).

## Decision

Option 3. PCTL requires and detects; it does not implement isolation.

- Linux and macOS: `ai-jail`, then devcontainer, then the agent's native sandbox.
- Windows: WSL 2 with `ai-jail`, then devcontainer, then the agent's native sandbox with an explicit
  warning on every run.
- Detection runs on the host before any agent session and never trusts a value the agent can set.
- `--i-accept-no-sandbox` exists for disposable virtual machines and prints the risk on every run.

This ADR amends the repository constraint "must run identically on Linux, macOS and Windows" for
unattended mode only: on Windows it needs WSL 2 or a container, or runs with a weaker, warned layer.
Every other command keeps running natively on all three systems.

## Consequences

- Interactive use is unchanged on every system.
- How each layer is detected, and which agent sandboxes work natively on Windows, must be verified
  in official documentation before 0.3 depends on it.
- The guides cite external tools by name; `CREDITS.md` and `docs/references.md` credit them.
