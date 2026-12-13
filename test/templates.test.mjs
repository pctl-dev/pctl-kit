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
  it("keeps identical project-facing files in en and pt-BR and removes them from core", () => {
    const enFiles = listFiles(join(LOCALES_DIR, "en"));
    const ptFiles = listFiles(join(LOCALES_DIR, "pt-BR"));
    assert.deepEqual(enFiles, EXPECTED_LOCALE_FILES);
    assert.deepEqual(ptFiles, enFiles);
    for (const file of EXPECTED_LOCALE_FILES) {
      assert.equal(
        existsSync(join(CORE_DIR, file)),
        false,
        `${file} should live under templates/locales/, not templates/core/`,
      );
    }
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

  it("includes pctl.local.json and CLAUDE.local.md in gitignore template and contains no emojis anywhere", () => {
    const gitignore = readFileSync(join(CORE_DIR, "gitignore"), "utf8");
    assert.match(gitignore, /^pctl\.local\.json$/m);
    assert.match(gitignore, /^CLAUDE\.local\.md$/m);

    const emojiPattern = /\p{Extended_Pictographic}/u;
    for (const dir of [CORE_DIR, join(LOCALES_DIR, "en"), join(LOCALES_DIR, "pt-BR")]) {
      for (const file of listFiles(dir)) {
        const text = readFileSync(join(dir, file), "utf8");
        assert.equal(emojiPattern.test(text), false, `${file} must not contain emojis`);
      }
    }
  });

  it("structures AGENTS.md and task templates around the four PCTL pillars in every locale", () => {
    const pillarsByLocale = {
      en: ["## Persona", "## Context", "## Task", "## Limits"],
      "pt-BR": ["## Persona", "## Contexto", "## Tarefa", "## Limites"],
    };
    for (const [locale, headings] of Object.entries(pillarsByLocale)) {
      for (const file of ["AGENTS.md", "docs/tasks/_template.md"]) {
        const text = readFileSync(join(LOCALES_DIR, locale, file), "utf8");
        for (const heading of headings) {
          assert.ok(text.includes(heading), `${locale}/${file} must include ${heading}`);
        }
      }
    }
  });

  it("instructs every .agents skill and qa-reviewer to honor pctl.json and pctl.local.json", () => {
    const agentFiles = listFiles(join(CORE_DIR, ".agents"));
    for (const file of agentFiles) {
      const text = readFileSync(join(CORE_DIR, ".agents", file), "utf8");
      assert.match(text, /pctl\.json/, `.agents/${file} must reference pctl.json`);
    }
    const adapt = readFileSync(join(CORE_DIR, ".agents", "skills", "adapt-harness", "SKILL.md"), "utf8");
    assert.match(adapt, /pctl\.local\.json/);
    assert.match(adapt, /language\.docs/);
  });
});
