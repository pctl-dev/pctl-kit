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

    const badPrefs = validateProjectConfig({ preferences: { notes: 123 } });
    assert.equal(badPrefs.ok, false);
    assert.ok(badPrefs.errors.some((e) => e.includes("preferences.notes")));

    const badPrefsRoot = validateProjectConfig({ preferences: "not-an-object" });
    assert.equal(badPrefsRoot.ok, false);
    assert.ok(badPrefsRoot.errors.some((e) => e.includes("preferences")));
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
