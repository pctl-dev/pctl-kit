import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import {
  BUNDLED_LOCALES,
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
  root = mkdtempSync(join(tmpdir(), "pctl-config-"));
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

  it("falls back to English without a usable tag, and formats script and variant parts", () => {
    for (const tag of [undefined, 42, "", "  ", "-", "c", "POSIX", "posix"]) assert.equal(normalizeLanguageTag(tag), "en");
    for (const [tag, expected] of [
      [" pt_BR ", "pt-BR"],
      ["pt--br", "pt-BR"],
      ["ES", "es"],
      ["ca_ES@valencia", "ca-ES"],
      ["zh-hANT-tw", "zh-Hant-TW"],
      ["ca-ES-valencia", "ca-ES-valencia"],
    ]) {
      assert.equal(normalizeLanguageTag(tag), expected);
    }
  });

  it("maps pt* to pt-BR and everything else to en, and distinguishes bundled languages", () => {
    assert.equal(resolveBundledLocale("pt-BR"), "pt-BR");
    assert.equal(resolveBundledLocale("pt"), "pt-BR");
    assert.equal(resolveBundledLocale("en"), "en");
    assert.equal(resolveBundledLocale("es-MX"), "en");
    assert.equal(isBundledLanguage("pt-BR"), true);
    assert.equal(isBundledLanguage("en"), true);
    assert.equal(isBundledLanguage("es-MX"), false);
    assert.equal(isBundledLanguage("pt"), true);
    assert.equal(isBundledLanguage("pt-PT"), false);
    assert.deepEqual(BUNDLED_LOCALES, ["en", "pt-BR"]);
  });
});

describe("readProjectConfig and validateProjectConfig", () => {
  it("reports exists: false when pctl.json is absent", () => {
    assert.deepEqual(readProjectConfig(root), { exists: false, data: null, error: null });
  });

  it("returns a structured error instead of throwing on malformed JSON", () => {
    writeFileSync(join(root, "pctl.json"), "{ invalid json");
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

    const badPrefs = validateProjectConfig({ preferences: { notes: 123 } });
    assert.equal(badPrefs.ok, false);
    assert.ok(badPrefs.errors.some((e) => e.includes("preferences.notes")));

    const badPrefsRoot = validateProjectConfig({ preferences: "not-an-object" });
    assert.equal(badPrefsRoot.ok, false);
    assert.ok(badPrefsRoot.errors.some((e) => e.includes("preferences")));
  });
});

describe("validateProjectConfig, field by field", () => {
  const object = "pctl.json must be a JSON object";
  const agents = "agents must be an array of non-empty strings";
  const notes = "preferences.notes must be an array of strings";
  for (const [data, errors] of [
    [null, [object]],
    ["text", [object]],
    [[], [object]],
    [{}, []],
    [{ language: null }, ["language must be an object"]],
    [{ language: "en" }, ["language must be an object"]],
    [{ language: ["en"] }, ["language must be an object"]],
    [{ language: { docs: "en" } }, []],
    [{ language: { communication: 1 } }, ["language.communication must be a non-empty string"]],
    [{ language: { docs: "  " } }, ["language.docs must be a non-empty string"]],
    [{ language: { code: "" } }, ["language.code must be a non-empty string"]],
    [{ agents: "claude-code" }, [agents]],
    [{ agents: ["claude-code", 1] }, [agents]],
    [{ agents: ["claude-code", " "] }, [agents]],
    [{ agents: ["claude-code"] }, []],
    [{ preferences: null }, ["preferences must be an object"]],
    [{ preferences: [] }, ["preferences must be an object"]],
    [{ preferences: {} }, []],
    [{ preferences: { notes: "one" } }, [notes]],
    [{ preferences: { notes: ["one", 2] } }, [notes]],
    [{ language: "en", agents: 1, preferences: 1 }, ["language must be an object", agents, "preferences must be an object"]],
  ]) {
    it(JSON.stringify(data), () => {
      assert.deepEqual(validateProjectConfig(data), { ok: errors.length === 0, errors });
    });
  }
});

describe("buildProjectConfig", () => {
  it("fills what is missing", () => {
    assert.deepEqual(buildProjectConfig(), {
      schemaVersion: 1,
      language: { communication: "en", docs: "en", code: "en" },
      agents: DEFAULT_AGENTS,
      preferences: { tone: "direct", noEmojis: false, notes: [] },
    });
    assert.deepEqual(buildProjectConfig({ agents: [] }).agents, DEFAULT_AGENTS);
    assert.equal(buildProjectConfig({ preferences: { tone: "  " } }).preferences.tone, "direct");
    assert.equal(buildProjectConfig({ preferences: { tone: 1 } }).preferences.tone, "direct");
  });

  it("keeps each language in its field, and lets communication and docs stand for each other", () => {
    const language = (value) => buildProjectConfig({ language: value }).language;
    assert.deepEqual(language({ communication: "es", docs: "fr", code: "de" }), { communication: "es", docs: "fr", code: "de" });
    assert.deepEqual(language({ communication: "es" }), { communication: "es", docs: "es", code: "en" });
    assert.deepEqual(language({ docs: "fr" }), { communication: "fr", docs: "fr", code: "en" });
  });

  it("trims preferences and drops empty notes", () => {
    const { preferences } = buildProjectConfig({ preferences: { tone: " formal ", noEmojis: true, notes: [" one ", " ", 2] } });
    assert.deepEqual(preferences, { tone: "formal", noEmojis: true, notes: ["one", "2"] });
  });
});

describe("resolveAgents and buildLocalConfig", () => {
  it("cleans the agent list, and the personal notes and language", () => {
    assert.deepEqual(resolveAgents({ explicitAgents: [" codex ", "", "codex"] }), ["codex"]);
    assert.deepEqual(buildLocalConfig({ communicationLanguage: "  ", notes: [" one ", " "] }), {
      environment: { os: "linux", shell: "unknown" },
      preferences: { notes: ["one"] },
    });
    assert.deepEqual(buildLocalConfig({ notes: "one" }).preferences, { notes: [] });
  });

  it("reads a file with Windows line endings", () => {
    writeFileSync(join(root, "pctl.json"), '{\r\n  "agents": ["codex"]\r\n}\r\n');
    assert.deepEqual(readProjectConfig(root).data, { agents: ["codex"] });
  });

  it("applies precedence: existing -> explicit -> detected -> default", () => {
    assert.deepEqual(resolveAgents({ existingAgents: ["cursor"], explicitAgents: ["claude-code"] }), ["cursor"]);
    assert.deepEqual(resolveAgents({ explicitAgents: ["antigravity"], detectedAgents: ["claude-code"] }), ["antigravity"]);
    assert.deepEqual(resolveAgents({ detectedAgents: ["claude-code"] }), ["claude-code"]);
    assert.deepEqual(resolveAgents({ detectedAgents: [] }), DEFAULT_AGENTS);
  });

  it("builds pctl.local.json without language override when omitted", () => {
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
    writeFileSync(join(root, "pctl.local.json"), JSON.stringify(withOverride));
    assert.equal(readLocalConfig(root).data.language.communication, "pt-BR");
  });
});
