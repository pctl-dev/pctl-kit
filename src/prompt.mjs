import { createInterface } from "node:readline";
import { normalizeLanguageTag } from "./config.mjs";
import { t } from "./i18n.mjs";

function parseYesNo(raw, fallback) {
  const value = raw.trim().toLowerCase();
  if (!value) return fallback;
  if (["y", "yes", "s", "sim"].includes(value)) return true;
  if (["n", "no", "nao", "não"].includes(value)) return false;
  return fallback;
}

function parseAgentsList(raw, fallback) {
  const trimmed = raw.trim();
  if (!trimmed) return [...fallback];
  const parsed = trimmed.split(",").map((part) => part.trim()).filter(Boolean);
  return parsed.length > 0 ? [...new Set(parsed)] : [...fallback];
}

function parsePersonalOverride(raw, projectLang, suggested) {
  const trimmed = raw.trim();
  if (trimmed === "-") return undefined;
  if (!trimmed) {
    return suggested && suggested !== projectLang ? normalizeLanguageTag(suggested) : undefined;
  }
  const normalized = normalizeLanguageTag(trimmed);
  return normalized === projectLang ? undefined : normalized;
}

/**
 * Interactive 3-to-5 prompt setup wizard using Node built-in readline.
 * Uses the async line iterator so both live TTYs and buffered/piped streams work cleanly.
 */
export async function runInitWizard({
  locale = "en",
  defaults,
  existingProjectConfig = null,
  input = process.stdin,
  output = process.stdout,
}) {
  const rl = createInterface({ input, output, terminal: Boolean(input.isTTY) });
  const lines = rl[Symbol.asyncIterator]();
  const ask = async (promptText) => {
    output.write(promptText);
    const { value, done } = await lines.next();
    return done ? "" : value;
  };

  try {
    let language;
    let agents;
    let preferences;

    if (existingProjectConfig) {
      output.write(`${t(locale, "wizard.onboarding")}\n`);
      language = {
        communication: existingProjectConfig.language?.communication ?? defaults.communication,
        docs: existingProjectConfig.language?.docs ?? defaults.docs,
        code: existingProjectConfig.language?.code ?? defaults.code,
      };
      agents = Array.isArray(existingProjectConfig.agents)
        ? [...existingProjectConfig.agents]
        : [...defaults.agents];
      const existingNotes = Array.isArray(existingProjectConfig.preferences?.notes)
        ? existingProjectConfig.preferences.notes.map((n) => String(n))
        : [];
      preferences = {
        tone: existingProjectConfig.preferences?.tone ?? "direct",
        noEmojis: Boolean(existingProjectConfig.preferences?.noEmojis),
        notes: existingNotes,
      };
    } else {
      output.write(`${t(locale, "wizard.header")}\n`);
      const q1 = await ask(t(locale, "wizard.q1Language", { default: defaults.docs }));
      const projLang = q1.trim() ? normalizeLanguageTag(q1) : defaults.docs;
      const q2 = await ask(t(locale, "wizard.q2CodeLanguage", { default: defaults.code }));
      const codeLang = q2.trim() ? normalizeLanguageTag(q2) : defaults.code;
      const q3 = await ask(t(locale, "wizard.q3Agents", { default: defaults.agents.join(", ") }));
      agents = parseAgentsList(q3, defaults.agents);
      const noEmojiDefault = defaults.noEmojis ? (locale === "pt-BR" ? "s" : "y") : "n";
      const q4a = await ask(t(locale, "wizard.q4NoEmojis", { default: noEmojiDefault }));
      const noEmojis = parseYesNo(q4a, defaults.noEmojis);
      const q4b = await ask(t(locale, "wizard.q4Note"));
      const notes = q4b.trim() ? [...(defaults.notes ?? []), q4b.trim()] : [...(defaults.notes ?? [])];
      language = { communication: projLang, docs: projLang, code: codeLang };
      preferences = { tone: "direct", noEmojis, notes };
    }

    const env = defaults.environment;
    output.write(`${t(locale, "wizard.q5EnvInfo", { os: env.os, shell: env.shell })}\n`);
    const suggestsLocal = env.locale && env.locale !== language.communication;
    const q5Prompt = suggestsLocal
      ? t(locale, "wizard.q5PersonalLangSuggest", {
          suggested: env.locale,
          projectLang: language.communication,
        })
      : t(locale, "wizard.q5PersonalLang", { projectLang: language.communication });
    const q5 = await ask(q5Prompt);
    const personalCommunicationLanguage = parsePersonalOverride(
      q5,
      language.communication,
      suggestsLocal ? env.locale : undefined,
    );

    return { language, agents, preferences, personalCommunicationLanguage };
  } finally {
    rl.close();
  }
}
