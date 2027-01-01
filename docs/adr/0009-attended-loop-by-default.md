# 0009: The loop keeps the agent's permission checks; isolation is recommended, not required

Status: Accepted
Date: 2026-12-19
Amended by: ADR 0014 (no pause after each card by default, and no option needed on every run for that; a refused
action never waits for a person)

Amends two accepted decisions:

- ADR 0004: the agent session and the quality gate may run on the host **without a sandbox layer**.
  ADR 0004 requires one for both. Its other verification rules do not change.
- ADR 0005: unattended mode no longer refuses to start without a sandbox layer; WSL 2 is no longer
  the preferred layer on Windows; the agent's own sandbox no longer counts as a layer;
  `--i-accept-no-sandbox` is dropped. Detection still runs on the host and never trusts a value the
  agent can set.

## Context

ADR 0005 makes isolation mandatory for `pctl loop` and, on Windows, prefers WSL 2 with `ai-jail`.
For the people this kit is for, who are not necessarily developers, that makes a Linux or container
setup the first step.

How existing loops handle it, read on 2026-12-18 and 2026-12-19:

- Ralph, <https://ghuntley.com/ralph/>: "In its purest form, Ralph is a Bash loop" that feeds the
  same prompt to a new session each time. The playbook,
  <https://github.com/ghuntley/how-to-ralph-wiggum>, runs it with `--dangerously-skip-permissions`,
  which "bypasses Claude's permission system entirely - so a sandbox becomes your only security
  boundary". It recommends a sandbox; the loop does not check for one.
- `bmad-loop`, <https://github.com/bmad-code-org/bmad-loop> (README and
  `docs/reference/configuration.md`): a deterministic orchestrator close to ADR
  0004. By default it launches agents with their permission checks bypassed. A `sandboxed` mode
  denies instead of prompting, for Claude Code and Codex on Linux and macOS only. Worktree isolation
  is optional and keeps attempts off the main checkout; it does not confine the process.
- `bmalph`, <https://github.com/LarsCowe/bmalph>: runs Claude Code with `bypassPermissions` by
  default; on Windows it needs Git Bash or WSL.

None of the three documents read makes isolation a requirement. The need for it comes mostly from
turning the agent's permission checks off. Both first-class agents now have a mode that keeps them
on without prompting:

- Claude Code, <https://code.claude.com/docs/en/permission-modes>: in `auto` mode a classifier
  "reviews actions before they run and blocks the ones it judges risky". Available on all plans
  with a supported model, unless an administrator turns it off, and in `claude -p`. It "reduces
  permission prompts but does not guarantee safety". Limits stated in a prompt can be lost; the
  page says to use a deny rule. Two defaults matter here: it allows "Pushing to any branch of the
  repository you're working in, including the default branch", and "Reading `.env` and sending
  credentials to their matching API". Deny rules block commands "as written"; with Code Mode on,
  Claude can run commands "in forms the rules don't match".
- Claude Code, <https://code.claude.com/docs/en/sandbox-environments>: for unattended runs in `auto`
  mode, "an isolation boundary still adds defense in depth" and "is not required the way it is for
  `--dangerously-skip-permissions`". The same page still lists a container, a VM or the sandbox
  runtime as the choice for unattended work.
- Antigravity, <https://antigravity.google/docs/cli/headless>: `agy -p` runs in `auto` mode where
  available; an action that still needs approval is "soft-denied: the run continues, exits `0`",
  with a notice on `stderr`. <https://antigravity.google/docs/cli/sandbox>: `auto` mode is for
  personal accounts and needs the sandbox to be available, which on Windows means Windows 11 24H2
  with the August 2026 update, or later. Commands that cannot run inside the sandbox run outside it
  without prompting when the agent judges them safe and reversible.

## Options considered

1. Keep ADR 0005: strongest protection, but we expect many people to stop at the setup (not
   measured).
2. Skip permissions and recommend a sandbox, as the loops above do: simplest, but a person who
   ignores the advice has no protection at all.
3. Require proven isolation only for unattended mode, with an agent that cannot run commands in
   attended mode (the first draft of this ADR): stricter than any loop read, no agent shown to
   qualify, and an agent that cannot run the tests it writes.
4. Deny instead of prompting, inside the agent's sandbox, as the `sandboxed` mode of `bmad-loop`
   does: stronger than a classifier, but not available for Claude Code on native Windows.
5. Keep the agent's permission checks on in every mode, recommend isolation, and require it only to
   turn the checks off.

## Decision

Option 5. Three levels, the same command:

| Level | Permission mode | Pauses | Isolation |
| ----- | --------------- | ------ | --------- |
| Attended (default) | `auto` | after every card | not required |
| Unattended (opt-in) | `auto` | only on the stops of the design, 6.2 and 6.3 | recommended |
| Unattended, isolated (opt-in) | `auto`, or permissions skipped | same as above | required and detected |

- **Needs** Node.js, `git` and the agent. No WSL, container or Bash on Windows.
- **Limits in every level.** Work happens on a loop branch, within the limits of attempts, time and
  cost of the design. The adapter passes deny rules for `git commit`, `git push`, secret files and
  protected paths. These rules match the text of a command and can be bypassed, so they are not the
  only control:
  - the agent session runs without the credentials to push, as far as the system allows;
  - `pctl` records `HEAD`, the local and remote branches and the remote configuration before each
    session, compares them after it, and stops the run if any changed. When only a remote branch
    changed, it says that another person may have pushed;
  - `pctl` verifies changed files, protected paths and the secret scan before running the gate, and
    an independent session reviews;
  - the documentation recommends branch protection on the forge. Merging stays with the person.
- **Skipping permissions** (`bypassPermissions`, `--dangerously-skip-permissions`) is refused unless
  `pctl` detects a container, a virtual machine or `ai-jail` around the agent and the gate. Claude
  Code's sandbox runtime, a research preview without native Windows support, may be added once a
  detection test exists.
- **Consent comes from a person.** Attended mode and the first consent need an interactive
  terminal; without one `pctl` refuses to start. The first attended run in a repository says in
  plain language that the agent and the tests run on this computer and can reach its files, network
  and credentials. The first unattended run without isolation adds what could go wrong and asks for
  a typed confirmation. `pctl` refuses to start from inside a session it launched.
- The stored consent is a record, not a security barrier. It never turns unattended mode on by
  itself: the explicit option is needed on every run, and every run without isolation prints a
  one-line warning.
- **When `auto` mode is not available**, only the attended level is offered, and the agent may edit
  project files but not run commands. The adapter removes or denies the shell tools explicitly,
  because `dontAsk` still runs read-only commands and whatever the person already allowed. `pctl`
  runs the gate and passes its output to the next attempt.
- `probe()` tests the deny rules, and the shell block where it applies, in the mode used and with
  the person's real settings. An agent that fails is not offered.

Running in the cloud is not part of 0.3 and needs its own ADR on cost, secrets and untrusted input.

## Consequences

- Anyone who can run `pctl init` and has `git` can run the loop, on the three systems.
- Less protection than ADR 0005. A classifier is a filter, not a wall: it can be wrong, and deny
  rules do not see what a script does once it runs. Without isolation, both the agent's own
  commands and the gate, which executes code the agent wrote, have the person's files, network and
  credentials within reach. A push that gets through is detected, not undone. The documentation
  must say so and recommend isolation for repositories with valuable credentials or untrusted
  content.
- The pause after each card limits how far a mistake travels. It does not make a person who is not a
  developer able to judge a diff; the gate and the review session remain the check on quality.
- Exit code 0 from `agy -p` is not evidence of success: the adapter must read `stderr`.
- Without `--bare`, `claude -p` loads the project's hooks and MCP servers without asking
  (<https://code.claude.com/docs/en/headless>); with it, the subscription login is not used. The 0.3
  plan must say how the adapter handles them.
- Classifier requests that Claude Code sends itself count toward token usage on Enterprise plans and
  API accounts, so they count toward the budget of a run.
- Open before the 0.3 plan is accepted [SOURCE REQUIRED]: deny rules for `agy -p`; how to run each
  agent without push credentials on the three systems; how each isolation layer, and a session
  launched by `pctl`, is detected.
- `AGENTS.md` (project constraints), ADR 0004 and ADR 0005 point to this ADR, and the design follows
  it from its 2026-12-19 revision on.
