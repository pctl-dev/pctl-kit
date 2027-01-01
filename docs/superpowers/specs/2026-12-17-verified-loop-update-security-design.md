# Verified Loop, Updates and Security Design

Status: Accepted
Date: 2026-12-17
Repository: pctl-kit
Decisions: ADR 0003 (updates), ADR 0004 (verified loop), ADR 0005 (agent security), ADR 0006
(crypto-agility), ADR 0007 (doctor warnings), ADR 0009 (attended loop by default), ADR 0010 (update
safeguards), ADR 0014 (the pull request is the human gate)

## 1. Intent and Why

`pctl-kit` installs a harness once. Three gaps now limit it:

1. **No reliable unattended work.** Users who want an agent to work through a backlog reach for
   external loops (BMAD's `bmad-loop`, Ralph-style bash loops). Those loops either let the model
   judge its own work or depend on one vendor's tooling.
2. **No updates.** Repositories that already imported the harness have no way to receive template
   changes, and nothing tells them a new version exists. The package is not yet on npm.
3. **Security stops at the application.** The security guide covers application risks, but not the
   risks that appear when an agent runs unattended (sandboxing, supply chain, data exfiltration),
   nor long-horizon cryptography (post-quantum migration).

`pctl-kit` is also its own reference implementation: this repository follows the PCTL workflow it
ships (task cards, ADRs, `PROGRESS.md`, a quality gate run by tooling), so that anyone evaluating
PCTL as a framework can read how it is used, not only how it is described.

### 1.1 Where the field stands (December 2026)

Spec-driven development (SDD) is the dominant framing for agentic coding, but the evidence behind it
is mixed, and the most useful recent work points past it:

- Thoughtworks' Technology Radar (April 2026) rates GitHub Spec Kit "Assess" and reports instruction
  bloat leading to context rot, overly verbose markdown and unnecessary defensive checks. Its earlier
  SDD entry warns that handcrafting detailed rules for AI does not scale.
- Abdo and Brom (arXiv:2611.05094, 2026) audited a gated SDD workflow for Claude Code in which almost
  every control was an instruction executed by the model it constrained. Their main finding is that
  the orchestrator ran and judged its own checks. Their (untested) recommendations: run checks in
  tooling with content hashes and stops the model cannot override, build reviewer prompts in tooling,
  and require approval for tasks added during execution.
- Elyasaf, Farchi and Ziskind (arXiv:2612.00410, 2026) argue that SDD adds a second artefact to keep
  in sync without removing the translation from inter-object requirements to intra-object code. They
  report, citing Baum et al. (2019), that review effectiveness falls from 59% of seeded defects in a
  31-line change to 35% in 233-490-line changes (secondary citation; Baum et al. not read directly).
  They recommend machine-checked requirement-to-code traceability and design-aware workflows where
  the agent declares what it will touch and gets approval before writing code.
- Bhati (arXiv:2609.04681, 2026) frames the bottleneck as a "verification tax": generation outpaces
  delivery. Recommendations: measure shipped reliability, vary autonomy by change class, set hard
  token and time limits, and version harnesses and verifiers.
- de Macedo (arXiv:2606.04967, 2026) compares Spec Kit, OpenSpec, BMAD, GSD, Spec Kitty and Reversa
  on six process dimensions and finds that none covers all six; recurring risks are spec-code drift,
  over-trust in generated artefacts and missing benchmarks for the whole process. (The author also
  wrote Reversa and declares it.)
- Eval-driven development (Red Hat, 2026, and others) adapts TDD to non-deterministic systems with
  scored evaluations, golden datasets and regression gates.
- Practitioners converge on the same mechanics: fresh context per iteration with state on disk
  (Huntley's Ralph loop, Thoughtworks Radar), a deterministic orchestrator rather than an LLM one
  (the `bmad-loop` community write-up [SOURCE REQUIRED: URL]), and a sandbox outside the agent
  (Akita's `ai-jail`).

### 1.2 Position: specs state intent, tooling proves the outcome

PCTL does not compete as "another SDD framework". It keeps specifications small (a PCTL task card,
not a multi-page spec) and moves verification out of the model and into tooling. Six rules follow:

1. **Small intent, executable acceptance.** A task card states Persona, Context, Task and Limits in
   a page or less. Each acceptance criterion names the check that proves it.
2. **The worker never grades itself.** The model that did the work never decides that it is done.
   Acceptance needs the deterministic checks run by `pctl` and an independent review that can only
   veto. Merging the resulting pull request is the human gate.
3. **Declare before writing.** Before editing, the agent declares the files it expects to touch.
   Any change outside the approved declaration stops the card (content hashes, checked by `pctl`).
4. **Autonomy by risk class.** Low-risk cards may run unattended; high-risk cards always stop for a
   human. The class is read from the card as it was before the run, so the agent cannot lower it.
5. **Small changes.** A diff-size budget per card keeps every change reviewable.
6. **Measure, do not assert.** Every claim that the harness helps is backed by an evaluation run on a
   fixed task set.

This position is a hypothesis, not a proven result. Workstream E exists to test it.

## 2. Goals, Non-Goals, and Anti-Goals

### Goals

- Publish `pctl-kit` to npm with provenance, and make every later release traceable to a tag and the
  workflow run that built it.
- `pctl update`: bring an installed harness up to date without overwriting user edits.
- Tell users, inside their agent session, that an update exists and how to apply it.
- `pctl loop`: work through a backlog of task cards, with fresh agent sessions for every card and
  quality verified by `pctl` itself after each one. It never waits for a person between cards, unless
  asked to pause (ADR 0014).
- Deliver the result for human review: optionally push the loop branch and open a pull request (or
  GitLab merge request), and notify the owner, who decides from the forge or a phone.
- Support Claude Code and Antigravity (`agy`) as first-class loop targets; publish an adapter
  contract so contributors can add Codex and others.
- Keep the agent's permission checks on by default in every mode; recommend isolation, and refuse
  to skip the checks unless isolation is detected.
- Extend the security guide with agent-era risks and crypto-agility, including post-quantum
  migration dates from NIST.
- Credit every project and person whose ideas PCTL adopts.

### Non-Goals

- Planning tools (PRD, architecture generation). PCTL consumes task cards; it does not write them
  unattended.
- Parallel or multi-agent execution in the first loop release.
- Codex, Cursor and Copilot loop adapters (open for contributors).
- Implementing a sandbox. PCTL detects one, recommends it, and requires it only to skip
  permission checks; it does not build one.

### Anti-Goals

- Any runtime dependency (ADR 0001).
- Letting the agent mark its own work as done, change its card, or run `git commit` or `git push`.
- `pctl` pushing to the default branch, force-pushing, or merging anything.
- Network calls in CI, in tests, or without a timeout.
- Overwriting a user-edited file during an update.

## 3. Constraints

- Node.js >= 22, ES modules, `node:test`, zero runtime dependencies.
- Linux, macOS and Windows, natively, `pctl loop` included: it needs Node.js, `git` and the agent,
  without WSL, a container or Bash (7.3, ADR 0009).
- `git` is required by `pctl loop` (branches, diffs, commits). `pctl update` works without `git`.
- No emojis in code, templates, output or documentation.
- Every project-facing template change lands in both `en` and `pt-BR`.
- Every claim about third-party tool behaviour cites its documentation; unverified behaviour is
  marked `[SOURCE REQUIRED]` and checked by a test or a doctor probe before it is relied on.
- Doctor checks keep the `{ id, ok, message, fix }` contract and may add `level: "warn"`; a warning
  never changes the exit code (ADR 0007).

## 4. Workstream A: Release and open-source hygiene (0.1.x)

Implementation plan: `docs/superpowers/plans/2026-12-17-release-0.1.x.md`.

- Version `0.1.0` is the first published version (0.0.x was never published). The maintainer
  publishes it interactively, with two-factor authentication in the browser.
- Trusted publishing (verified 2026-12-17 against the npm documentation):
  - a trusted publisher can only be configured for a package that already exists on the registry
    (`npm trust` prerequisites), so the first publish is manual;
  - a new trusted publisher configuration must complete its first publish within 2 days, so it is
    configured right before tagging `v0.1.1`;
  - it needs npm CLI 11.5.1 or later and Node 22.14.0 or later, GitHub-hosted runners, the
    `id-token: write` permission and a `repository.url` that matches the repository exactly;
  - provenance is generated automatically for a public package published from a public repository;
  - after the first trusted publish, publishing access is set to "Require two-factor
    authentication and disallow tokens", as the documentation recommends.
- `.github/workflows/release.yml`: on a `v*` tag, run the test matrix, check that the tag matches
  `package.json` and that `CHANGELOG.md` has the entry, then publish from a GitHub environment that
  requires the maintainer's approval. A version already on the registry is skipped, not an error.
  Actions pinned by commit SHA, `permissions` minimal.
- `CHANGELOG.md` (Keep a Changelog format) with a mandatory "Upgrade notes" subsection per release:
  what changes for repositories that already installed the harness. A test enforces it.
- `SECURITY.md`: supported versions, private reporting through GitHub security advisories.
- `CREDITS.md`: two sections, "Contributors" (code, docs, packs) and "Ideas we adopted" (project or
  person, what PCTL took from it, link). `docs/references.md` remains the bibliography.
- Issue and pull-request templates under `.github/`.

## 5. Workstream B: Updates (0.2)

See ADR 0003, amended by ADR 0010. Implementation plan:
`docs/superpowers/plans/2026-12-24-update-0.2.md`, which has the complete manifest and list of states.

### 5.1 Install manifest

`pctl init` writes `.pctl/manifest.json` (committed):

```json
{
  "schemaVersion": 1,
  "kitVersion": "0.2.0",
  "locale": "pt-BR",
  "files": {
    "AGENTS.md": { "mode": "managed-blocks", "blocks": { "limits": "...", "map": "..." } },
    ".agents/skills/resume/SKILL.md": { "mode": "owned", "sha256": "..." },
    ".claude/skills/resume/SKILL.md": { "mode": "copy", "sha256": "..." },
    "PROGRESS.md": { "mode": "seed" }
  }
}
```

- `owned`: the kit owns the whole file. If the current hash equals the recorded hash, the user has
  not edited it and `update` may replace it.
- `managed-blocks`: the user owns the file; the kit owns regions delimited by
  `<!-- pctl:begin <id> -->` and `<!-- pctl:end <id> -->` (or the comment syntax of the file type). Each
  block has its own hash; an edited block is a conflict. JSON files have no comments, so
  `.claude/settings.json` is `owned`.
- `copy`: written by `sync`, which removes only copies it recorded and whose content is unchanged.
- `seed`: created once and never updated.
- Hashes are taken after normalizing CRLF to LF.
- Files absent from the manifest were not created by the kit and are never touched.
- **What counts as a user file** (amends the "never overwrite without `--force`" rule, ADR 0003): any
  file absent from the manifest, any `owned` file whose hash differs from the recorded one, and every
  byte of a `managed-blocks` file outside its markers. `update` never writes to those.
- `.pctl/` holds only committed, shareable state. Loop state lives outside the working tree (6.4).

### 5.2 `pctl update`

- Default is a dry run: prints the state of each file (`unchanged`, `update`, `merge-blocks`, `conflict`,
  `new` and the others listed in the plan).
- `--apply` performs the plan. For an edited `owned` file it writes `<file>.pctl-new` beside it and
  reports a conflict; it never overwrites.
- Does not write to `pctl.json` in 0.2. Schema 2, with the quality-gate command used by the loop
  (`qualityGate`), and its migration come with 0.3 (ADR 0010).
- Ends by running `doctor` and `sync`.
- Repositories installed before the manifest existed: `update --adopt` shows the differences and records
  as unedited only the files that match a template of a past release; the others are recorded as
  edited, so the next update never overwrites them.
- Runs from the published package (`npx pctl-kit@latest update`); `git` is not needed, but when the
  directory is a repository `update` reports uncommitted changes before applying.

### 5.3 Update notice

- `pctl doctor` adds a `kit-version` check (`level: "warn"`): compares the manifest's `kitVersion`
  with the latest version on the npm registry (`https://registry.npmjs.org/pctl-kit/latest`,
  3-second timeout, result cached for 24 hours in the user cache directory). Skipped when `CI` is
  set, when `PCTL_NO_UPDATE_CHECK=1`, or with `--offline`. A failed check is a warning, never an
  error. Tests inject the fetch function; no test reaches the network.
- The `resume` and `help` skills run `npx pctl-kit@latest doctor` and mention an update. This is the main
  channel: hooks only reach projects where the package is installed.
- Claude Code template gains a `SessionStart` hook that runs the already installed binary only
  (`npx --no -- pctl-kit doctor --only kit-version --quiet`, inside a wrapper that always exits 0),
  printing one line only when an update exists. The hook never downloads or runs a new version. Its
  output goes to the agent, not to the person: https://code.claude.com/docs/en/hooks.
- Antigravity documents a `SessionStart` hook in `.agents/hooks.json`, with JSON output:
  https://antigravity.google/docs/hooks. It is shipped only if an experiment shows the text reaching
  the agent.
- New skill `update-harness`: runs `pctl update`, reads the matching `CHANGELOG.md` upgrade notes,
  resolves `.pctl-new` conflicts with the user and logs the result in `PROGRESS.md`.
- Repositories that already use PCTL are migrated with `update --adopt` once 0.2 ships; the
  maintainer keeps that list outside this repository.

## 6. Workstream C: The verified loop (0.3)

See ADR 0004, amended by ADR 0009 and ADR 0014.

### 6.1 Task cards as the backlog

Cards in `docs/tasks/` gain front matter that `pctl` parses (a minimal subset, no YAML library). The
front matter replaces the template's `Status:` line; keys and values are the same in every locale:

```
---
id: T-0012
status: ready          # draft | ready | in-progress | needs-approval | done | blocked
risk: low              # low | medium | high
depends: [T-0010]
touches: [src/update.mjs, test/update.test.mjs]
max-diff-lines: 300
---
```

- Each acceptance criterion ends with the check that proves it, in a fixed form:
  `- [ ] <criterion> (check: <command or test name>)`.
- **Definition of Ready** (checked by `pctl`, not the agent): status `ready`, at least one acceptance
  criterion, each criterion names its check, `risk` set, dependencies `done`.
- `doctor` enforces a maximum card length, so the format cannot grow into a multi-page spec.
- `new-task` skill gains an interview step modelled on Matt Pocock's `grill-me`: it asks until every
  open decision in the card is resolved, and derives acceptance criteria with test-design
  techniques (equivalence partitioning, boundary values, decision tables, state transitions).

### 6.2 One iteration

1. Acquire the lease (single writer, expires 90 seconds after the last heartbeat), as in Akita's
   `ai-memory`.
2. Pick the first `ready` card whose dependencies are `done`. Record the base commit; from here on
   the card, `pctl.json` and the gate command are read from that commit, never from the working tree.
3. **Plan step** (fresh session): the agent returns, as JSON, the files it will touch and how each
   acceptance criterion will be proven. `pctl` compares with the card's `touches`. A plan wider than
   `touches` stops for approval on every risk class; an approved plan becomes the declaration.
   `docs/guides/running.md` always counts as declared; the independent review examines that change, and the report
   shows it (T-0029).
4. **Build step** (fresh session, same card): the agent edits files. It must not run `git commit` or
   `git push`; the adapter passes deny rules for both. Such rules can be bypassed, so `pctl` records
   `HEAD`, the local and remote branches and the remote configuration before each session, compares
   them after it, and stops the run if any changed; when only a remote
   branch changed, it says that another person may have pushed (ADR 0009).
5. **Verify step** (`pctl`, no model):
   - changed files are a subset of the approved declaration (content hashes before and after);
   - no protected path changed: the card itself, `pctl.json`, `pctl.local.json`, `.pctl/`,
     `.agents/`, agent folders (`.claude/`, `.gemini/`), `.github/workflows/` and any file the gate
     command names. A change there stops the card for a human, whatever the risk class;
   - deleted tests and newly skipped tests (`.skip`, `todo`, equivalent markers) are reported to the
     reviewer and stop `medium` and `high` cards;
   - diff size within `max-diff-lines`;
   - quality gate command passes, run inside the same isolation layer as the agent when there is
     one, and only after the checks of files, protected paths and secrets; on failure it is
     rerun once to detect flakiness, and a flaky result is reported, never accepted;
   - secret scan on the diff (gitleaks when installed, built-in patterns otherwise; the report says
     which one ran).
6. **Review step** (fresh session, read-only tools): `qa-reviewer` with a prompt built by `pctl`
   from the card, the diff and the gate output, never from text the build agent wrote. The reviewer
   can only veto. `high` cards then stop at `needs-approval`.
7. `pctl` commits (one commit per card, trailer `PCTL-Task: T-0012`), updates card status and
   `PROGRESS.md`, and appends a JSON line to the run log with timings, tokens and cost when the
   agent reports them, and the provenance of every input (`operator`, `tool`, `model`).
8. `pctl` goes on to the next card. With the option to pause, it shows the result and waits for the person first
   (ADR 0014).

### 6.3 Stops

- Card budget: maximum attempts (default 3), turns, wall time and cost per card.
- Run budget: maximum cards and total cost per run.
- An action refused by a rule or by the agent's permission mode is logged and never waits for an answer. If the card
  needs it, the card becomes `blocked` and the loop goes on to the next card that does not depend on it (ADR 0014).
- No progress: two iterations with an unchanged tree hash. It stops the card.
- Only a run limit, or a change of `HEAD`, branches or remote that `pctl` did not make, stops the run. Every other stop
  here and in 6.2 ends the card: its changes stay in a branch of their own, except when the secret scan stopped it, and the next card
  starts from the last accepted commit (ADR 0014).
- New tasks discovered mid-run are written as `draft` cards and never executed in the same run.
- Any stop leaves the repository on the loop branch with a clean, resumable state.

### 6.4 Isolation, state and delivery

- The orchestrator runs on the host. The agent sessions and the quality gate run inside an isolation
  layer when there is one (7.3); Git and forge credentials are never mounted in it. Without one, both
  run on the host, and the agent session runs without the credentials to push, as far as the system
  allows [SOURCE REQUIRED: how, for each agent on the three systems].
- Run state (lease, run log) lives in the user state directory, keyed by repository, outside the
  working tree. Without isolation the agent could still reach it, so it is a record, not a barrier. Only `PROGRESS.md` and card status are committed.
- Each run works on a branch `pctl/loop/<date>-<id>` (worktree optional).
- Delivery (`loop.deliver` in `pctl.json`), asked once to each person at the first consent; `local` without an answer; a value
  that came with the repository is only a suggestion (ADR 0014):
  - `local`: `pctl` prints a summary and the exact command to push and open a pull request;
  - `pull-request`: after the run, `pctl` pushes the loop branch (never the default branch, never
    with force) and opens a pull request with `gh` or a merge request with `glab` when installed,
    otherwise prints the command. Merging stays with the owner, in the forge.
- Notifications (`loop.notify`): a notifier contract `notify({ event, card, url })` with two
  built-ins, a generic webhook and Telegram (Bot API over `fetch`, token from an environment
  variable, messages only to an allow-listed chat). Events: card stopped for approval, run finished,
  run failed. The approval itself happens in the forge (pull request review, usable from the forge's
  mobile app), where it is authenticated and audited. Approving `needs-approval` cards directly from
  a chat app is open for a later release and needs its own ADR (sender allow-list, replay
  protection, approver recorded in the log).

### 6.5 Agent adapters

An adapter is a module that exports `probe()`, `run({ prompt, cwd, tools, limits })` and
`parse(output)`. `pctl doctor --loop` calls `probe()`, which runs a real, cheap headless prompt
and checks the output contract, the deny rules and, where it applies, the shell block, in the mode
used and with the person's real settings. Only adapters that pass are offered. Every adapter must pass
deny rules for `git commit`, `git push`, secret files and writes to protected paths through the
agent's own permission system, in addition to the checks in 6.2. These rules can be bypassed, so they
are never the only control.

| Adapter | Invocation | Status |
| ------- | ---------- | ------ |
| `claude-code` | `claude -p --output-format json` with `--max-turns`, `--max-budget-usd`, `--allowedTools`, `--permission-mode` | first-class |
| `antigravity` | `agy -p` | first-class, experimental until `probe()` passes on all three OSs. Reported empty output and hangs without a TTY (issues #76 and #318) [SOURCE REQUIRED: repository and URLs]; JSON output and permission flags not in official docs [SOURCE REQUIRED] |
| `codex` | `codex exec --json --sandbox workspace-write` | open for contributors; reported Windows write bug (openai/codex #34958) [SOURCE REQUIRED: URL] |

`CONTRIBUTING.md` documents the adapter contract and the probe an adapter must pass.

## 7. Workstream D: Security (0.3 isolation policy, 0.4 the rest)

See ADR 0005 (agent security), amended by ADR 0009, and ADR 0006 (crypto-agility).

### 7.1 Agent-era risks

- **Permission checks on**, unless isolation is detected and the person chooses to skip them;
  isolation is otherwise recommended (7.3).
- **Lethal trifecta check:** `doctor --loop` warns when a session combines access to private data,
  untrusted content and an exfiltration channel (network egress, MCP servers that write externally).
- **Docker socket:** `doctor --loop` fails when the Docker socket is reachable inside the isolation layer
  (the `ai-jail` issue #88 lesson [SOURCE REQUIRED: URL]).
- **Supply chain:** lockfile required; `doctor` warns on unpinned GitHub Actions; third-party skills
  and MCP servers listed in `pctl.json` with a SHA-256 and a recorded reason; hooks never download
  and run a new version of a tool (5.3).
- **Prompt injection:** loop logs label input provenance; review prompts are built by `pctl`, never
  by the build agent.

### 7.2 Crypto-agility and post-quantum

- New guide section: never implement cryptographic primitives; keep algorithm choices in one
  configuration point; keep an inventory (`docs/crypto-inventory.md`, generated by `adapt-harness`).
- Standards cited from NIST: FIPS 203 (ML-KEM), FIPS 204 (ML-DSA) and FIPS 205 (SLH-DSA), August
  2024; HQC selected for standardization in March 2025.
- NIST IR 8547 proposes a transition in which quantum-vulnerable algorithms at 112-bit security are
  deprecated after 2030 and all quantum-vulnerable public-key algorithms are disallowed after 2035.
  This is the wording of the 2024 draft. The report is final since October 2026
  (https://csrc.nist.gov/pubs/ir/8547/final). [SOURCE REQUIRED: read the final text and correct the dates
  above and in ADR 0006 before the guide is written.]
- Harvest-now-decrypt-later: data that must stay confidential past 2030 gets priority.
- `qa-reviewer` flags new RSA or ECC key generation, MD5 or SHA-1 for security purposes and
  hand-rolled cryptography.
- Stack packs record whether the runtime supports hybrid TLS key exchange (X25519MLKEM768), with
  version and source. [SOURCE REQUIRED per stack.]

### 7.3 Isolation policy

ADR 0009, amended by ADR 0014, is the decision; this is its summary.

| Level | Permission mode | Pauses | Isolation |
| ----- | --------------- | ------ | --------- |
| Default | `auto` | none; only a run limit or an outside change stops the run (6.3) | recommended |
| With pauses (option) | `auto` | after every card | not required |
| Isolated (option) | `auto`, or permissions skipped | as in the default | required and detected |

- Skipping the agent's permission checks is refused unless `pctl` detects a container, a virtual
  machine or `ai-jail` around the agent and the gate.
- Detection runs in `pctl`, on the host, before any agent session starts, and never trusts a value
  the agent could set (such as an environment variable written from inside the isolation layer).
  [SOURCE REQUIRED: how each layer can be detected reliably.]
- Where `auto` mode is not available, only the level with pauses is offered, and the agent edits files
  without running commands; `pctl` runs the gate.
- Consent comes from a person at an interactive terminal. The first run without isolation
  asks for a typed confirmation, `pctl` refuses to start from inside a session it launched, and every run
  without isolation prints a one-line warning.
- The interactive (non-loop) workflow is unaffected.

## 8. Workstream E: Evaluation and stack packs

- `eval/` in this repository: a fixed set of small tasks on sample repositories with known
  acceptance checks.
- Metrics per harness version: cards accepted by the gate on first attempt, cards rejected by review,
  undeclared-change stops, human interventions, tokens and cost per accepted card (CT-GenAI 2.3).
- Results published per release in `docs/eval/`. A harness change that makes metrics worse is not
  released.
- Stack packs as in the existing roadmap.

## 9. Testing Body of Knowledge

| Source | Used for |
| ------ | -------- |
| ISTQB CTFL 4.0 | Entry and exit criteria (Definition of Ready and Done), independence of testing (separate review session), risk-based testing (risk class drives rigour), confirmation and regression testing, test-design techniques in `new-task`, defect clustering in `retrospective` [SOURCE REQUIRED: section numbers] |
| ISTQB CT-GenAI v1.1 | Prompt structure (2.1.1), techniques (2.1.2), evaluation metrics (2.3), hallucination and reasoning errors (3.1), privacy and security (3.2), shadow AI (5.1.1) |
| ISTQB CT-TAE | Flaky-test handling in the gate [SOURCE REQUIRED] |
| ISTQB CT-AI | Metamorphic testing for projects with AI components [SOURCE REQUIRED] |
| ISTQB CT-SEC | Structure of the `qa-reviewer` security checklist [SOURCE REQUIRED] |

## 10. Order of Delivery

1. 0.1.x: Workstream A.
2. 0.2: Workstream B. Comes before the loop because the loop changes templates, and repositories
   that already use PCTL must be able to receive them.
3. 0.3: Workstream C with `claude-code` and `antigravity` adapters, plus the isolation policy (7.3)
   and the loop parts of 7.1.
4. 0.4: rest of Workstream D.
5. Then: Workstream E and stack packs. The evaluation harness may start earlier, in parallel.

Each step gets its own implementation plan in `docs/superpowers/plans/` and one task card per item
in `docs/tasks/`. Every `[SOURCE REQUIRED]` a step depends on is resolved before that step's plan is
accepted.

## 11. Risks

- **Agent CLIs change.** Adapters are isolated, probed at runtime and versioned.
- **Cost.** Fresh sessions per step multiply tokens (Thoughtworks notes this for Ralph loops).
  Budgets are mandatory and defaults are conservative.
- **Over-ceremony.** If the card format grows, it repeats SDD's verbosity problem. The card template
  has a hard length limit checked by `doctor`.
- **Runs without isolation.** The agent's own checks can be wrong, and deny rules do not see what a
  script does. The agent and the gate can then reach the person's files, network and credentials; a
  push that gets through is detected, not undone. The documentation says so and recommends isolation
  for repositories with valuable credentials or untrusted content.
- **Remote delivery.** Pushing and notifying add credentials to the run. They stay on the host,
  outside any isolation layer, and start only after the person chooses them (ADR 0014); without isolation, the agent and the gate run
  on that same host.
- **The position in 1.2 may be wrong.** Workstream E measures it; this spec is revised if it is.

## 12. Credits

Ideas adopted here come from: BMAD Method (orchestrator and worker contract, story status in files),
Geoffrey Huntley (fresh context per iteration, state on disk), Fabio Akita (`ai-jail` sandbox outside
the agent, `ai-memory` lease and provenance classes, checksum-verified installer), Matt Pocock
(`grill-me` interview before planning, asking the agent to prove it works), Anthropic (harnesses for
long-running agents), Copier (manifest-based template updates), Abdo and Brom (checks in tooling,
not in the model), Elyasaf, Farchi and Ziskind (declare touched code before writing), Bhati
(autonomy by change class, verification cost), ISTQB. All go into `CREDITS.md` and
`docs/references.md`.

## 13. Sources

Read for this design:

- Thoughtworks Radar, Spec-driven development: https://www.thoughtworks.com/radar/techniques/spec-driven-development
- Thoughtworks Radar, GitHub Spec Kit: https://www.thoughtworks.com/radar/languages-and-frameworks/github-spec-kit
- Thoughtworks Radar, Ralph loop: https://www.thoughtworks.com/radar/techniques/ralph-loop
- Huntley, G. Ralph loop, original write-up (read 2026-12-18): https://ghuntley.com/ralph/
- Abdo, R. F.; Brom, P. C. A Gated Spec-Driven Workflow. arXiv:2611.05094, 2026.
- Elyasaf, A.; Farchi, E.; Ziskind, R. The Paradigm Mismatch in AI Programming. arXiv:2612.00410, 2026.
- Bhati, H. Beyond Code Generation. arXiv:2609.04681, 2026.
- de Macedo, S. O. From Prompt to Process. arXiv:2606.04967, 2026.
- Red Hat. Eval-driven development: https://developers.redhat.com/articles/2026/03/23/eval-driven-development-build-evaluate-ai-agents
- BMAD autonomous loop contract: https://docs.bmad-method.org/reference/autonomous-loop-contract/
- Akita, F. ai-jail: https://akitaonrails.com/en/2026/03/01/ai-jail-sandbox-for-ai-agents-from-shell-script-to-real-tool/
- Akita, F. ai-memory: https://github.com/akitaonrails/ai-memory
- Pocock, M. skills: https://github.com/mattpocock/skills
- Copier, updating a project: https://copier.readthedocs.io/en/latest/updating/
- Claude Code headless: https://code.claude.com/docs/en/headless
- Antigravity CLI headless: https://antigravity.google/docs/cli/headless
- Codex non-interactive mode: https://developers.openai.com/codex/noninteractive
- NIST PQC standardization: https://csrc.nist.gov/projects/post-quantum-cryptography/post_quantum_cryptography_standardization
- npm, Trusted publishing for npm packages (last edited 2026-10-06): https://docs.npmjs.com/trusted-publishers
- npm, Generating provenance statements (last edited 2026-05-04): https://docs.npmjs.com/generating-provenance-statements
- npm CLI v12, `npm trust` (last edited 2026-06-02): https://docs.npmjs.com/cli/v12/commands/npm-trust
- Claude Code hooks (read 2026-12-24): https://code.claude.com/docs/en/hooks
- Antigravity hooks (read 2026-12-24): https://antigravity.google/docs/hooks
- ISTQB CTFL Syllabus v4.0.1, sections 1.3, 1.5.3, 2.2.1, 2.2.2 and 4.3.3 (read 2026-12-24):
  https://istqb.org/wp-content/uploads/2024/11/ISTQB_CTFL_Syllabus_v4.0.1.pdf

Cited but not yet located or read; each must be read before the step that relies on it:

- `bmad-loop` community write-up. [SOURCE REQUIRED: URL]
- NIST IR 8547, FIPS 203, FIPS 204, FIPS 205 and the HQC selection report. [SOURCE REQUIRED: URLs and
  current status]
- ISTQB CT-TAE, CT-AI and CT-SEC syllabi, and the CTFL sections on entry and exit criteria, risk,
  techniques and retrospectives. [SOURCE REQUIRED: editions and sections]
- `ai-jail` issue #88, `agy` issues #76 and #318, openai/codex issue #34958. [SOURCE REQUIRED: URLs]
- From ADR 0009: deny rules for `agy -p`; how to run each agent without push credentials on the three
  systems; how each isolation layer, and a session launched by `pctl`, is detected. [SOURCE REQUIRED]
- Keep a Changelog 1.1.0. [SOURCE REQUIRED: read before writing `CHANGELOG.md`]

## 14. Revision history

- 2027-01-01: Revised for ADR 0014 (Accepted): no pause after each card by default, a refused action never waits,
  delivery asked once. Sections 2, 6, 7.3 and 11.
- 2026-12-24: Revised for ADR 0010 (Accepted). Sections 5 and 13. Status of NIST IR 8547 in 7.2.
- 2026-12-19: Revised for ADR 0009 (Accepted): attended by default, permission checks on by default,
  isolation recommended and required only to skip them. Sections 1.2, 2, 3, 6, 7.1, 7.3, 10 and 11.
- 2026-12-17: Proposed.
- 2026-12-17: Reviewed against `AGENTS.md` and accepted. Changes: rule 2 reworded (worker never
  grades itself; review can only veto; merge is the human gate); agent never commits or pushes,
  `pctl` commits and may push the loop branch and open a pull request on opt-in; card and config read
  from the base commit, protected paths; orchestrator on the host with agent and gate in the sandbox,
  run state outside the working tree; definition of user file for updates; `SessionStart` hook runs
  only the installed binary; Windows policy aligned with the native-sandbox-with-warning option;
  doctor warning level; trusted publishing facts verified; first published version is 0.1.0;
  ADR 0005 split into 0005 and 0006; sources section split into read and still to locate.
