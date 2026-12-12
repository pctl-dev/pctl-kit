# User Flexibility, Configuration Layers, and Localization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `pctto` adapt cleanly to each project's language, active agents, shared/personal preferences, and local OS/shell environment through two JSON config layers (`pctto.json` and `pctto.local.json`), bundled `en`/`pt-BR` project templates, a short interactive `init` wizard, and updated agent skills.

**Architecture:** Separate shared project config (`pctto.json`, committed) from personal/machine overrides (`pctto.local.json`, git-ignored), split templates into locale-neutral harness engine files (`templates/core/`) plus bundled project-facing locales (`templates/locales/en/` and `templates/locales/pt-BR/`), and resolve project language from repository prose first with host OS locale as CLI fallback for empty folders. Internal `.agents/` skills stay canonical English while reading both config files, and `sync`/`doctor` share one authoritative agent-selection rule from `pctto.json`.

**Tech Stack:** Node.js >= 22, ES modules (`.mjs`), zero runtime dependencies (`node:fs`, `node:path`, `node:os`, `node:util`, `node:readline/promises`, `node:test`, `node:assert/strict`).

**Spec:** `docs/superpowers/specs/2026-12-12-user-flexibility-and-localization-design.md`

## Global Constraints

- Node.js >= 22, ES modules, `node:test`, zero runtime dependencies (ADR 0001). Interactive prompts use `node:readline/promises` and stay concise (~100 lines max).
- Must behave identically on Linux, macOS, and Windows: build paths with `node:path`, compare as POSIX strings, normalize CRLF on read, write LF line endings.
- Generated `AGENTS.md` must stay under 150 lines in every supported locale.
- No emojis in any code, template, CLI output, or documentation file.
- Never overwrite any existing user file (including `pctto.json` or `pctto.local.json`) without `--force`.
- Existing exported helpers (`initProject`, `detectProject`, `runDoctor`, `syncAgentCopies`, `verifyAgentCopies`) must keep working when called without the new options.
- Done means `npm test` passes, `node bin/pctto.mjs doctor` passes on this repository, new behavior has tests, and `PROGRESS.md` is updated.

## Review Focus

- **Portuguese README dominated by English fenced code blocks and URLs:** `detectProjectLanguage(root)` must strip fenced code blocks and URLs before scoring prose so a `pt-BR` repo with large English code examples still detects as `"pt-BR"` (pinned in Task 2).
- **Malformed or corrupted `pctto.json`:** `readProjectConfig(root)` and `pctto doctor` (`pctto-config` check) must report a structured validation error with an actionable `fix` rather than throwing an uncaught `SyntaxError`, and `init` without `--force` must not silently overwrite it (pinned in Tasks 1, 5, and 6).
- **Non-bundled or POSIX-formatted language tags (e.g., `--lang es-MX`, `pt_BR.UTF-8`):** Normalization converts `pt_BR.UTF-8` -> `pt-BR`; non-bundled tags like `es-MX` are preserved verbatim in `pctto.json`, scaffolded from `en` fallback templates, stamped into `AGENTS.md`, pass `doctor`, and print the `adapt-harness` localization note (pinned in Tasks 1, 5, and 7).
- **Local-only `.claude/` directory (e.g., only `.claude/settings.local.json`) in a repo whose `pctto.json` excludes `"claude-code"`:** `syncAgentCopies(root)` and `verifyAgentCopies(root)` / `doctor` must ignore `.claude/` instead of failing `agent-copies` or creating stray `.claude/skills/` copies (pinned in Tasks 5 and 6).
- **Re-running `pctto init` without `--force` in a repo that already has `pctto.json` and a customized `AGENTS.md`:** Must keep both untouched, skip Q1–Q4 in the interactive wizard, create `pctto.local.json` if missing, and restore any missing scaffold files using the existing `pctto.json`'s `language.docs` and `agents` (pinned in Tasks 5 and 7).

## File Structure

- `src/detect.mjs` (modify): Keep `detectProject(root)`; add `detectProjectLanguage(root)` and `detectEnvironment(opts)`.
- `src/config.mjs` (create): Locale normalization, config defaults, safe JSON readers, `pctto.json` validator, agent/config resolution.
- `src/i18n.mjs` (create): Zero-dependency `en`/`pt-BR` message catalog and CLI locale resolver.
- `src/prompt.mjs` (create): Short interactive `init` wizard using `node:readline/promises` with injectable streams.
- `src/sync.mjs` (modify): Read `pctto.json` to decide whether `.claude/` is an active sync/verify target.
- `src/init.mjs` (modify): Merge `templates/core/` + `templates/locales/<locale>/`, filter agent pointer files, render `AGENTS.md` language/preferences slots, write `pctto.json` and `pctto.local.json` safely, honor existing `pctto.json`.
- `src/doctor.mjs` (modify): Add `pctto.local.json` and `CLAUDE.local.md` to `REQUIRED_IGNORES`, add `pctto-config` check, localize `formatReport(results, locale)`.
- `src/cli.mjs` (modify): Parse new `init` flags, wire project-language-first + OS-locale-fallback resolution, interactive wizard vs. non-interactive mode, localized CLI output, and expanded `detect` JSON.
- `templates/core/` (modify): Keep locale-neutral files (`.editorconfig`, `.gitattributes`, `gitignore`, `.claude/settings.json`, `.agents/`); update `gitignore` and `.agents/` skills/agents to read `pctto.json` and `pctto.local.json`.
- `templates/locales/en/` (create/move): English project-facing templates (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `PROGRESS.md`, `docs/adr/*`, `docs/tasks/*`, `docs/guides/*`).
- `templates/locales/pt-BR/` (create): Natural Brazilian Portuguese mirror of every file in `templates/locales/en/`.
- `docs/adr/0002-config-layers-and-localization.md` (create): ADR recording JSON config layers and evolving the English-only template policy.
- `AGENTS.md`, `.gitignore`, `pctto.json`, `docs/references.md`, `README.md`, `PROGRESS.md` (modify/create): Dogfooding and documentation updates.
- `test/detect.test.mjs`, `test/config.test.mjs`, `test/i18n.test.mjs`, `test/templates.test.mjs`, `test/prompt.test.mjs`, `test/cli.test.mjs` (create/modify): Full unit, parity, and CLI integration test coverage.

---

### Task 1: Config Schema, Normalization, and Validation (`src/config.mjs`)

**Files:**
- Create: `src/config.mjs`
- Create: `test/config.test.mjs`

**Interfaces:**
- Consumes: none (Node built-ins only)
- Produces:
  - `DEFAULT_AGENTS`: `["claude-code", "antigravity"]`
  - `BUNDLED_LOCALES`: `["en", "pt-BR"]`
  - `normalizeLanguageTag(tag: string) -> string`
  - `resolveBundledLocale(tag: string) -> "en" | "pt-BR"`
  - `isBundledLanguage(tag: string) -> boolean`
  - `readProjectConfig(root: string) -> { exists: boolean, data: object | null, error: string | null }`
  - `readLocalConfig(root: string) -> { exists: boolean, data: object | null, error: string | null }`
  - `validateProjectConfig(data: unknown) -> { ok: boolean, errors: string[] }`
  - `resolveAgents({ existingAgents?, explicitAgents?, detectedAgents? }) -> string[]`
  - `buildProjectConfig({ language?, agents?, preferences? }) -> object` (produces `schemaVersion: 1` JSON object)
  - `buildLocalConfig({ environment, communicationLanguage?, notes? }) -> object`

- [ ] **Step 1: Write the failing tests in `test/config.test.mjs`**

```js
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import {
  buildLocalConfig,
  buildProjectConfig,
  DEFAULT_AGENTS,
  isBundledLanguage,
  normalizeLanguageTag,
  readLocalConfig,
  readProjectConfig,
  resolveAgents,
  resolveBundledLocale,
  validateProjectConfig,
} from "../src/config.mjs";

let root;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "pctto-config-"));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("language normalization and bundled locale", () => {
  it("normalizes POSIX and mixed-case BCP 47 tags", () => {
    assert.equal(normalizeLanguageTag("pt_BR.UTF-8"), "pt-BR");
    assert.equal(normalizeLanguageTag("pt-br"), "pt-BR");
    assert.equal(normalizeLanguageTag("en_US.UTF-8"), "en");
    assert.equal(normalizeLanguageTag("es-mx"), "es-MX");
    assert.equal(normalizeLanguageTag("C"), "en");
  });

  it("maps pt* to pt-BR and everything else to en, and distinguishes bundled languages", () => {
    assert.equal(resolveBundledLocale("pt-BR"), "pt-BR");
    assert.equal(resolveBundledLocale("pt"), "pt-BR");
    assert.equal(resolveBundledLocale("en"), "en");
    assert.equal(resolveBundledLocale("es-MX"), "en");
    assert.equal(isBundledLanguage("pt-BR"), true);
    assert.equal(isBundledLanguage("en"), true);
    assert.equal(isBundledLanguage("es-MX"), false);
  });
});

describe("readProjectConfig and validateProjectConfig", () => {
  it("reports exists: false when pctto.json is absent", () => {
    assert.deepEqual(readProjectConfig(root), { exists: false, data: null, error: null });
  });

  it("returns a structured error instead of throwing on malformed JSON", () => {
    writeFileSync(join(root, "pctto.json"), "{ invalid json");
    const res = readProjectConfig(root);
    assert.equal(res.exists, true);
    assert.equal(res.data, null);
    assert.ok(res.error && res.error.length > 0);
  });

  it("validates a well-formed config and rejects invalid language fields", () => {
    const valid = buildProjectConfig({
      language: { communication: "es-MX", docs: "es-MX", code: "en" },
      agents: ["claude-code"],
      preferences: { tone: "direct", noEmojis: true, notes: ["Keep diffs small"] },
    });
    assert.equal(valid.schemaVersion, 1);
    assert.deepEqual(validateProjectConfig(valid), { ok: true, errors: [] });

    const invalid = validateProjectConfig({ language: { docs: "", communication: 42 } });
    assert.equal(invalid.ok, false);
    assert.ok(invalid.errors.length >= 2);
  });
});

describe("resolveAgents and buildLocalConfig", () => {
  it("applies precedence: existing -> explicit -> detected -> default", () => {
    assert.deepEqual(resolveAgents({ existingAgents: ["cursor"], explicitAgents: ["claude-code"] }), ["cursor"]);
    assert.deepEqual(resolveAgents({ explicitAgents: ["antigravity"], detectedAgents: ["claude-code"] }), ["antigravity"]);
    assert.deepEqual(resolveAgents({ detectedAgents: ["claude-code"] }), ["claude-code"]);
    assert.deepEqual(resolveAgents({ detectedAgents: [] }), DEFAULT_AGENTS);
  });

  it("builds pctto.local.json without language override when omitted", () => {
    const local = buildLocalConfig({ environment: { os: "windows", shell: "powershell" } });
    assert.deepEqual(local, {
      environment: { os: "windows", shell: "powershell" },
      preferences: { notes: [] },
    });
    const withOverride = buildLocalConfig({
      environment: { os: "linux", shell: "bash" },
      communicationLanguage: "pt-BR",
    });
    assert.deepEqual(withOverride.language, { communication: "pt-BR" });
    writeFileSync(join(root, "pctto.local.json"), JSON.stringify(withOverride));
    assert.equal(readLocalConfig(root).data.language.communication, "pt-BR");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test test/config.test.mjs`
Expected: FAIL (`Cannot find module '../src/config.mjs'`).

- [ ] **Step 3: Implement `src/config.mjs`**

Implement the exact exported constants and functions:
- `normalizeLanguageTag(tag)`: strip `.UTF-8` / `@euro` suffixes, replace `_` with `-`, return `"en"` for empty/`C`/`POSIX`, lowercase primary subtag and uppercase 2-letter region subtag (e.g., `pt-br` -> `pt-BR`, `es-mx` -> `es-MX`), normalize `en-*` to `"en"`, normalize bare `pt` to `"pt-BR"` only when mapping bundled locale (keep `"pt"` or `"pt-BR"` cleanly; `isBundledLanguage` returns `true` for `"en"`, `"pt"`, `"pt-BR"`).
- `resolveBundledLocale(tag)`: returns `"pt-BR"` when `normalizeLanguageTag(tag)` starts with `"pt"`, else `"en"`.
- `readJsonFile(path)`: shared helper used by `readProjectConfig(root)` (`pctto.json`) and `readLocalConfig(root)` (`pctto.local.json`) that catches `SyntaxError` and returns `{ exists: true, data: null, error }`.
- `validateProjectConfig(data)`: verifies `data` is a non-null plain object; if `language` is present it must be an object whose present keys (`communication`, `docs`, `code`) are non-empty trimmed strings; if `agents` is present it must be an array of non-empty strings. Returns `{ ok: errors.length === 0, errors }`.
- `resolveAgents({ existingAgents, explicitAgents, detectedAgents } = {})`: returns first non-empty array in order `existingAgents` -> `explicitAgents` -> `detectedAgents` -> `[...DEFAULT_AGENTS]`.
- `buildProjectConfig(...)` and `buildLocalConfig(...)`: return clean JSON-serializable objects matching Section 4.1 of the spec.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test test/config.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/config.mjs test/config.test.mjs
git commit -m "feat(config): add pctto.json and pctto.local.json schema, reader, and validator"
```

---

### Task 2: Project Language and Environment Detection (`src/detect.mjs`)

**Files:**
- Modify: `src/detect.mjs:1-44`
- Create: `test/detect.test.mjs`

**Interfaces:**
- Consumes: `normalizeLanguageTag` from `src/config.mjs`
- Produces:
  - `detectProject(root: string) -> { stacks: string[], agents: string[] }` (unchanged contract)
  - `detectProjectLanguage(root: string) -> "pt-BR" | "en" | null`
  - `detectEnvironment(opts?: { platform?: string, env?: Record<string, string | undefined>, intlLocale?: string }) -> { os: "windows" | "macos" | "linux", shell: "powershell" | "bash" | "zsh" | "fish" | "cmd" | "unknown", locale: string }`

- [ ] **Step 1: Write the failing tests in `test/detect.test.mjs`**

```js
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import { detectEnvironment, detectProjectLanguage } from "../src/detect.mjs";

let root;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "pctto-detect-"));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("detectProjectLanguage", () => {
  it("returns null for an empty repository", () => {
    assert.equal(detectProjectLanguage(root), null);
  });

  it("detects pt-BR from Portuguese README prose even with long English code blocks and URLs", () => {
    const readme = [
      "# Meu Projeto",
      "",
      "Este projeto ajuda a configurar o ambiente de desenvolvimento para sua equipe com segurança.",
      "Consulte https://example.com/the/and/for/with/this/from/your/project/install/usage",
      "",
      "```js",
      "// This function returns the configuration for the project and installs with defaults",
      "export function installProjectFromConfig(theConfig) { return theConfig; }",
      "```",
    ].join("\n");
    writeFileSync(join(root, "README.md"), readme);
    assert.equal(detectProjectLanguage(root), "pt-BR");
  });

  it("detects en from English README and docs", () => {
    writeFileSync(join(root, "README.md"), "# Tool\n\nThis project helps your team configure checks and tests for every repository.\n");
    assert.equal(detectProjectLanguage(root), "en");
  });

  it("detects language from index.html lang attribute when no README exists", () => {
    writeFileSync(join(root, "index.html"), '<!doctype html><html lang="pt-BR"><body></body></html>');
    assert.equal(detectProjectLanguage(root), "pt-BR");
  });

  it("ignores .env files and reads package.json description and top-level docs/*.md", () => {
    writeFileSync(join(root, ".env"), "SECRET=this and for with the project\n");
    mkdirSync(join(root, "docs"));
    writeFileSync(join(root, "docs", "visao.md"), "Documentação sobre como usar esta ferramenta no projeto com exemplos.");
    assert.equal(detectProjectLanguage(root), "pt-BR");
  });
});

describe("detectEnvironment", () => {
  it("maps Windows + PowerShell + POSIX pt_BR locale", () => {
    const env = detectEnvironment({
      platform: "win32",
      env: { PSModulePath: "C:\\Modules", LANG: "pt_BR.UTF-8" },
      intlLocale: "en-US",
    });
    assert.deepEqual(env, { os: "windows", shell: "powershell", locale: "pt-BR" });
  });

  it("maps macOS + zsh + LC_ALL en_US.UTF-8", () => {
    const env = detectEnvironment({
      platform: "darwin",
      env: { SHELL: "/bin/zsh", LC_ALL: "en_US.UTF-8" },
      intlLocale: "pt-BR",
    });
    assert.deepEqual(env, { os: "macos", shell: "zsh", locale: "en" });
  });

  it("maps Linux + bash and falls back to intlLocale when env locale vars are absent", () => {
    const env = detectEnvironment({
      platform: "linux",
      env: { SHELL: "/usr/bin/bash" },
      intlLocale: "es-MX",
    });
    assert.deepEqual(env, { os: "linux", shell: "bash", locale: "es-MX" });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test test/detect.test.mjs`
Expected: FAIL (`detectProjectLanguage` / `detectEnvironment` not exported from `src/detect.mjs`).

- [ ] **Step 3: Implement `detectProjectLanguage(root)` and `detectEnvironment(opts)` in `src/detect.mjs`**

Keep `detectProject(root)` untouched. Add:
- `detectProjectLanguage(root)`:
  1. If `index.html` exists in `root`, read up to 1024 bytes and check `/<html[^>]*\blang=["']([^"']+)["']/i`; if it starts with `pt` return `"pt-BR"`, if `en` return `"en"`.
  2. Collect prose up to a 4096-byte total budget from safe candidate files in order: `README.md`, `CONTRIBUTING.md`, `PROGRESS.md`, `AGENTS.md`, `package.json` (`description` string only), and top-level `docs/*.md` (sorted). Never read `.env*` or other files.
  3. Strip fenced code blocks (`` /```[\s\S]*?```/g ``), inline code (`` /`[^`]*`/g ``), and URLs (`/https?:\/\/\S+/gi`).
  4. Tokenize Unicode letter words (`/[\p{L}]+/gu`, lowercased). Score unambiguous Portuguese stopwords (`para`, `com`, `não`, `uma`, `como`, `você`, `projeto`, `instalação`, `configuração`, `também`, `pelo`, `pela`, `dos`, `das`, `mais`, `sobre`, `este`, `esta`, `são`, `está`, `ser`, `pode`, `entre`, `após`, `equipe`, `ferramenta`, `documentação`, `segurança`, `ambiente`) plus Portuguese diacritics (`ã`, `õ`, `ç`, `á`, `é`, `í`, `ó`, `ú`, `â`, `ê`, `ô`) vs. English stopwords (`the`, `and`, `for`, `with`, `this`, `that`, `from`, `your`, `project`, `install`, `usage`, `configuration`, `about`, `into`, `will`, `should`, `can`, `are`, `not`, `how`, `team`, `every`, `helps`, `checks`, `tests`, `repository`).
  5. Require a minimum signal (winning score >= 2 and strictly greater than the runner-up); return `"pt-BR"`, `"en"`, or `null`.
- `detectEnvironment({ platform = process.platform, env = process.env, intlLocale } = {})`:
  - `os`: `win32` -> `"windows"`, `darwin` -> `"macos"`, else `"linux"`.
  - `shell`: check `env.SHELL` basename (`bash`, `zsh`, `fish`, `pwsh`/`powershell` -> `"powershell"`); if absent and `platform === "win32"`, check `env.PSModulePath` -> `"powershell"`, else `env.ComSpec` containing `cmd` -> `"cmd"`; else `"unknown"`.
  - `locale`: pick first non-empty of `env.LC_ALL`, `env.LANG`, `intlLocale ?? Intl.DateTimeFormat().resolvedOptions().locale` and pass through `normalizeLanguageTag`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test test/detect.test.mjs test/cli.test.mjs`
Expected: PASS (all new detection tests and existing `cli.test.mjs` tests pass).

- [ ] **Step 5: Commit**

```powershell
git add src/detect.mjs test/detect.test.mjs
git commit -m "feat(detect): add project language and local environment detection"
```

---

### Task 3: CLI Message Catalog and Locale Resolution (`src/i18n.mjs`)

**Files:**
- Create: `src/i18n.mjs`
- Create: `test/i18n.test.mjs`

**Interfaces:**
- Consumes: `resolveBundledLocale`, `readLocalConfig`, `readProjectConfig` from `src/config.mjs`
- Produces:
  - `MESSAGES`: `{ en: Record<string, string>, "pt-BR": Record<string, string> }`
  - `resolveCliLocale({ root?, explicitLang?, envLocale? }) -> "en" | "pt-BR"`
  - `t(locale: string, key: string, params?: Record<string, string | number>) -> string`

- [ ] **Step 1: Write the failing tests in `test/i18n.test.mjs`**

```js
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import { MESSAGES, resolveCliLocale, t } from "../src/i18n.mjs";

let root;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "pctto-i18n-"));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("i18n catalog", () => {
  it("keeps identical keys in en and pt-BR catalogs with no emojis", () => {
    assert.deepEqual(Object.keys(MESSAGES["pt-BR"]).sort(), Object.keys(MESSAGES.en).sort());
    const emojiPattern = /\p{Extended_Pictographic}/u;
    for (const [locale, table] of Object.entries(MESSAGES)) {
      for (const [key, value] of Object.entries(table)) {
        assert.equal(emojiPattern.test(value), false, `${locale}.${key} must not contain emojis`);
      }
    }
  });

  it("interpolates placeholders and falls back to en for unsupported locales", () => {
    const pt = t("pt-BR", "doctor.summaryFail", { failed: 2, total: 8 });
    assert.match(pt, /2/);
    assert.match(pt, /8/);
    const fallback = t("es-MX", "doctor.summaryPass");
    assert.equal(fallback, MESSAGES.en["doctor.summaryPass"]);
  });

  it("resolves CLI locale by explicitLang -> pctto.local.json -> pctto.json -> envLocale -> en", () => {
    writeFileSync(join(root, "pctto.json"), JSON.stringify({ language: { communication: "en" } }));
    writeFileSync(join(root, "pctto.local.json"), JSON.stringify({ language: { communication: "pt-BR" } }));
    assert.equal(resolveCliLocale({ root, envLocale: "en" }), "pt-BR");
    assert.equal(resolveCliLocale({ root, explicitLang: "en", envLocale: "pt-BR" }), "en");
    rmSync(join(root, "pctto.local.json"));
    assert.equal(resolveCliLocale({ root, envLocale: "pt-BR" }), "en");
    rmSync(join(root, "pctto.json"));
    assert.equal(resolveCliLocale({ root, envLocale: "pt-BR" }), "pt-BR");
    assert.equal(resolveCliLocale({ root }), "en");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test test/i18n.test.mjs`
Expected: FAIL (`Cannot find module '../src/i18n.mjs'`).

- [ ] **Step 3: Implement `src/i18n.mjs`**

Define `MESSAGES` for `en` and `pt-BR` covering:
- `init` wizard prompts (Q1–Q5, team-onboarding banner, default hints) and `init` summary lines (`init.created`, `init.kept`, `init.stacks`, `init.next`, `init.lost`, `init.localizeFallbackNote`)
- `doctor` report labels (`doctor.ok`, `doctor.fail`, `doctor.fixPrefix`, `doctor.summaryPass`, `doctor.summaryFail`) and check message/fix templates keyed by check `id` (`agents-md`, `agents-md-size`, `import-claude.md`, `import-gemini.md`, `gitignore-secrets`, `line-endings`, `editorconfig`, `agent-copies`, `progress`, `adr`, `deny-secret-reads`, `pctto-config`).
Implement `resolveCliLocale` following the exact priority chain (`explicitLang` -> `pctto.local.json` `language.communication` -> `pctto.json` `language.communication` -> `envLocale` -> `"en"`), normalized via `resolveBundledLocale`, and `t(locale, key, params)` replacing `{name}` tokens.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test test/i18n.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/i18n.mjs test/i18n.test.mjs
git commit -m "feat(i18n): add zero-dependency en and pt-BR CLI message catalogs"
```

---

### Task 4: Bundled `en` and `pt-BR` Project Templates + Updated `.agents/` Skills

**Files:**
- Move from `templates/core/` to `templates/locales/en/`:
  - `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `PROGRESS.md`, `docs/adr/README.md`, `docs/adr/_template.md`, `docs/tasks/_template.md`, `docs/guides/security.md`, `docs/guides/accessibility.md`
- Create in `templates/locales/pt-BR/`:
  - `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `PROGRESS.md`, `docs/adr/README.md`, `docs/adr/_template.md`, `docs/tasks/_template.md`, `docs/guides/security.md`, `docs/guides/accessibility.md`
- Modify in `templates/core/`:
  - `gitignore`
  - `.agents/skills/adapt-harness/SKILL.md`
  - `.agents/skills/help/SKILL.md`
  - `.agents/skills/resume/SKILL.md`
  - `.agents/skills/new-task/SKILL.md`
  - `.agents/skills/new-decision/SKILL.md`
  - `.agents/skills/log-progress/SKILL.md`
  - `.agents/skills/retrospective/SKILL.md`
  - `.agents/agents/qa-reviewer.md`
- Create: `test/templates.test.mjs`

**Interfaces:**
- Consumes: none
- Produces:
  - `templates/core/` (locale-neutral files only: `.editorconfig`, `.gitattributes`, `gitignore`, `.claude/settings.json`, `.agents/**`)
  - `templates/locales/en/` and `templates/locales/pt-BR/` (identical relative file sets; both `AGENTS.md` contain exact placeholders `{{LANG_COMMUNICATION}}`, `{{LANG_DOCS}}`, `{{LANG_CODE}}`, and `{{PREFERENCES_LINE}}` under `## Context`, and both stay well under 150 lines)

- [ ] **Step 1: Write the failing parity and hygiene tests in `test/templates.test.mjs`**

```js
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, it } from "node:test";

const ROOT = join(import.meta.dirname, "..");
const CORE_DIR = join(ROOT, "templates", "core");
const LOCALES_DIR = join(ROOT, "templates", "locales");
const EXPECTED_LOCALE_FILES = [
  "AGENTS.md",
  "CLAUDE.md",
  "GEMINI.md",
  "PROGRESS.md",
  "docs/adr/README.md",
  "docs/adr/_template.md",
  "docs/guides/accessibility.md",
  "docs/guides/security.md",
  "docs/tasks/_template.md",
];

function listFiles(dir) {
  return readdirSync(dir, { recursive: true })
    .map((entry) => join(dir, entry))
    .filter((file) => statSync(file).isFile())
    .map((file) => relative(dir, file).split("\\").join("/"))
    .sort();
}

describe("templates parity and hygiene", () => {
  it("keeps identical project-facing files in en and pt-BR", () => {
    const enFiles = listFiles(join(LOCALES_DIR, "en"));
    const ptFiles = listFiles(join(LOCALES_DIR, "pt-BR"));
    assert.deepEqual(enFiles, EXPECTED_LOCALE_FILES);
    assert.deepEqual(ptFiles, enFiles);
  });

  it("keeps AGENTS.md under 150 lines with language placeholders and CLAUDE/GEMINI imports in every locale", () => {
    for (const locale of ["en", "pt-BR"]) {
      const agents = readFileSync(join(LOCALES_DIR, locale, "AGENTS.md"), "utf8").replace(/\r\n/g, "\n");
      assert.ok(agents.split("\n").length <= 120, `${locale} AGENTS.md should leave headroom under 150 lines`);
      for (const token of ["{{LANG_COMMUNICATION}}", "{{LANG_DOCS}}", "{{LANG_CODE}}", "{{PREFERENCES_LINE}}"]) {
        assert.ok(agents.includes(token), `${locale} AGENTS.md must include ${token}`);
      }
      assert.ok(readFileSync(join(LOCALES_DIR, locale, "CLAUDE.md"), "utf8").includes("@AGENTS.md"));
      assert.ok(readFileSync(join(LOCALES_DIR, locale, "GEMINI.md"), "utf8").includes("@AGENTS.md"));
    }
  });

  it("includes pctto.local.json and CLAUDE.local.md in gitignore template and contains no emojis anywhere", () => {
    const gitignore = readFileSync(join(CORE_DIR, "gitignore"), "utf8");
    assert.match(gitignore, /^pctto\.local\.json$/m);
    assert.match(gitignore, /^CLAUDE\.local\.md$/m);

    const emojiPattern = /\p{Extended_Pictographic}/u;
    for (const dir of [CORE_DIR, join(LOCALES_DIR, "en"), join(LOCALES_DIR, "pt-BR")]) {
      for (const file of listFiles(dir)) {
        const text = readFileSync(join(dir, file), "utf8");
        assert.equal(emojiPattern.test(text), false, `${file} must not contain emojis`);
      }
    }
  });

  it("instructs every .agents skill and qa-reviewer to honor pctto.json and pctto.local.json", () => {
    const agentFiles = listFiles(join(CORE_DIR, ".agents"));
    for (const file of agentFiles) {
      const text = readFileSync(join(CORE_DIR, ".agents", file), "utf8");
      assert.match(text, /pctto\.json/, `.agents/${file} must reference pctto.json`);
    }
    const adapt = readFileSync(join(CORE_DIR, ".agents", "skills", "adapt-harness", "SKILL.md"), "utf8");
    assert.match(adapt, /pctto\.local\.json/);
    assert.match(adapt, /language\.docs/);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test test/templates.test.mjs`
Expected: FAIL (`templates/locales/en` does not exist yet).

- [ ] **Step 3: Create `templates/locales/en/` and `templates/locales/pt-BR/`, update `gitignore` and `.agents/` files**

1. Copy the 9 project-facing files into `templates/locales/en/` (leave the legacy copies in `templates/core/` until Task 5 updates `src/init.mjs`, so `npm test` stays green on Task 4's commit).
2. Update `templates/locales/en/AGENTS.md` `## Context` section to include:
   - `- Languages: communication={{LANG_COMMUNICATION}}, docs={{LANG_DOCS}}, code={{LANG_CODE}} (see pctto.json; personal overrides and local OS/shell live in pctto.local.json)`
   - `{{PREFERENCES_LINE}}`
   - Also mention `pctto.json` in `## Map`.
3. Create natural, professional, emoji-free Brazilian Portuguese translations for all 9 files in `templates/locales/pt-BR/`, preserving PCTTO headings (`Persona`, `Contexto`, `Tarefa`, `Técnicas`, `Saída`, `Regras`, `Mapa`), all `@AGENTS.md` imports in `CLAUDE.md` and `GEMINI.md`, all URLs/standards references (OWASP ASVS, WCAG 2.2 AA, ISTQB CT-GenAI) in `security.md` and `accessibility.md`, and the exact 4 placeholders in `AGENTS.md`.
4. Add `pctto.local.json` and `CLAUDE.local.md` under `# Local agent settings` in `templates/core/gitignore`.
5. Update `templates/core/.agents/skills/adapt-harness/SKILL.md` to implement the 6 steps from Spec Section 4.3 (read `pctto.json` and `pctto.local.json`, localize project-facing files when `language.docs` does not match scaffolded prose without translating `.agents/`, research stack with URLs, propose ADR in `language.docs`, ask in `language.communication`, apply and run `npx pctto doctor`).
6. Add a concise language/environment directive referencing `pctto.json` and `pctto.local.json` to `help`, `resume`, `new-task`, `new-decision`, `log-progress`, `retrospective`, and `qa-reviewer.md`.

- [ ] **Step 4: Run full test suite to verify it passes**

Run: `npm test`
Expected: PASS (both `test/templates.test.mjs` and existing `test/cli.test.mjs` stay green).

- [ ] **Step 5: Commit**

```powershell
git add templates/ test/templates.test.mjs
git commit -m "feat(templates): add en and pt-BR locale templates and config-aware skills"
```

---

### Task 5: Config-Aware `sync` and `init` (`src/sync.mjs`, `src/init.mjs`)

**Files:**
- Modify: `src/sync.mjs:1-65`
- Modify: `src/init.mjs:1-51`
- Remove duplicated legacy project-facing files from `templates/core/` (the 9 files now served from `templates/locales/<locale>/`)
- Modify: `test/templates.test.mjs` (assert those 9 files no longer exist in `templates/core/`)
- Modify: `test/cli.test.mjs:34-71`

**Interfaces:**
- Consumes:
  - `detectProject`, `detectProjectLanguage` from `src/detect.mjs`
  - `buildLocalConfig`, `buildProjectConfig`, `isBundledLanguage`, `normalizeLanguageTag`, `readProjectConfig`, `resolveAgents`, `resolveBundledLocale` from `src/config.mjs`
- Produces:
  - `syncAgentCopies(root: string) -> string[]` (syncs `.claude/` iff `pctto.json` includes `"claude-code"`, or legacy behavior when `pctto.json` is absent)
  - `verifyAgentCopies(root: string) -> string[]` (same single rule as `syncAgentCopies`)
  - `initProject(root: string, options?: { force?: boolean, language?: { communication?: string, docs?: string, code?: string }, agents?: string[], preferences?: { tone?: string, noEmojis?: boolean, notes?: string[] }, environment?: { os: string, shell: string }, personalCommunicationLanguage?: string }) -> { created: string[], skipped: string[], detected: { stacks: string[], agents: string[], language: string | null }, config: object, localConfig: object, bundledLocale: "en" | "pt-BR", needsAgentLocalization: boolean }`

- [ ] **Step 1: Write the failing tests in `test/cli.test.mjs`**

Add tests inside `describe("init", ...)` and `describe("sync", ...)` asserting:
1. Default `initProject(root)` on an empty folder creates `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.gitignore`, `pctto.json` (`en` / `claude-code, antigravity`), `pctto.local.json`, stamps `communication=en, docs=en, code=en` in `AGENTS.md`, and passes `runDoctor(root)`.
2. `initProject(root)` on a repo with a Portuguese `README.md` (and no options passed) automatically detects `pt-BR`, generates Portuguese `AGENTS.md` / `PROGRESS.md` / `docs/guides/security.md`, writes `pctto.json` with `docs: "pt-BR"`, `communication: "pt-BR"`, `code: "en"`, and passes `runDoctor(root)`.
3. Non-bundled language (`language: { communication: "es-MX", docs: "es-MX", code: "en" }`) writes `es-MX` in `pctto.json` and `AGENTS.md`, scaffolds from `en` (`bundledLocale: "en"`), sets `needsAgentLocalization: true`, and passes `runDoctor(root)`.
4. Team onboarding (existing `pctto.json` + customized `AGENTS.md`, `force: false`): keeps both untouched, creates missing `pctto.local.json` and restores missing `PROGRESS.md` in the existing `pctto.json`'s `language.docs` (`pt-BR`) and `agents` (`["antigravity"]`).
5. Malformed existing `pctto.json` with `force: false`: does not crash and does not overwrite the broken `pctto.json` (lists `"pctto.json"` in `skipped`).
6. Agent filtering (`agents: ["antigravity"]`): creates `GEMINI.md` and `.agents/`, does NOT create `CLAUDE.md`, `.claude/settings.json`, or `.claude/skills/`; even if a local `.claude/settings.local.json` exists, `syncAgentCopies(root)` returns `[]` and `verifyAgentCopies(root)` returns `[]`.
7. In `test/templates.test.mjs`: assert none of the 9 project-facing files exist under `templates/core/`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test test/cli.test.mjs`
Expected: FAIL (existing `initProject` still looks only at `templates/core/` and ignores `pctto.json`).

- [ ] **Step 3: Update `src/sync.mjs` and `src/init.mjs`**

- In `src/sync.mjs`: add helper `resolveTargetDirs(root)` that calls `readProjectConfig(root)`:
  - When `exists && data && Array.isArray(data.agents)`: include `".claude"` iff `data.agents.includes("claude-code")`.
  - Otherwise (legacy repo without `pctto.json`): return `[".claude"]`.
  - Use `resolveTargetDirs(root)` inside `folderPairs(root)` so `syncAgentCopies` and `verifyAgentCopies` share the single authoritative rule.
- In `src/init.mjs`:
  1. Read existing `pctto.json` (when `!force` and valid `data` exists, reuse its `language`, `agents`, and `preferences`).
  2. Run `detectProject(root)` and `detectProjectLanguage(root)`.
  3. Resolve `agents` via `resolveAgents({ existingAgents, explicitAgents: options.agents, detectedAgents: detected.agents })`.
  4. Resolve `language`: when reusing existing `pctto.json`, keep its values; otherwise use `options.language` fields falling back to `detectedLanguage ?? "en"` for `communication`/`docs` and `"en"` for `code`, normalized via `normalizeLanguageTag`.
  5. Resolve `bundledLocale = resolveBundledLocale(config.language.docs)` and `needsAgentLocalization = !isBundledLanguage(config.language.docs)`.
  6. Remove the 9 legacy project-facing files from `templates/core/` so `templates/core/` holds only locale-neutral files.
  7. Filter candidate files from `templates/core/` and `templates/locales/<bundledLocale>/`:
     - Skip `CLAUDE.md` and `.claude/settings.json` unless `agents.includes("claude-code")`.
     - Skip `GEMINI.md` unless `agents.includes("antigravity")`.
  8. When writing `AGENTS.md`, replace `{{LANG_COMMUNICATION}}`, `{{LANG_DOCS}}`, `{{LANG_CODE}}`, and `{{PREFERENCES_LINE}}` (omitting empty preferences line cleanly so there are no blank placeholder lines) and write with LF line endings.
  9. Write `pctto.json` and `pctto.local.json` (2-space indented JSON + trailing `\n`), skipping each if it already exists on disk (even if malformed) and `!force`.
  10. Call `syncAgentCopies(root)` and return `{ created, skipped, detected: { ...detected, language: detectedLanguage }, config, localConfig, bundledLocale, needsAgentLocalization }`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test test/cli.test.mjs test/templates.test.mjs`
Expected: PASS (note: if `runDoctor` does not yet have `pctto-config`, all existing + new `init`/`sync` assertions pass; Task 6 adds the `doctor` checks).

- [ ] **Step 5: Commit**

```powershell
git add src/sync.mjs src/init.mjs test/cli.test.mjs
git commit -m "feat(init,sync): support locale templates, config files, and agent filtering"
```

---

### Task 6: Config Validation, Local Ignores, and Localized Report in `doctor` (`src/doctor.mjs`)

**Files:**
- Modify: `src/doctor.mjs:1-137`
- Modify: `test/cli.test.mjs:73-91`

**Interfaces:**
- Consumes:
  - `readProjectConfig`, `validateProjectConfig` from `src/config.mjs`
  - `t` from `src/i18n.mjs`
- Produces:
  - `runDoctor(root: string) -> Array<{ id: string, ok: boolean, message: string, fix?: string }>` (adds `pctto-config` check and `pctto.local.json` + `CLAUDE.local.md` in `gitignore-secrets`; keeps stable English `id`, `message`, `fix` for `--json`)
  - `formatReport(results, locale?: string) -> string` (renders localized human output for `en` / `pt-BR`; defaults to `"en"` when `locale` omitted)

- [ ] **Step 1: Write the failing tests in `test/cli.test.mjs`**

Add tests inside `describe("doctor", ...)` asserting:
1. `gitignore-secrets` fails when `pctto.local.json` or `CLAUDE.local.md` is missing from `.gitignore`.
2. `pctto-config` passes for valid `pctto.json` (including non-bundled language `es-MX`), fails cleanly with actionable `fix` when `pctto.json` is missing, and fails cleanly (no crash) when `pctto.json` contains malformed JSON or empty `language.docs`.
3. `agent-copies` passes when `pctto.json` has `agents: ["antigravity"]` and `.claude/settings.local.json` exists locally.
4. `formatReport(results, "pt-BR")` renders Portuguese summary and labels without altering `runDoctor(root)` English IDs/messages.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test test/cli.test.mjs`
Expected: FAIL (`pctto-config` check missing; `gitignore-secrets` does not check `pctto.local.json`; `formatReport` ignores `locale`).

- [ ] **Step 3: Update `src/doctor.mjs`**

1. Append `"pctto.local.json"` and `"CLAUDE.local.md"` to `REQUIRED_IGNORES`.
2. Add `checkConfig(root)`:
   - Call `readProjectConfig(root)`.
   - If `!exists`: return `[check("pctto-config", false, "pctto.json is missing", "Run: pctto init")]`.
   - If `error`: return `[check("pctto-config", false, \`pctto.json is invalid JSON: ${error}\`, "Fix the JSON syntax in pctto.json or re-create it with: pctto init --force")]`.
   - Run `validateProjectConfig(data)`; if `!ok`, return `[check("pctto-config", false, \`pctto.json is invalid: ${errors.join("; ")}\`, "Fix the reported fields in pctto.json.")]`.
   - Otherwise return `[check("pctto-config", true, "pctto.json is valid")]`.
3. Include `...checkConfig(root)` in `runDoctor(root)`.
4. Update `formatReport(results, locale = "en")`: when `locale === "pt-BR"`, translate the status labels (`ok` / `FALHA`), `correcao:` prefix, summary line, and known check messages/fixes via `t("pt-BR", ...)` (passing through dynamic details like missing ignore list or line count); keep `"en"` output identical to existing format.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test test/cli.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/doctor.mjs test/cli.test.mjs
git commit -m "feat(doctor): validate pctto.json, require local ignores, and localize report"
```

---

### Task 7: Interactive Wizard (`src/prompt.mjs`) and CLI Integration (`src/cli.mjs`)

**Files:**
- Create: `src/prompt.mjs`
- Modify: `src/cli.mjs:1-94`
- Create: `test/prompt.test.mjs`
- Modify: `test/cli.test.mjs`

**Interfaces:**
- Consumes:
  - `t` from `src/i18n.mjs`
  - `detectEnvironment`, `detectProject`, `detectProjectLanguage` from `src/detect.mjs`
  - `readProjectConfig`, `resolveAgents`, `normalizeLanguageTag` from `src/config.mjs`
  - `resolveCliLocale` from `src/i18n.mjs`
  - `initProject` from `src/init.mjs`
  - `formatReport`, `runDoctor` from `src/doctor.mjs`
- Produces:
  - `runInitWizard(opts: { locale: string, defaults: { communication: string, docs: string, code: string, agents: string[], noEmojis: boolean, notes: string[], environment: { os: string, shell: string, locale: string } }, existingProjectConfig?: object | null, input?: Readable, output?: Writable }) -> Promise<{ language: { communication: string, docs: string, code: string }, agents: string[], preferences: { tone: string, noEmojis: boolean, notes: string[] }, personalCommunicationLanguage?: string }>`
  - Updated `run(argv: string[], io?: { isTTY?: boolean, env?: object, input?: Readable, output?: Writable }) -> Promise<number>` in `src/cli.mjs`

- [ ] **Step 1: Write the failing tests in `test/prompt.test.mjs` and CLI integration tests in `test/cli.test.mjs`**

In `test/prompt.test.mjs`:
```js
import assert from "node:assert/strict";
import { PassThrough } from "node:stream";
import { describe, it } from "node:test";
import { runInitWizard } from "../src/prompt.mjs";

function runWithAnswers(opts, lines) {
  const input = new PassThrough();
  const output = new PassThrough();
  let printed = "";
  output.on("data", (chunk) => { printed += chunk.toString("utf8"); });
  const promise = runInitWizard({ ...opts, input, output });
  input.end(`${lines.join("\n")}\n`);
  return promise.then((result) => ({ result, printed }));
}

describe("runInitWizard", () => {
  const baseDefaults = {
    communication: "pt-BR",
    docs: "pt-BR",
    code: "en",
    agents: ["claude-code", "antigravity"],
    noEmojis: false,
    notes: [],
    environment: { os: "windows", shell: "powershell", locale: "pt-BR" },
  };

  it("accepts all detected defaults when pressing Enter on every prompt", async () => {
    const { result } = await runWithAnswers({ locale: "pt-BR", defaults: baseDefaults }, ["", "", "", "", "", ""]);
    assert.deepEqual(result.language, { communication: "pt-BR", docs: "pt-BR", code: "en" });
    assert.deepEqual(result.agents, ["claude-code", "antigravity"]);
    assert.equal(result.preferences.noEmojis, false);
    assert.equal(result.personalCommunicationLanguage, undefined);
  });

  it("skips project questions (Q1-Q4) during team onboarding when pctto.json already exists", async () => {
    const existing = {
      schemaVersion: 1,
      language: { communication: "en", docs: "en", code: "en" },
      agents: ["claude-code"],
      preferences: { tone: "direct", noEmojis: true, notes: [] },
    };
    const { result, printed } = await runWithAnswers(
      {
        locale: "pt-BR",
        defaults: { ...baseDefaults, communication: "en", docs: "en", environment: { os: "windows", shell: "powershell", locale: "pt-BR" } },
        existingProjectConfig: existing,
      },
      ["pt-BR"],
    );
    assert.deepEqual(result.language, existing.language);
    assert.deepEqual(result.agents, ["claude-code"]);
    assert.equal(result.personalCommunicationLanguage, "pt-BR");
    assert.match(printed, /pctto\.json/);
  });
});
```

In `test/cli.test.mjs`, add CLI integration tests (invoking `run(argv, io)` or `execFileSync(process.execPath, ["bin/pctto.mjs", ...])`):
1. `pctto init <dir> --yes` in an empty folder with `LANG=pt_BR.UTF-8` uses the OS locale fallback (`pt-BR`) for `docs`/`communication` and `"en"` for `code`.
2. `pctto init <dir> --yes` in a folder with an English `README.md` and `LANG=pt_BR.UTF-8` detects `"en"` from the project (NOT `pt-BR` from OS!).
3. `pctto init <dir> --yes --lang es-MX --agents claude-code` writes `es-MX` in `pctto.json`, omits `GEMINI.md`, and prints the `adapt-harness` localization note.
4. `pctto detect <dir>` outputs JSON containing `stacks`, `agents`, `language`, and `environment`.
5. `pctto doctor <dir> --json` always outputs English check IDs/messages even in a `pt-BR` project, while `pctto doctor <dir>` (text mode) prints Portuguese output in a `pt-BR` project.

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test test/prompt.test.mjs test/cli.test.mjs`
Expected: FAIL (`Cannot find module '../src/prompt.mjs'`; new CLI flags unrecognized).

- [ ] **Step 3: Implement `src/prompt.mjs` and update `src/cli.mjs`**

- In `src/prompt.mjs` (keep well under 100 lines per ADR 0001):
  - Use `createInterface({ input, output })` from `node:readline/promises` with `try / finally { rl.close(); }`.
  - When `existingProjectConfig` is provided: print localized team-onboarding note, display detected `os`/`shell`, ask only Q5 (optional personal communication language override, suggesting `defaults.environment.locale` when it differs from `existingProjectConfig.language.communication`), and return `existingProjectConfig` fields plus `personalCommunicationLanguage`.
  - Otherwise ask Q1 (project comm & docs language), Q2 (code/commit language), Q3 (agents CSV), Q4a/b (avoid emojis y/N + optional short note), and Q5 (show detected `os`/`shell` + optional personal chat language override if different).
- In `src/cli.mjs`:
  1. Add options to `parseArgs`: `yes` (`short: "y"`), `lang`, `comm-lang`, `docs-lang`, `code-lang`, `agents`.
  2. Update `HELP` text with the new `init` flags.
  3. Make `runInit(root, options, io)` async:
     - Detect project (`detectProject`, `detectProjectLanguage`), host environment (`detectEnvironment({ env: io?.env })`), and existing `pctto.json` (when `!options.force`).
     - Resolve default project language strictly in spec order: existing `pctto.json` -> explicit flags (`--lang`, `--docs-lang`, `--comm-lang`) -> `detectProjectLanguage(root)` -> `detectEnvironment().locale` -> `"en"`.
     - Run `runInitWizard` iff `(io.isTTY ?? (process.stdin.isTTY && process.stdout.isTTY)) && !options.yes`.
     - Call `initProject(root, resolvedOptions)`.
     - Print localized summary (`t(cliLocale, ...)`), including `init.localizeFallbackNote` when `result.needsAgentLocalization` is true.
  4. Update `runDoctorCommand` to resolve `cliLocale = resolveCliLocale({ root, envLocale: detectEnvironment().locale })` and pass it to `formatReport(results, cliLocale)` while keeping `--json` raw English JSON.
  5. Update `detect` command to output `{ ...detectProject(root), language: detectProjectLanguage(root), environment: detectEnvironment() }`.

- [ ] **Step 4: Run all tests to verify they pass**

Run: `npm test`
Expected: PASS (every test file passes with zero failures).

- [ ] **Step 5: Commit**

```powershell
git add src/prompt.mjs src/cli.mjs test/prompt.test.mjs test/cli.test.mjs
git commit -m "feat(cli): add interactive init wizard, language flags, and localized CLI output"
```

---

### Task 8: ADR 0002, Repository Dogfooding, and Documentation Updates

**Files:**
- Create: `docs/adr/0002-config-layers-and-localization.md`
- Create: `pctto.json`
- Modify: `.gitignore`
- Modify: `AGENTS.md`
- Modify: `docs/references.md`
- Modify: `README.md`
- Modify: `PROGRESS.md`

**Interfaces:**
- Consumes: completed CLI (`bin/pctto.mjs doctor`, `npm test`)
- Produces: compliant `pctto` repository that passes `npm test` and `node bin/pctto.mjs doctor` with zero warnings/failures.

- [ ] **Step 1: Create `docs/adr/0002-config-layers-and-localization.md`**

Follow `docs/adr/_template.md` style (matching `docs/adr/0001-zero-dependencies.md`), Status: `Accepted`, Date: `2026-12-12`, documenting:
- Context: mixed-language files in non-English repositories; need for shared vs. personal/machine configuration without adding runtime dependencies.
- Options considered: (1) English-only static templates; (2) YAML/TOML config + full N-language translation of skills and templates; (3) Two JSON config layers (`pctto.json` / `pctto.local.json`) + hybrid localization (`en` and `pt-BR` bundled project-facing templates with parity tests, English `.agents/` engine, `adapt-harness` fallback for other languages).
- Decision: Option 3; updates the `AGENTS.md` constraint from "every template is in English" to "bundled project-facing templates in `en` and `pt-BR` kept in parity by tests; internal `.agents/` skills remain English".
- Consequences: parity test required on template changes; easy migration path for `0.2` (`pctto update`) via `schemaVersion: 1`.

- [ ] **Step 2: Dogfood `pctto.json` and update `.gitignore`, `AGENTS.md`, `README.md`, `docs/references.md`, and `PROGRESS.md`**

1. Create `pctto.json` at repository root with `schemaVersion: 1`, `language: { communication: "en", docs: "en", code: "en" }`, `agents: ["claude-code", "antigravity"]`, `preferences: { tone: "direct", noEmojis: true, notes: [] }`.
2. Add `pctto.local.json` and `CLAUDE.local.md` to root `.gitignore`.
3. Update root `AGENTS.md`: replace `every template is in English` with `bundled project-facing templates ship in en and pt-BR with parity tests (ADR 0002); internal .agents/ skills stay in English` (keeping `AGENTS.md` well under 150 lines).
4. Update `README.md` command table to document the new `pctto init` flags (`--yes`, `--lang`, `--docs-lang`, `--comm-lang`, `--code-lang`, `--agents`), `pctto.json` / `pctto.local.json`, and updated `pctto detect`.
5. Update `docs/references.md` adding only verified URLs consulted during brainstorming (BMAD Method `https://bmad-method.org`, GitHub Spec Kit `https://github.com/github/spec-kit`, OpenSpec `https://openspec.dev`, Claude Code memory/config docs — mark `[SOURCE REQUIRED]` for any URL not directly verified).
6. Update `PROGRESS.md` Log table with date `2026-12-12`, summary of changes, and verification commands run.

- [ ] **Step 3: Run full verification suite**

Run:
```powershell
npm test
node bin/pctto.mjs doctor
node bin/pctto.mjs doctor --json
```
Expected:
- `npm test`: exit 0, all tests pass.
- `node bin/pctto.mjs doctor`: exit 0, `All checks passed.` (including `pctto.json is valid` and `.gitignore covers secrets and local agent settings`).
- `node bin/pctto.mjs doctor --json`: valid JSON array where every item has `"ok": true`.

- [ ] **Step 4: Commit**

```powershell
git add docs/adr/0002-config-layers-and-localization.md pctto.json .gitignore AGENTS.md README.md docs/references.md PROGRESS.md
git commit -m "docs: record ADR 0002 and dogfood pctto.json in repository"
```
