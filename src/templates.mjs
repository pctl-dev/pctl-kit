import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { toPosix } from "./paths.mjs";

const TEMPLATES_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "templates");
const CORE_DIR = join(TEMPLATES_ROOT, "core");
const LOCALES_DIR = join(TEMPLATES_ROOT, "locales");

// npm drops files named .gitignore from published packages, so the template ships without the dot.
const RENAMES = { gitignore: ".gitignore" };

// What an update may do with each file (ADR 0003). Every file not named here is "owned" by the kit.
const MODES = {
  "AGENTS.md": "managed-blocks",
  "CLAUDE.md": "managed-blocks",
  "GEMINI.md": "managed-blocks",
  ".gitignore": "managed-blocks",
  ".gitattributes": "managed-blocks",
  ".editorconfig": "managed-blocks",
  "PROGRESS.md": "seed",
};

function listTemplateFiles(dir) {
  return readdirSync(dir, { recursive: true })
    .map((name) => join(dir, name))
    .filter((path) => statSync(path).isFile())
    .map((path) => toPosix(relative(dir, path)))
    .sort();
}

function targetName(templatePath) {
  return templatePath
    .split("/")
    .map((part) => RENAMES[part] ?? part)
    .join("/");
}

function shouldIncludeFile(name, agents) {
  if ((name === "CLAUDE.md" || name === ".claude/settings.json") && !agents.includes("claude-code")) {
    return false;
  }
  if (name === "GEMINI.md" && !agents.includes("antigravity")) {
    return false;
  }
  return true;
}

function formatPreferencesLine(preferences, bundledLocale) {
  const parts = [];
  if (preferences.tone && preferences.tone !== "direct") {
    parts.push(bundledLocale === "pt-BR" ? `tom=${preferences.tone}` : `tone=${preferences.tone}`);
  }
  if (preferences.noEmojis) {
    parts.push(bundledLocale === "pt-BR" ? "sem emojis nos arquivos do projeto" : "no emojis in project files");
  }
  for (const note of preferences.notes ?? []) {
    parts.push(note);
  }
  if (parts.length === 0) return "";
  const label = bundledLocale === "pt-BR" ? "Preferências" : "Preferences";
  return `- ${label}: ${parts.join("; ")}`;
}

function renderAgentsMd(rawContent, config, bundledLocale) {
  const prefLine = formatPreferencesLine(config.preferences ?? {}, bundledLocale);
  // Functions, not text: in a replacement text, "$&" and "$$" have a special meaning and would be lost.
  return rawContent
    .replace(/\r\n/g, "\n")
    .replaceAll("{{LANG_COMMUNICATION}}", () => config.language.communication)
    .replaceAll("{{LANG_DOCS}}", () => config.language.docs)
    .replaceAll("{{LANG_CODE}}", () => config.language.code)
    .replaceAll("{{PREFERENCES_LINE}}\n", () => (prefLine ? `${prefLine}\n` : ""));
}

/**
 * Lists the files the kit installs in a project: { name, path, mode }, where `name` is the POSIX path in the
 * project and `path` is the template in this package. `locale` must be a bundled one.
 */
export function listTemplates({ locale, agents }) {
  return [CORE_DIR, join(LOCALES_DIR, locale)].flatMap((dir) =>
    listTemplateFiles(dir)
      .map((templatePath) => ({ name: targetName(templatePath), path: join(dir, templatePath) }))
      .filter(({ name }) => shouldIncludeFile(name, agents))
      .map((template) => ({ ...template, mode: MODES[template.name] ?? "owned" })),
  );
}

/** Returns the exact bytes the kit writes for a template, so that every command produces the same file. */
export function renderTemplate({ name, path }, config, locale) {
  const content = readFileSync(path);
  return name === "AGENTS.md" ? Buffer.from(renderAgentsMd(content.toString("utf8"), config, locale)) : content;
}
