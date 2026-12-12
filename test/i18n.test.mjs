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
