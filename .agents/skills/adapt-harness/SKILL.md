---
name: adapt-harness
description: Tailor this repository's agent harness to its stack, languages, preferences and environment. Use right after `npx pctl-kit init`, when a new technology enters the project, or when agents keep making the same kind of mistake.
---

# adapt-harness

Goal: turn the generic harness into one tailored to this project's stack, language rules and
preferences, with every rule traceable to a source. You propose; a human approves.

## Configuration

Read `pctl.json` (shared project rules) and `pctl.local.json` (git-ignored personal overrides and
local OS/shell) before starting. Apply `pctl.local.json` overrides only for `environment`,
`language.communication`, and personal workflow notes — never overwrite shared project `language.docs`
or `language.code`. Communicate with the human in `language.communication`, write project documents
in `language.docs`, and write code/commits in `language.code`.

## Steps

1. **Read config and detect.** Read `pctl.json` and `pctl.local.json` (if present). Run
   `npx pctl-kit detect` and read the manifests it found (package.json, *.csproj, pyproject.toml,
   go.mod, compose.yaml and similar). List languages, frameworks, versions, test runner, linter,
   formatter and build tool. Write down what you could not determine.
2. **Localize project-facing files if needed.** If `pctl.json` specifies a `language.docs` that
   does not match the language of the scaffolded project-facing files (`AGENTS.md`, `PROGRESS.md`,
   `docs/`), include translating and adapting those project-facing files into `language.docs` as
   part of your proposal. Never translate internal `.agents/skills/` or `.agents/agents/`.
3. **Research.** For each framework, read its official documentation for the installed major
   version. Collect only what changes how an agent should work here: the quality-gate commands,
   lint and type-check settings, testing conventions, common pitfalls, security advice. Keep the
   URL of every source. If you cannot confirm something, mark it `[SOURCE REQUIRED]`; never fill
   the gap from memory.
4. **Propose.** Write a draft ADR in `docs/adr/` (in `language.docs`, using the template) containing:
   - the quality gate: one command that runs format check, lint, type check and tests
   - stack rules to add to AGENTS.md (at most ten lines; everything longer goes to
     `docs/guides/<stack>.md`)
   - how to run the project, for `docs/guides/running.md` (one page): the commands to install, build and start it, how
     to use it as a user would, which test data to use, how to stop it, and what usually breaks. Take them from the
     manifests and the documentation, and do not run them yet: installing runs code from third parties, and starting
     the project may reach a real database or send real messages. Name environment variables, never their values
   - language and shared preference rules from `pctl.json`
   - permissions to add to `.claude/settings.json` (commands the agent may run without asking)
   - checks that should be enforced by tools instead of by prose, and which tool
   - platform-specific project constraints only if the product itself targets a specific OS (never
     copy the developer's local OS/shell from `pctl.local.json` into shared rules)
5. **Ask.** Present the ADR to the human in `language.communication` and stop. Do not change
   AGENTS.md, settings or CI before approval.
6. **Apply.** After approval: update AGENTS.md (Context: Stack; Limits: quality gate), write
   `docs/guides/running.md`, any stack guides and approved localizations, adjust settings, mark the ADR as Accepted, log the
   change in PROGRESS.md (in `language.docs`), and run `npx pctl-kit doctor`.
   Then try the commands of `running.md`, under the limits of step 2 of the skill `verify-change`. Before the first
   command that uses the local configuration (start, migration, data load, integration tests), ask the human which
   database and services it points to; you may not read `.env` to find out. Write the answer in the guide, without
   values or addresses, and mark every command you did not run.
7. **Share (optional).** If the result is reusable beyond this project, offer to export it as a
   stack pack for the pctl-kit repository (see CONTRIBUTING.md there).

## Quality bar

- Every rule has a reason and a source.
- A rule that a tool can enforce is enforced by the tool; the prose only says which tool.
- AGENTS.md stays under 150 lines.
