# 0001: Zero runtime dependencies

Status: Accepted
Date: 2026-12-02

## Context

pctl-kit runs through `npx` in projects of any stack, often before the project has its own tooling.
Every dependency adds install time, supply-chain risk and a maintenance burden for a small team.

## Options considered

1. A CLI framework (commander, yargs) and a prompt library: richer UX, more surface.
2. Node built-ins only (`node:util` parseArgs, `node:fs`, `node:test`): less polish, nothing to audit.

## Decision

Option 2. Node 20 built-ins cover argument parsing, recursive file operations and testing.

## Consequences

Interactive prompts, if ever needed, use `node:readline`. Revisit if a feature would need more
than about 100 lines to replace a well-maintained library.

## Update 2026-12-17

The minimum runtime is now Node.js 22 (Node 20 reached end of life; see the `PROGRESS.md` log of
2026-12-02). The decision is unchanged: Node 22 built-ins cover what Node 20's did.
