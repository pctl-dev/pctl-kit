# User Flexibility, Configuration Layers, and Localization Design

Status: Approved
Date: 2026-12-12
Repository: pctto

## 1. Intent and Why

When `pctto init` is run inside a non-English repository (for example, a Brazilian Portuguese project), every file copied into the repository (`AGENTS.md`, `PROGRESS.md`, `docs/guides/`, `docs/tasks/`, `docs/adr/`) arrives in English. The immediate result is mixed English and Portuguese text across the project, and coding agents oscillate between languages.

This symptom reflects a broader gap: `pctto` currently copies a static, one-size-fits-all English scaffold and only tailors the tech stack later via `adapt-harness`. It has no structured mechanism to adapt to the dimensions that vary across users and repositories:

- Human languages (chatting with the agent vs. writing documentation vs. writing code and commits)
- Active coding agents (`claude-code`, `antigravity`, `codex`, `cursor`, `copilot`)
- Shared project preferences vs. personal developer preferences
- Local operating system and shell environment

Modern agent harnesses converge on four practices that fit `pctto`'s zero-dependency, human-in-the-loop philosophy:

1. **Two-stage setup:** a deterministic CLI setup followed by an agent-driven adaptation skill (seen in BMAD Method, GitHub Spec Kit, and Matt Pocock's `skills`).
2. **Separated language roles:** distinguishing agent communication language, documentation language, and code language (seen in BMAD Method and OpenSpec).
3. **Shared vs. local configuration layering:** keeping team/project rules versioned in Git and personal/machine overrides git-ignored (seen in BMAD's `config.toml` / `config.user.toml` and Claude Code's `CLAUDE.md` / `CLAUDE.local.md` and `settings.json` / `settings.local.json`).
4. **Lean `AGENTS.md`:** keeping the root map concise (under 150 lines) with only high-signal commands, boundaries, language rules, and pointers to `docs/`.

## 2. Goals, Non-Goals, and Anti-Goals

### Goals

- Eliminate mixed-language files from day zero when initializing `pctto` in `en` or `pt-BR`, and support any other BCP 47 language via `adapt-harness` fallback.
- Separate shared project settings (`pctto.json`, committed) from personal and machine-specific settings (`pctto.local.json`, git-ignored).
- Keep local OS and shell detection strictly in `pctto.local.json` so repositories stay portable across Windows, macOS, and Linux.
- Add a brief interactive setup flow to `pctto init` (3 to 5 questions with auto-detected defaults) while keeping full CLI flags and non-interactive operation so CI, tests, and coding agents never block on stdin.
- Update `adapt-harness` and internal skills so agents read `pctto.json` and `pctto.local.json` and consistently respect language, OS/shell, stack, and preference settings.
- Localize interactive `init` prompts and human-readable `doctor` output for bundled locales (`en`, `pt-BR`), keeping `--json` output and check IDs stable in English.
- Audit configuration validity and local-file `.gitignore` hygiene in `pctto doctor`.

### Non-Goals

- Implementing `pctto update` with managed blocks (remains Roadmap 0.2; this design keeps `.agents/` English and cleanly separated so 0.2 stays straightforward).
- Implementing community stack packs (remains Roadmap 0.3).
- Translating internal `.agents/skills/` and `.agents/agents/` instruction files into multiple languages.
- Supporting YAML or TOML configuration files.
- Full multi-target skill syncing for Codex, Cursor, and Copilot beyond storing selected agents in `pctto.json` and creating pointer files for currently supported targets (full multi-target support remains Roadmap 0.4).

### Anti-Goals

- Adding any runtime dependency (violates ADR 0001).
- Overwriting any existing user file — including `pctto.json` or `pctto.local.json` — without `--force`.
- Creating a bloated configuration file with dozens of options or a lengthy setup questionnaire.
- Writing machine-specific OS, shell, paths, usernames, or secrets into committed repository files (`pctto.json` or `AGENTS.md`).

## 3. Constraints

- **Runtime:** Node.js >= 22, ES modules, `node:test`, zero runtime dependencies (ADR 0001). Interactive prompts use `node:readline/promises` and should remain concise (within ADR 0001's ~100-line guideline).
- **Portability:** Must behave identically on Linux, macOS, and Windows. Build paths with `node:path`, compare as POSIX strings, normalize CRLF on read, write LF line endings.
- **Map size limit:** Generated `AGENTS.md` must stay well under 150 lines in every supported locale.
- **Formatting rule:** No emojis in code, templates, CLI output, or documentation.
- **Repository policy update:** `pctto`'s own `AGENTS.md` currently states "every template is in English". Adopting bundled `pt-BR` project-facing templates requires updating that constraint and recording the decision in a new ADR (`docs/adr/0002-config-layers-and-localization.md`).
- **Programmatic backward compatibility:** Existing exported helpers (`initProject`, `detectProject`, `runDoctor`, `syncAgentCopies`, `verifyAgentCopies`) must keep working when called without the new options.

## 4. Decided Design

### 4.1 Two Configuration Layers (JSON)

JSON is chosen over YAML/TOML to preserve zero runtime dependencies (`JSON.parse` / `JSON.stringify` are built into Node).

#### Shared Project Config: `pctto.json` (committed to Git)

```json
{
  "schemaVersion": 1,
  "language": {
    "communication": "pt-BR",
    "docs": "pt-BR",
    "code": "en"
  },
  "agents": ["claude-code", "antigravity"],
  "preferences": {
    "tone": "direct",
    "noEmojis": true,
    "notes": []
  }
}
```

- `schemaVersion` (assistant's call): integer `1`, to support future migrations in `0.2+`.
- `language`:
  - `communication`: BCP 47 tag for agent-to-human conversation.
  - `docs`: BCP 47 tag for `AGENTS.md`, `PROGRESS.md`, `docs/`, ADRs, and task cards.
  - `code`: BCP 47 tag for code identifiers, code comments, and commit messages.
- `agents`: list of agent IDs from `detect.mjs` (`claude-code`, `codex`, `antigravity`, `cursor`, `copilot`).
- `preferences`: intentionally compact shared project rules (`tone`, `noEmojis`, and optional short `notes` strings).

#### Personal / Machine Config: `pctto.local.json` (git-ignored)

```json
{
  "environment": {
    "os": "windows",
    "shell": "powershell"
  },
  "language": {
    "communication": "pt-BR"
  },
  "preferences": {
    "notes": []
  }
}
```

- `environment`: auto-detected `os` (`"windows" | "macos" | "linux"`) and `shell` (`"powershell" | "bash" | "zsh" | "fish" | "cmd" | "unknown"`). Never committed to Git.
- `language.communication` (optional): personal override when a developer prefers chatting in a different language from the project default (for example, contributing to an English repo while chatting in `pt-BR`). Does not override project `language.docs` or `language.code`.
- `preferences.notes` (optional): short personal workflow rules (for example, TDD or concise plan output).

#### Precedence and Git Hygiene

- Agents read `pctto.json` first and apply `pctto.local.json` overrides only for `environment`, `language.communication`, and personal `preferences.notes`.
- `pctto.local.json` and `CLAUDE.local.md` are added to `templates/core/gitignore` (and to `pctto`'s own `.gitignore`) and enforced by `pctto doctor`.
- Project-level platform constraints (for example, an iOS-only or Windows-only application) belong in `AGENTS.md` (`Context -> Constraints`), not confused with the developer's local OS in `pctto.local.json`.

### 4.2 Project Language and Environment Detection (`src/detect.mjs`)

- Keep `detectProject(root)` focused purely on repository manifests and agent folders (`{ stacks, agents }`) so it preserves existing callers and tests (assistant's call).
- Add `detectProjectLanguage(root)` returning a BCP 47 tag (such as `"pt-BR"` or `"en"`) or `null` when the folder is empty or ambiguous:
  - Inspects only safe, lightweight project prose files — never secrets — capped to a small byte budget (for example, first 4 KB total): `<html lang="...">` in `index.html` if present, `README.md`, `CONTRIBUTING.md`, `PROGRESS.md`, `AGENTS.md`, `package.json` `description`, and top-level `docs/*.md`.
  - Strips fenced code blocks and URLs before scoring high-frequency Portuguese vs. English function words and diacritics (zero dependencies).
  - Returns `null` if there is not enough prose or no clear winner.
- Add `detectEnvironment()` returning `{ os, shell, locale }`:
  - `os`: normalized from `process.platform` (`win32` -> `windows`, `darwin` -> `macos`, else `linux`).
  - `shell`: inferred from environment variables (`SHELL`, `PSModulePath`, `ComSpec`), falling back to `unknown`.
  - `locale`: inferred from `LC_ALL`, `LANG`, or `Intl.DateTimeFormat().resolvedOptions().locale`, normalized to a clean BCP 47 tag (for example, `pt_BR.UTF-8` -> `pt-BR`, `en_US.UTF-8` -> `en`).
- `pctto detect` CLI command outputs `{ stacks, agents, language, environment }` so both humans and agents can inspect the full picture in one call.

### 4.3 Two-Stage Setup (`pctto init` + `adapt-harness`)

#### Stage 1: `pctto init` (CLI)

**Execution modes and default-resolution contract:**

- **Interactive wizard:** runs only when `process.stdin.isTTY && process.stdout.isTTY` and `--yes` (`-y`) is not set. Pressing Enter on every prompt accepts auto-detected defaults in seconds.
- **Non-interactive CLI mode:** automatically active when stdin/stdout is not a TTY (CI, tests, or a coding agent invoking the CLI) or when `--yes` (`-y`) is passed. Never blocks waiting for input.
- **Project-language-first default contract:**
  - `pctto init` (both interactive and non-interactive) resolves project `language.docs` and `language.communication` in this order:
    1. Existing `pctto.json` (when present and `--force` is false)
    2. Explicit CLI flags (`--lang`, `--docs-lang`, `--comm-lang`)
    3. Detected project language (`detectProjectLanguage(root)`)
    4. Fallback when the repository is empty or language cannot be determined: host OS locale (`detectEnvironment().locale`) in the CLI, or `"en"` when calling `initProject(root)` programmatically without options.
  - `language.code` defaults to `"en"` unless overridden by `--code-lang` or the wizard.
  - Because project language comes from the repository itself rather than the developer's OS, installing `pctto` in an English repository on a `pt-BR` machine keeps `pctto.json` and `docs/` in English, while installing it in a `pt-BR` repository on any machine (including Linux CI) produces `pt-BR` automatically.
  - When the host OS locale differs from the project's `language.communication`, the interactive wizard's Q5 can offer it as an optional personal chat-language override in `pctto.local.json` (leaving `pctto.json` strictly aligned with the repository).
  - Programmatic `initProject(root, options)` uses `detectProjectLanguage(root)` and falls back to `"en"` (never reading host OS locale directly), keeping unit tests deterministic across machines. The CLI layer (`src/cli.mjs`) applies the host OS locale fallback only when `detectProjectLanguage(root)` returns `null`.
- **Existing `pctto.json` / team onboarding (assistant's call):** when `pctto.json` already exists in the repository and `--force` is not set, `pctto init` loads the existing `pctto.json` instead of discarding user answers. In interactive mode it skips project-level questions (Q1–Q4) and asks only Q5 (local environment and optional personal communication language override) to generate `pctto.local.json`. Any missing scaffold files are created using the existing `pctto.json`'s `language.docs` and `agents`.

**CLI flags:**

- `--yes`, `-y`: skip prompts and accept detected defaults combined with any explicit flags.
- `--lang <tag>`: shorthand setting both `language.communication` and `language.docs` (also selects CLI output locale when supported).
- `--comm-lang <tag>`: sets `language.communication`.
- `--docs-lang <tag>`: sets `language.docs`.
- `--code-lang <tag>`: sets `language.code` (defaults to `"en"`).
- `--agents <csv>`: comma-separated agent IDs (for example, `claude-code,antigravity`).
- `--force`: overwrite existing files (unchanged semantics).

**Interactive wizard questions (3 to 5 short prompts, pre-filled with detected defaults):**

1. Project language for agent communication and documentation (default: detected project language from repo files, falling back to host OS locale when empty, or `en`; accepts any BCP 47 tag).
2. Code and commit language (default: `en`).
3. Coding agents used in this repository (default: detected agents, or `claude-code, antigravity` if none detected).
4. Optional shared preferences (for example, avoid emojis in project files? default: no; optional short project note).
5. Local environment confirmation: shows detected `os` and `shell` (saved to `pctto.local.json`) and optionally asks if the user wants a personal chat language override different from the project default.

**What `init` creates and updates:**

- Resolves bundled locale: uses `pt-BR` when `language.docs` starts with `pt` (for example, `pt-BR`, `pt`), otherwise `en`.
- Copies project-facing templates from the resolved locale (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `PROGRESS.md`, `docs/adr/*`, `docs/tasks/*`, `docs/guides/*`), respecting `--force`.
- Stamps the chosen `language` (`communication`, `docs`, `code`) and active `preferences` directly into the generated `AGENTS.md` under `Context` (and only when `AGENTS.md` was newly created or overwritten with `--force`), so any agent respects language rules from the very first turn.
- Copies locale-neutral harness files (`.editorconfig`, `.gitattributes`, `.gitignore`, `.claude/settings.json`, `.agents/`).
- Writes `pctto.json` and `pctto.local.json` (skipping either if it already exists and `--force` is false).
- Runs `syncAgentCopies(root)` to populate `.claude/` from `.agents/`.
- Prints localized next steps (`adapt-harness` and `help`). When `language.docs` is not a bundled locale (for example, `es` or `fr`), explicitly informs the user that `adapt-harness` will translate the project-facing files into that language on first run.

#### Stage 2: `adapt-harness` (Agent Skill)

Update `.agents/skills/adapt-harness/SKILL.md` so it covers the complete project profile, not only the stack:

1. **Read config and detect:** read `pctto.json` and `pctto.local.json` (if present), run `npx pctto detect`, and inspect project manifests.
2. **Localize project-facing files if needed:** if `pctto.json`'s `language.docs` differs from the language of the scaffolded project-facing files (`AGENTS.md`, `PROGRESS.md`, `docs/`), include localizing those project-facing files in the proposal. Never translate internal `.agents/skills/` or `.agents/agents/`.
3. **Research stack:** unchanged — official docs for installed major versions, keeping URLs and marking gaps `[SOURCE REQUIRED]`.
4. **Propose ADR:** write a draft ADR in `language.docs` proposing the quality gate, stack rules (at most ten lines in `AGENTS.md`), language and preference rules, permissions, and any platform constraints (distinct from the developer's local OS in `pctto.local.json`).
5. **Ask:** present the ADR in `language.communication` and wait for human approval.
6. **Apply:** update `AGENTS.md`, guides, and settings; mark ADR accepted; log in `PROGRESS.md` (in `language.docs`); run `npx pctto doctor`.

### 4.4 Hybrid Localization Architecture

| Layer | Localization Strategy | Rationale |
| ----- | --------------------- | --------- |
| Project-facing templates (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `PROGRESS.md`, `docs/`) | Bundled in `en` and `pt-BR`; `adapt-harness` translates for any other language | Zero mixed text on day zero for `en` and `pt-BR`, including non-developers; unbounded language reach without N-way template duplication |
| Internal harness engine (`.agents/skills/*`, `.agents/agents/*`) | Canonical English only; every skill reads `pctto.json` and `pctto.local.json` | Avoids maintaining 7+ skills across N languages and keeps Roadmap 0.2 (`pctto update`) simple |
| CLI human output (`init` prompts/summary, `doctor` text report) | Bundled `en` and `pt-BR` message catalog (`src/i18n.mjs`) | Clear UX for non-developers in supported locales |
| CLI machine output (`doctor --json`, check `id`s, `detect` JSON) | Always English | Stable contract for CI and coding agents |

**Parity guarantee:** automated tests in `test/` verify that `en` and `pt-BR` contain the exact same set of project-facing template files, that both `AGENTS.md` templates stay under 150 lines, and that running `initProject` in either locale produces a repository that passes `runDoctor`.

**Internal skill directives:** update all skills (`help`, `resume`, `new-task`, `log-progress`, `new-decision`, `adapt-harness`, `retrospective`) and `qa-reviewer.md` to honor `pctto.json` and `pctto.local.json` (communicate in `language.communication`, write repository documents in `language.docs`, write code/commits in `language.code`, and adapt suggested shell commands to `pctto.local.json` `environment.shell` when present).

### 4.5 Doctor Audits (`src/doctor.mjs`)

Keep all existing checks and add/update:

- `gitignore-secrets`: add `pctto.local.json` and `CLAUDE.local.md` to `REQUIRED_IGNORES`.
- `pctto-config`: if `pctto.json` is present, validate that it parses as JSON and that `language` (`communication`, `docs`, `code`, when present) are non-empty strings. If `pctto.json` is missing, report a clear failure pointing to `pctto init` (assistant's call: also add `pctto.json` and the new `.gitignore` entries to the `pctto` repository itself so `npm run doctor` continues to pass).
- `formatReport(results, locale)`: renders human-readable `message` and `fix` text in `pt-BR` or `en` based on resolved CLI locale (`pctto.local.json` -> `pctto.json` -> system locale -> `en`), while `runDoctor(root)` keeps English check `id`s and default English messages for `--json`.

### 4.6 Agent Pointer Files and `sync`

- **Resolved `agents` list (assistant's call):** `init` resolves `agents` in precedence order: existing `pctto.json` (when present and `--force` is false) -> explicit `--agents` flag / wizard input -> agents detected by `detectProject(root)` -> default `["claude-code", "antigravity"]` when none are detected.
- **Consistent pointer-file filtering (assistant's call):** `initProject` always filters agent-specific files by the resolved `agents` list so `pctto.json` and the generated tree never disagree:
  - Create `CLAUDE.md` and `.claude/settings.json` only when `agents` includes `"claude-code"`.
  - Create `GEMINI.md` only when `agents` includes `"antigravity"`.
- **Single authoritative rule for `sync` and `doctor` (assistant's call):** both `syncAgentCopies(root)` and `verifyAgentCopies(root)` (called by `doctor`'s `agent-copies` check) read `pctto.json` when present and sync/verify `.claude/` if and only if `agents` includes `"claude-code"`. This ensures a local-only `.claude/` directory (for example, containing only `.claude/settings.local.json`) does not cause false `doctor` failures in repositories that opted out of Claude Code. When `pctto.json` is absent (legacy repositories), `sync.mjs` preserves its existing `.claude/` behavior.

### 4.7 ADR and Repository Updates

- Add `docs/adr/0002-config-layers-and-localization.md` documenting:
  - The JSON two-layer config design (`pctto.json` / `pctto.local.json`)
  - The hybrid localization model and the update to `pctto`'s own `AGENTS.md` constraint ("every template is in English")
- Add `pctto.json` (configured for `en` docs/communication/code) and updated `.gitignore` entries (`pctto.local.json`, `CLAUDE.local.md`) to `pctto` itself.
- Update `docs/references.md` with verified sources consulted during this design, and update `PROGRESS.md` and `README.md`.

## 5. What Is Left to the Builder

- Exact folder structure under `templates/` (for example, `templates/common/` plus `templates/locales/en/` and `templates/locales/pt-BR/`, or keeping `templates/core/` for shared files plus `templates/locales/`).
- Exact placeholder syntax and rendering helper used to stamp `language` and `preferences` into `AGENTS.md` (simple deterministic replacement, zero dependencies).
- Module split inside `src/` (for example, `src/config.mjs`, `src/i18n.mjs`, `src/prompt.mjs`), keeping interactive prompt handling lightweight per ADR 0001.
- Exact wording and natural pt-BR translation of the project-facing templates (`AGENTS.md`, `PROGRESS.md`, `docs/adr/`, `docs/tasks/`, `docs/guides/security.md`, `docs/guides/accessibility.md`) and CLI message catalog.
- Exact test organization under `test/` covering: locale parity, interactive/non-interactive `init`, CLI flags, `detectEnvironment`, `pctto.json` / `pctto.local.json` creation and no-overwrite behavior, `doctor` validation, and `pt-BR` CLI reporting.
