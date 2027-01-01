# 0004: Verified loop with a deterministic orchestrator

Status: Accepted
Date: 2026-12-17
Amended by: ADR 0009 (the agent session and the quality gate may run without a sandbox layer), ADR 0014
(where to deliver is asked once, at the first consent)

## Context

Users want an agent to work through a backlog unattended. Existing loops either let a model run
and judge its own checks (the weakness reported by Abdo and Brom, arXiv:2611.05094) or are tied to
one agent. See the design, section 6.

## Options considered

1. Ship skills that tell the agent to loop: no code, but the model orchestrates and grades itself.
2. Depend on an external loop (BMAD's `bmad-loop`, Ralph scripts): less to build, but couples PCTL
   to another method's artefacts and gives no control over verification.
3. `pctl loop`: a Node orchestrator with no model inside. One task card per iteration, a fresh agent
   session for each of plan, build and review, verification (declared files, protected paths, diff
   size, quality gate, secret scan) done by `pctl`, autonomy limited by the card's risk class.

## Decision

Option 3, with Claude Code and Antigravity as first-class adapters and a documented adapter contract
for others.

- The model that did the work never decides it is done. Acceptance needs the checks run by `pctl`
  and an independent review session that can only veto. Merging the pull request is the human gate.
- The card, `pctl.json` and the gate command are read from the base commit of the iteration. A change
  to a protected path (the card, configuration, `.pctl/`, `.agents/`, agent folders, CI workflows)
  stops the card for a human.
- The agent never runs `git commit` or `git push`. `pctl` commits once per card on its own branch. On
  opt-in (`loop.deliver: "pull-request"`) it pushes that branch and opens a pull request or merge
  request; it never pushes the default branch, never force-pushes and never merges.
- The orchestrator runs on the host; agent sessions and the quality gate run inside a sandbox layer
  (ADR 0005). Credentials and run state stay on the host, outside the working tree.
- Notifications (generic webhook and Telegram) report stops and results. Approval stays in the forge;
  approving from a chat app needs its own ADR.

## Consequences

- The verification criteria are the same whichever agent runs; whether outcomes improve is measured
  by the evaluation workstream, not assumed.
- Token cost is higher than a single long session; budgets per card and per run are mandatory.
- Task cards gain machine-readable front matter, parsed without a YAML library, and acceptance
  criteria name their check in a fixed form.
- `pctl loop` requires `git`.
- Adapters break when agent CLIs change; `doctor --loop` probes them before every run.
