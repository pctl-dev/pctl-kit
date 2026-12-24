import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildLocalConfig,
  buildProjectConfig,
  isBundledLanguage,
  readProjectConfig,
  resolveAgents,
  resolveBundledLocale,
  validateProjectConfig,
} from "./config.mjs";
import { detectProject, detectProjectLanguage } from "./detect.mjs";
import { findObstacle, toPosix } from "./paths.mjs";
import { installAgentCopies } from "./sync.mjs";

const TEMPLATES_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "templates");
const CORE_DIR = join(TEMPLATES_ROOT, "core");
const LOCALES_DIR = join(TEMPLATES_ROOT, "locales");

// npm drops files named .gitignore from published packages, so the template ships without the dot.
const RENAMES = { gitignore: ".gitignore" };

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

function writeJsonIfAllowed(root, filename, data, { force, created, skipped }) {
  const destination = join(root, filename);
  if (findObstacle(root, filename) || (existsSync(destination) && !force)) {
    skipped.push(filename);
    return;
  }
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  created.push(filename);
}

/**
 * Copies the core and localized harness into a project. Existing files are kept unless force
 * is set, so running init twice, or onboarding onto a repo with pctl.json, is safe. Links are kept
 * even with force.
 */
export function initProject(root, options = {}) {
  const {
    force = false,
    language,
    agents: explicitAgents,
    preferences,
    environment,
    personalCommunicationLanguage,
  } = options;

  const existing = !force ? readProjectConfig(root) : { exists: false, data: null, error: null };
  const detected = detectProject(root);
  const detectedLanguage = detectProjectLanguage(root);

  const reuseExisting =
    existing.exists && existing.data !== null && validateProjectConfig(existing.data).ok;
  const agents = resolveAgents({
    existingAgents: reuseExisting ? existing.data.agents : undefined,
    explicitAgents,
    detectedAgents: detected.agents,
  });

  const defaultProjectLang = detectedLanguage ?? "en";
  const config = reuseExisting
    ? buildProjectConfig({
        language: existing.data.language,
        agents,
        preferences: existing.data.preferences,
      })
    : buildProjectConfig({
        language: {
          communication: language?.communication ?? language?.docs ?? defaultProjectLang,
          docs: language?.docs ?? language?.communication ?? defaultProjectLang,
          code: language?.code ?? "en",
        },
        agents,
        preferences,
      });

  const localConfig = buildLocalConfig({
    environment: environment ?? { os: "linux", shell: "unknown" },
    communicationLanguage: personalCommunicationLanguage,
  });

  const bundledLocale = resolveBundledLocale(config.language.docs);
  const needsAgentLocalization = !isBundledLanguage(config.language.docs);
  const localeDir = join(LOCALES_DIR, bundledLocale);

  const created = [];
  const skipped = [];

  const templateEntries = [
    ...listTemplateFiles(CORE_DIR).map((templatePath) => ({ dir: CORE_DIR, templatePath })),
    ...listTemplateFiles(localeDir).map((templatePath) => ({ dir: localeDir, templatePath })),
  ];

  for (const { dir, templatePath } of templateEntries) {
    const name = targetName(templatePath);
    if (!shouldIncludeFile(name, agents)) continue;
    const destination = join(root, name);
    // Never write through a link: the repository may come from someone else and lead anywhere.
    const obstacle = findObstacle(root, name);
    if (obstacle) {
      skipped.push(obstacle);
      continue;
    }
    if (existsSync(destination) && !force) {
      skipped.push(name);
      continue;
    }
    mkdirSync(dirname(destination), { recursive: true });
    if (name === "AGENTS.md") {
      const rendered = renderAgentsMd(readFileSync(join(dir, templatePath), "utf8"), config, bundledLocale);
      writeFileSync(destination, rendered, "utf8");
    } else {
      cpSync(join(dir, templatePath), destination);
    }
    created.push(name);
  }

  writeJsonIfAllowed(root, "pctl.json", config, { force, created, skipped });
  writeJsonIfAllowed(root, "pctl.local.json", localConfig, { force, created, skipped });
  skipped.push(...installAgentCopies(root, { force }));

  return {
    created,
    skipped: [...new Set(skipped)],
    detected: { ...detected, language: detectedLanguage },
    config,
    localConfig,
    bundledLocale,
    needsAgentLocalization,
  };
}
