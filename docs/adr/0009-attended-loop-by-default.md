# 0009: The loop is attended by default; unattended mode needs isolation, not WSL

Status: Proposed
Date: 2026-12-18

Amends two accepted decisions:

- ADR 0004: in attended mode the agent session and the quality gate run on the host **without a
  sandbox layer**. ADR 0004 requires one for both. Its other verification rules do not change.
- ADR 0005: the sandbox layers accepted for unattended mode, and their order of preference.

## Context

ADR 0005 lists WSL 2 with `ai-jail` as the preferred layer on Windows and refuses to run without a
layer. For the people this kit is for, who are not necessarily developers, that makes a Linux
installation the first step of `pctl loop`. The design had left native Windows support of each
agent's sandbox as `[SOURCE REQUIRED]`; it was read on 2026-12-18:

- Codex, <https://learn.chatgpt.com/docs/windows/windows-sandbox.md>: "Use the native Windows sandbox
  by default." The recommended `mxc` implementation needs no administrator-approved setup, on
  devices that support it: Windows 11 24H2 (build 26100.9278) or 25H2 (build 26200.9278), still
  "rolling out"; standalone CLI use needs `prefer_mxc = true`.
- Antigravity, <https://antigravity.google/docs/cli/sandbox>: on Windows, commands run in an
  AppContainer, which "Requires Windows 11 24H2 or later with the August 2026 update or later".
  `auto` mode turns the sandbox on, but also decides which commands run outside it: "safe, reversible
  commands run without prompting". Where the sandbox is unavailable, `--sandbox` has "no effect".
  <https://antigravity.google/docs/cli/headless>: since v1.5.7, `agy -p` runs in `auto` mode where
  available. An action that needs approval is "soft-denied: the run continues, exits `0`", with a
  notice on `stderr`.
- Claude Code, <https://code.claude.com/docs/en/sandboxing>: "Bash sandboxing runs on macOS, Linux,
  and WSL2."
  <https://code.claude.com/docs/en/sandbox-environments>: the sandboxed Bash tool on its own "is not
  sufficient for fully unattended runs"; for those the page lists a dev container, a container or
  VM, or the sandbox runtime.
- Claude Code, <https://code.claude.com/docs/en/headless>: in `dontAsk` mode, "Claude Code denies
  every call that would otherwise prompt", "though a mod you installed can still approve some of those
  calls". Read-only commands and anything the user's settings already allow still run. So the mode
  alone does not mean "no shell, no network".

So WSL is one way to get isolation on Windows, not the requirement itself, and an agent's own
sandbox is not equally strong, or equally recommended, across agents.

## Options considered

1. Keep ADR 0005 as it is: strong isolation, but we expect many Windows users to stop there (not
   measured).
2. Drop the isolation requirement: universal, but an unattended agent could damage files or leak
   secrets with nobody watching.
3. Run the loop only in the cloud: the user's machine stops mattering, but it adds cost, accounts,
   repository secrets and exposure to prompt injection.
4. Two modes: attended by default, with no extra requirement; unattended only where isolation is
   detected.

## Decision

Option 4.

**Attended (default).** Needs Node.js, `git` and the agent, on Linux, macOS and Windows.

- One card at a time. `pctl` stops after each card, says in plain language what changed and what was
  checked, and continues only when the person says so. Without an interactive terminal it refuses to
  start.
- The agent may read and edit files in the project but not run shell commands or use the network;
  anything else is denied, not asked. The adapter blocks shell, network, MCP servers and hooks
  explicitly and limits edits to the project; it does not rely on a permission mode's defaults.
  `probe()` tests each denial with the person's real settings, and an agent that fails one is not
  offered.
- `pctl` checks declared files, protected paths and the secret scan before it runs the quality gate.
  It names the gate command and asks before running it, on every card.

**Unattended (opt-in).** Offered only when `pctl` detects isolation on the host.

- Accepted: `ai-jail` (also inside WSL 2), a container or a virtual machine, when it contains both the
  agent and the gate. WSL 2 by itself is not accepted as a layer.
- The agent's own sandbox is accepted, with a warning on every run, only when its documentation says
  it is suitable for unattended runs or a detection test proves the confinement, including that no
  command leaves it without approval. Silence in the documentation is not approval. None has been
  shown to qualify yet.
- Claude Code's sandbox runtime, a research preview without native Windows support, is a candidate
  for Linux and macOS, subject to the same test.
- No layer is preferred because of the operating system.
- For Claude Code, its sandboxed Bash tool alone therefore does not qualify, on any system.
- When no isolation is found, `pctl` says so in one sentence and offers the attended mode. It does
  not tell the person to install WSL as the next step.
- `--i-accept-no-sandbox` keeps the meaning given in ADR 0005.

**Cloud.** Not part of 0.3. It needs its own ADR on cost, secrets and untrusted input.

Attended mode ships first; unattended mode follows once each layer has a detection test.

## Consequences

- The first run needs nothing beyond what `pctl init` already needs, plus `git`.
- Attended mode is less protected than ADR 0004 intended. The quality gate runs on the person's
  machine and executes code the agent wrote, with that person's files, network and credentials within
  reach, as in an ordinary interactive session. The documentation and the prompt before the gate must
  say so.
- A person who is not a developer cannot judge a diff. The stop limits how far a mistake travels; it
  does not replace the gate or the independent review session.
- Without shell access the agent cannot run tests while it works, so more attempts may be needed.
  `pctl` passes the gate output to the next attempt.
- Exit code 0 from `agy -p` is not evidence of success: the adapter must read `stderr`.
- Open before the 0.3 plan is accepted: how `claude -p` and `agy -p` can each be made to deny shell,
  network, MCP servers and hooks; how each isolation layer is detected; and whether Codex and
  Antigravity state that their sandbox is enough for unattended runs. [SOURCE REQUIRED] Known limit
  for Claude Code: without `--bare`, `claude -p` loads the project's hooks and MCP servers; with it,
  the subscription login is not used.
- If accepted, `AGENTS.md` (project constraints), ADR 0004 and ADR 0005 get a pointer to this ADR.
