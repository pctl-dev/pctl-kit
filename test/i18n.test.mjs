import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import { MESSAGES, resolveCliLocale, t } from "../src/i18n.mjs";

let root;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "pctl-i18n-"));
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

  it("uses the same placeholders in every locale", () => {
    const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const [key, value] of Object.entries(MESSAGES.en)) {
      assert.deepEqual(placeholders(MESSAGES["pt-BR"][key]), placeholders(value), key);
    }
  });

  it("has every key the doctor names, in every locale, and no doctor check key left unused", () => {
    // t() falls back to English in silence, so a missing key would only show up on a user's screen.
    const source = readFileSync(new URL("../src/doctor.mjs", import.meta.url), "utf8");
    assert.doesNotMatch(source, /[`'"]doctor\.[^"`'\n]*(\$\{|["'`]\s*\+)/, "keys must be whole literals for this test to see them");
    const used = new Set([...source.matchAll(/"(doctor\.[\w.-]+)"/g)].map((m) => m[1]));
    assert.ok(used.size > 20, "the scan found the keys");
    for (const [locale, table] of Object.entries(MESSAGES)) {
      for (const key of used) assert.ok(key in table, `${locale} lacks ${key}`);
      const unused = Object.keys(table).filter((key) => key.startsWith("doctor.") && !used.has(key));
      assert.deepEqual(unused, [], `${locale} has keys no check uses`);
    }
  });

  it("gives a fixKey to every doctor check that can fail", () => {
    // Without one the check works until the day it fails, and then doctor itself breaks.
    const source = readFileSync(new URL("../src/doctor.mjs", import.meta.url), "utf8");
    const calls = source.split(/(?<!function )\bcheck\(/).slice(1);
    assert.ok(calls.length > 10, "the scan found the checks");
    for (const call of calls) {
      const alwaysPasses = /^\s*[^,]+,\s*true,/.test(call);
      assert.ok(alwaysPasses || call.includes("fixKey:"), `check(${call.trim().split("\n")[0]}`);
    }
  });

  it("spells pt-BR messages with accents", () => {
    const unaccented =
      /\b(nao|ja|voce|ate|esta ausente|proximo|duvida|peca|invalid[oa]|codigo|historico|padrao|padroes|repositorio|sera|serao|so|tambem|copias?|alem|le|possui|ultim[oa]|necessari[oa]|usuario|preferencia|e valid[oa]|a lista|diretorio|\w+(?:cao|coes|sao|soes))\b/i;
    for (const [key, value] of Object.entries(MESSAGES["pt-BR"])) {
      assert.doesNotMatch(value, unaccented, `pt-BR.${key}`);
    }
  });

  it("uses no unexplained jargon in init and doctor messages", () => {
    const jargon =
      /\b(harness|skills?|stacks?|ADRs?|subagents?|subagentes?|quality gate|templates?|scaffold\w*|locale|onboarding|lint\w*|BCP|(?<!eol=)LF)\b/i;
    for (const [locale, table] of Object.entries(MESSAGES)) {
      for (const [key, value] of Object.entries(table)) {
        const prose = value.replace(/\{\w+\}|\S*\/\S*/g, ""); // placeholders and paths are names, not prose
        assert.doesNotMatch(prose, jargon, `${locale}.${key}`);
      }
    }
  });

  it("gives a command, an edit or a sentence for the agent in every doctor fix", () => {
    const step = {
      en: /npx pctl-kit (init|sync)|Ask your agent: "|\b[Aa]dd\b/,
      "pt-BR": /npx pctl-kit (init|sync)|Peça ao seu agente: "|\b[Aa]dicione\b/,
    };
    for (const [locale, table] of Object.entries(MESSAGES)) {
      for (const [key, value] of Object.entries(table)) {
        if (!/^doctor\.check\..*fix$/i.test(key)) continue;
        assert.match(value, step[locale], `${locale}.${key}`);
        // `pctl` alone is not on the PATH of someone who used npx, and --force replaces every file.
        assert.doesNotMatch(value, /(?<!npx )\bpctl (init|sync)|--force/, `${locale}.${key}`);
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

  it("resolves CLI locale by explicitLang -> pctl.local.json -> pctl.json -> envLocale -> en", () => {
    writeFileSync(join(root, "pctl.json"), JSON.stringify({ language: { communication: "en" } }));
    writeFileSync(join(root, "pctl.local.json"), JSON.stringify({ language: { communication: "pt-BR" } }));
    assert.equal(resolveCliLocale({ root, envLocale: "en" }), "pt-BR");
    assert.equal(resolveCliLocale({ root, explicitLang: "en", envLocale: "pt-BR" }), "en");
    rmSync(join(root, "pctl.local.json"));
    assert.equal(resolveCliLocale({ root, envLocale: "pt-BR" }), "en");
    rmSync(join(root, "pctl.json"));
    assert.equal(resolveCliLocale({ root, envLocale: "pt-BR" }), "pt-BR");
    assert.equal(resolveCliLocale({ root }), "en");
  });
});
