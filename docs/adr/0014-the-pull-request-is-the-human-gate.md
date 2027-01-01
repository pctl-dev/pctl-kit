# 0014: The pull request is the human gate; the loop never waits in the middle

Status: Accepted
Date: 2027-01-01

Amends ADR 0009 (pause after every card by default) and ADR 0004 (delivery as a pull request only by editing the
configuration). Their other rules do not change.

## Context

- The harness asked for confirmation before `npm install`, `curl`, `wget` and `docker`. In headless mode, the one the
  loop uses, a command under an `ask` rule is **refused**, not asked. The experiment in T-0010 showed it for Claude Code on
  Windows, without `auto` mode; the 0.3 plan repeats it for each agent and mode. A card that installs a dependency
  would then fail, and no document said what the loop does.
- ADR 0009 pauses after every card by default. That puts the person in the middle of the work, once per card, and
  again in the pull request.
- People who approve almost everything stop reading. The team behind Claude Code gives this as the reason to let a
  classifier judge each action and keep the person for what matters
  (<https://howborisusesclaudecode.com/>, part 15, a collection of public statements read on 2027-01-01). We have no
  measurement of our own.
- The maintainer decided on 2027-01-01: the person approves pull requests; the rest of the process is automatic.

## Options considered

1. Keep the confirmations and the pause: more chances to stop a mistake, but the loop fails or stops all the time.
2. Skip the permission checks: no stops, and no protection either. ADR 0009 already refuses it without isolation.
3. Take out the confirmations that only repeat what the agent's own permission mode already judges, keep the
   blocks, and move the decision of the person to the pull request.

## Decision

Option 3.

- **Installed rules.** `ask` keeps only the two commands that publish work: `git push` and `npm publish`.
  The `deny` list does not change: force push, `git reset --hard`, `git clean` and reading secrets.
- **The loop runs card after card** up to the limits of the run. Pausing after each card stays available as an
  option. The option that ADR 0009 asks for on every unattended run is no longer needed: a person starts each run.
- **No waiting.** An action refused by a rule or by the agent's permission mode goes to the run log. If the card cannot
  be finished without it, the card becomes `blocked` with the reason, and the loop goes on to the next card that does
  not depend on it. `pctl` never repeats the action with fewer checks. The same goes for a
  question: where `AGENTS.md` tells the agent to stop and ask, the card becomes `blocked` with the question as the reason.
- **What stops the run:** a limit of the run, or a change of `HEAD`, branches or remote configuration that `pctl` did
  not make. **What stops only the card:** its own limits, no progress, a plan wider than `touches`, a protected path,
  a rejected review, and `high` risk waiting for approval.
- **A stopped card leaves nothing behind.** `pctl` keeps its changes in a branch of their own and starts the next
  card from the last accepted commit, so that no card works under rules or code that nobody accepted. The
  exception is a card stopped by the secret scan: its changes are not committed anywhere, and the report names the files
  without showing the secret.
- **Delivery is asked once to each person,** at their first consent in an interactive terminal: pull request, or
  local branch. Without an answer it is local. A value that came with the repository is shown as a suggestion and
  does not replace the answer.
- **Only a person merges.** `pctl` never does, and `AGENTS.md` forbids it to the agent.
- **The pull request carries the evidence:** what was run, what it showed, what was not verified and which
  decisions to read first. Approving has to be cheap, or the gate becomes a rubber stamp.
- The first consent, the one-line warning without isolation and the typed confirmation of ADR 0009 stay. Where the
  agent has no `auto` mode, it still may not run commands, and the run pauses after each card.

"Deterministic" here means the process, not the model: order, limits, checks and stops are code and give the same
answer for the same state. What the model writes can vary, which is why the checks exist.

## Consequences

- Without the `ask` rules, in `auto` mode only the agent's classifier judges these commands, and it can be wrong:
  - `npm install` runs code from third parties;
  - `curl`, `wget` and `Invoke-*` can also **send** data out of the computer;
  - `docker` can delete data, for example `docker compose down -v` and `docker system prune`.
  Lockfiles, review of new dependencies, backups and isolation reduce the risk; they do not remove it.
- In the agent's default mode little changes, because it already asks before commands that are not allowed. But a
  project that allows a wide rule, such as `Bash(npm *)`, loses the confirmation there too: `ask` came before `allow`.
- The stored consent now lets a run go on without pauses. Without isolation the agent could reach that record, so it
  is still not a barrier; `pctl` refuses to start from a session it launched, and prints the warning on every run.
- The ban on merging in `AGENTS.md` is an instruction, not a barrier. Where it matters, the forge has to require the
  approval of a person.
- Mistakes can travel further before a person sees them: several cards instead of one. One commit per card, the
  limits of the run and the independent review contain that.
- Projects that already have the harness keep their `.claude/settings.json`; the upgrade notes say what to remove.
- Open for the 0.3 plan: whether every run has to start in an interactive terminal. Today `pctl` is only designed to
  refuse sessions that it launched itself, which does not prove that a person started the run.
- The 0.3 plan must test both behaviours in each adapter: a refused action ends in `blocked`, and the run continues.
