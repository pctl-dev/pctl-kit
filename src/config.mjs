import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const DEFAULT_AGENTS = ["claude-code", "antigravity"];
export const BUNDLED_LOCALES = ["en", "pt-BR"];

const LANGUAGE_KEYS = ["communication", "docs", "code"];

/**
 * Normalizes POSIX/BCP 47 locale strings into a clean BCP 47 tag.
 * Examples: "pt_BR.UTF-8" -> "pt-BR", "en_US.UTF-8" -> "en", "es-mx" -> "es-MX".
 */
export function normalizeLanguageTag(tag) {
  if (typeof tag !== "string") return "en";
  const cleaned = tag.trim().split(".")[0].split("@")[0].replace(/_/g, "-");
  if (!cleaned || cleaned.toUpperCase() === "C" || cleaned.toUpperCase() === "POSIX") {
    return "en";
  }
  const parts = cleaned.split("-").filter(Boolean);
  if (parts.length === 0) return "en";
  const primary = parts[0].toLowerCase();
  if (primary === "en") return "en";
  if (parts.length === 1) return primary;
  const formattedRest = parts.slice(1).map((part) => {
    if (part.length === 2) return part.toUpperCase();
    if (part.length === 4) return part[0].toUpperCase() + part.slice(1).toLowerCase();
    return part;
  });
  return [primary, ...formattedRest].join("-");
}

/** Maps any language tag to one of the bundled template/CLI locales ("pt-BR" or "en"). */
export function resolveBundledLocale(tag) {
  const normalized = normalizeLanguageTag(tag);
  return normalized === "pt" || normalized.startsWith("pt-") ? "pt-BR" : "en";
}

/** Returns true when pctl-kit ships native project-facing templates for this language tag. */
export function isBundledLanguage(tag) {
  const normalized = normalizeLanguageTag(tag);
  return normalized === "en" || normalized === "pt" || normalized === "pt-BR";
}

function readJsonFile(path) {
  if (!existsSync(path)) {
    return { exists: false, data: null, error: null };
  }
  try {
    const raw = readFileSync(path, "utf8").replace(/\r\n/g, "\n");
    return { exists: true, data: JSON.parse(raw), error: null };
  } catch (err) {
    return { exists: true, data: null, error: err instanceof Error ? err.message : String(err) };
  }
}

export function readProjectConfig(root) {
  return readJsonFile(join(root, "pctl.json"));
}

export function readLocalConfig(root) {
  return readJsonFile(join(root, "pctl.local.json"));
}

export function validateProjectConfig(data) {
  const errors = [];
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, errors: ["pctl.json must be a JSON object"] };
  }
  if (data.language !== undefined) {
    if (!data.language || typeof data.language !== "object" || Array.isArray(data.language)) {
      errors.push("language must be an object");
    } else {
      for (const key of LANGUAGE_KEYS) {
        if (data.language[key] !== undefined) {
          if (typeof data.language[key] !== "string" || data.language[key].trim().length === 0) {
            errors.push(`language.${key} must be a non-empty string`);
          }
        }
      }
    }
  }
  if (data.agents !== undefined) {
    if (
      !Array.isArray(data.agents) ||
      data.agents.some((agent) => typeof agent !== "string" || agent.trim().length === 0)
    ) {
      errors.push("agents must be an array of non-empty strings");
    }
  }
  if (data.preferences !== undefined) {
    if (!data.preferences || typeof data.preferences !== "object" || Array.isArray(data.preferences)) {
      errors.push("preferences must be an object");
    } else if (
      data.preferences.notes !== undefined &&
      (!Array.isArray(data.preferences.notes) ||
        data.preferences.notes.some((note) => typeof note !== "string"))
    ) {
      errors.push("preferences.notes must be an array of strings");
    }
  }
  return { ok: errors.length === 0, errors };
}

export function resolveAgents({ existingAgents, explicitAgents, detectedAgents } = {}) {
  for (const list of [existingAgents, explicitAgents, detectedAgents]) {
    if (Array.isArray(list) && list.length > 0) {
      return [...new Set(list.map((item) => item.trim()).filter(Boolean))];
    }
  }
  return [...DEFAULT_AGENTS];
}

export function buildProjectConfig({ language = {}, agents, preferences = {} } = {}) {
  const docs = normalizeLanguageTag(language.docs ?? language.communication ?? "en");
  const communication = normalizeLanguageTag(language.communication ?? docs);
  const code = normalizeLanguageTag(language.code ?? "en");
  const normalizedAgents =
    Array.isArray(agents) && agents.length > 0 ? [...agents] : [...DEFAULT_AGENTS];
  const notes = Array.isArray(preferences.notes)
    ? preferences.notes.map((n) => String(n).trim()).filter(Boolean)
    : [];
  return {
    schemaVersion: 1,
    language: { communication, docs, code },
    agents: normalizedAgents,
    preferences: {
      tone: typeof preferences.tone === "string" && preferences.tone.trim() ? preferences.tone.trim() : "direct",
      noEmojis: Boolean(preferences.noEmojis),
      notes,
    },
  };
}

export function buildLocalConfig({ environment = {}, communicationLanguage, notes = [] } = {}) {
  const config = {
    environment: {
      os: environment.os ?? "linux",
      shell: environment.shell ?? "unknown",
    },
  };
  if (typeof communicationLanguage === "string" && communicationLanguage.trim().length > 0) {
    config.language = { communication: normalizeLanguageTag(communicationLanguage) };
  }
  config.preferences = {
    notes: Array.isArray(notes) ? notes.map((n) => String(n).trim()).filter(Boolean) : [],
  };
  return config;
}
