import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { readProjectConfig, resolveBundledLocale, validateProjectConfig } from "./config.mjs";
import { t } from "./i18n.mjs";
import { readManifest } from "./manifest.mjs";
import { entryAt, statOrNull } from "./paths.mjs";
import { verifyAgentCopies } from "./sync.mjs";

// An AGENTS.md is a map, not a manual: past this size it starts to crowd out the task itself.
const AGENTS_MD_MAX_LINES = 150;
// Antigravity reads at most this many bytes of each rule file and drops the rest (ADR 0008).
const AGENTS_MD_MAX_BYTES = 24000;

const REQUIRED_IGNORES = [
  ".env",
  ".env.*",
  "!.env.example",
  "*.pem",
  "*.key",
  ".mcp.json",
  ".claude/settings.local.json",
  ".gemini/settings.local.json",
  "pctl.local.json",
  "CLAUDE.local.md",
];

function read(root, file) {
  const path = join(root, file);
  return statOrNull(path)?.isFile() ? readFileSync(path, "utf8").replace(/\r\n/g, "\n") : null;
}

// Checks name catalog keys, never text, so a new check only needs an entry in each locale (T-0011).
// level "warn" reports without failing (ADR 0007).
function check(id, ok, { key, params, fixKey, fixParams, level }) {
  return { id, ok, key, params, fixKey, fixParams, level };
}

function checkAgentsMd(root) {
  const content = read(root, "AGENTS.md");
  if (content === null) {
    return [
      check("agents-md", false, { key: "doctor.check.agents-md.fail", fixKey: "doctor.check.agents-md.fix" }),
    ];
  }
  const lines = content.split("\n").length;
  const bytes = statSync(join(root, "AGENTS.md")).size;
  return [
    check("agents-md", true, { key: "doctor.check.agents-md.ok" }),
    check("agents-md-bytes", bytes <= AGENTS_MD_MAX_BYTES, {
      key: "doctor.check.agents-md-bytes.msg",
      params: { bytes, limit: AGENTS_MD_MAX_BYTES },
      fixKey: "doctor.check.agents-md-bytes.fix",
    }),
    check("agents-md-size", lines <= AGENTS_MD_MAX_LINES, {
      key: "doctor.check.agents-md-size.msg",
      params: { lines, limit: AGENTS_MD_MAX_LINES },
      fixKey: "doctor.check.agents-md-size.fix",
    }),
  ];
}

function checkImports(root) {
  return ["CLAUDE.md", "GEMINI.md"]
    .map((file) => ({ file, content: read(root, file) }))
    .filter(({ content }) => content !== null)
    .map(({ file, content }) =>
      check(`import-${file.toLowerCase()}`, content.includes("@AGENTS.md"), {
        key: "doctor.check.import.msg",
        params: { file },
        fixKey: "doctor.check.import.fix",
        fixParams: { file },
      }),
    );
}

function checkGitignore(root) {
  const content = read(root, ".gitignore");
  const entries = new Set((content ?? "").split("\n").map((line) => line.trim()));
  const missing = REQUIRED_IGNORES.filter((entry) => !entries.has(entry));
  const ok = missing.length === 0;
  return [
    check("gitignore-secrets", ok, {
      key: ok ? "doctor.check.gitignore-secrets.ok" : "doctor.check.gitignore-secrets.fail",
      params: { missing: missing.join(", ") },
      fixKey: "doctor.check.gitignore-secrets.fix",
    }),
  ];
}

function checkPortability(root) {
  const attributes = read(root, ".gitattributes") ?? "";
  return [
    check("line-endings", /eol=lf/.test(attributes), {
      key: "doctor.check.line-endings.msg",
      fixKey: "doctor.check.line-endings.fix",
    }),
    check("editorconfig", existsSync(join(root, ".editorconfig")), {
      key: "doctor.check.editorconfig.msg",
      fixKey: "doctor.check.editorconfig.fix",
    }),
  ];
}

function checkAgentCopies(root) {
  // Without .agents/ there is nothing to compare, which is not the same as copies that match. A warning, not a
  // failure: a project may choose to have only AGENTS.md.
  const { data } = readProjectConfig(root);
  if (data?.agents?.length > 0 && !entryAt(join(root, ".agents"))) {
    return [
      check("agent-copies", false, {
        key: "doctor.check.agent-copies.none",
        fixKey: "doctor.check.agent-copies.none.fix",
        level: "warn",
      }),
    ];
  }
  const problems = verifyAgentCopies(root);
  const ok = problems.length === 0;
  return [
    check("agent-copies", ok, {
      key: ok ? "doctor.check.agent-copies.ok" : "doctor.check.agent-copies.fail",
      params: { problems: problems.join("; ") },
      fixKey: "doctor.check.agent-copies.fix",
    }),
  ];
}

// A warning: without the manifest everything works, except updating the files that pctl installed.
function checkManifest(root) {
  const { state, reason } = readManifest(root);
  if (state === "ok") return [check("manifest", true, { key: "doctor.check.manifest.ok" })];
  if (state === "newer") {
    return [
      check("manifest", false, {
        key: "doctor.check.manifest.newer",
        fixKey: "doctor.check.manifest.newer.fix",
        level: "warn",
      }),
    ];
  }
  if (state === "invalid") {
    return [
      check("manifest", false, {
        key: "doctor.check.manifest.invalid",
        params: { reason },
        fixKey: "doctor.check.manifest.invalid.fix",
        level: "warn",
      }),
    ];
  }
  // Without pctl.json the harness was never installed here, and another check says to run init.
  if (!readProjectConfig(root).exists) return [];
  return [
    check("manifest", false, {
      key: "doctor.check.manifest.missing",
      fixKey: "doctor.check.manifest.missing.fix",
      level: "warn",
    }),
  ];
}

function checkMemory(root) {
  return [
    check("progress", existsSync(join(root, "PROGRESS.md")), {
      key: "doctor.check.progress.msg",
      fixKey: "doctor.check.progress.fix",
    }),
    check("adr", existsSync(join(root, "docs", "adr")), {
      key: "doctor.check.adr.msg",
      fixKey: "doctor.check.adr.fix",
    }),
  ];
}

// Deny rules that make Claude Code refuse to read .env and .env.* files. Read rules use gitignore
// syntax, so a bare name or a **/ prefix matches at any depth (T-0010 records the experiment).
const ENV_READ_RULES = ["Read(**/.env)", "Read(.env)", "Read(./.env)", "Read(./**/.env)"];
const ENV_VARIANT_READ_RULES = ["Read(**/.env.*)", "Read(.env.*)", "Read(./.env.*)", "Read(./**/.env.*)"];

function checkSecretReads(root) {
  const text = read(root, ".claude/settings.json");
  if (text === null) return [];
  let settings;
  try {
    settings = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch (error) {
    return [
      check("deny-secret-reads", false, {
        key: "doctor.check.deny-secret-reads.invalid",
        params: { error: error.message },
        fixKey: "doctor.check.deny-secret-reads.invalidFix",
      }),
    ];
  }
  const deny = Array.isArray(settings?.permissions?.deny) ? settings.permissions.deny : [];
  const blocks = (rules) => rules.some((rule) => deny.includes(rule));
  return [
    check("deny-secret-reads", blocks(ENV_READ_RULES) && blocks(ENV_VARIANT_READ_RULES), {
      key: "doctor.check.deny-secret-reads.msg",
      fixKey: "doctor.check.deny-secret-reads.fix",
    }),
  ];
}

function checkConfig(root) {
  const { exists, data, error } = readProjectConfig(root);
  if (!exists) {
    return [
      check("pctl-config", false, {
        key: "doctor.check.pctl-config.missing",
        fixKey: "doctor.check.pctl-config.missingFix",
      }),
    ];
  }
  if (error) {
    return [
      check("pctl-config", false, {
        key: "doctor.check.pctl-config.malformed",
        params: { error },
        fixKey: "doctor.check.pctl-config.malformedFix",
      }),
    ];
  }
  const validation = validateProjectConfig(data);
  if (!validation.ok) {
    return [
      check("pctl-config", false, {
        key: "doctor.check.pctl-config.invalid",
        params: { errors: validation.errors.join("; ") },
        fixKey: "doctor.check.pctl-config.invalidFix",
      }),
    ];
  }
  return [check("pctl-config", true, { key: "doctor.check.pctl-config.ok" })];
}

/** Turns a check into its public result, with text from the catalog of the locale. */
export function render({ id, ok, key, params, fixKey, fixParams, level }, locale) {
  const result = { id, ok, message: t(locale, key, params) };
  if (!ok) result.fix = t(locale, fixKey, fixParams);
  if (level) result.level = level;
  return result;
}

/**
 * Runs every check and returns one result per check: { id, ok, message, fix?, level? }.
 * Text is in English unless a locale is given; `--json` relies on that default.
 */
export function runDoctor(root, locale = "en") {
  return [
    ...checkAgentsMd(root),
    ...checkImports(root),
    ...checkGitignore(root),
    ...checkPortability(root),
    ...checkAgentCopies(root),
    ...checkMemory(root),
    ...checkSecretReads(root),
    ...checkConfig(root),
    ...checkManifest(root),
  ].map((result) => render(result, locale));
}

/** Results that make `doctor` exit with 1: warnings are reported but never fail (ADR 0007). */
export function failures(results) {
  return results.filter((result) => !result.ok && result.level !== "warn");
}

/** Formats results already rendered by runDoctor in the same locale. */
export function formatReport(results, locale = "en") {
  const bundled = resolveBundledLocale(locale);
  const label = (r) => {
    if (r.ok) return t(bundled, "doctor.okLabel");
    return t(bundled, r.level === "warn" ? "doctor.warnLabel" : "doctor.failLabel");
  };
  const lines = results.map((r) =>
    r.ok
      ? `  ${label(r)}  ${r.message}`
      : `  ${label(r)}  ${r.message}\n        ${t(bundled, "doctor.fixPrefix")} ${r.fix}`,
  );
  const failed = failures(results).length;
  const warnings = results.filter((r) => !r.ok).length - failed;
  const summary = [];
  if (failed > 0) summary.push(t(bundled, "doctor.summaryFail", { failed, total: results.length }));
  else if (warnings === 0) summary.push(t(bundled, "doctor.summaryPass"));
  if (warnings > 0) summary.push(t(bundled, "doctor.summaryWarn", { warnings }));
  return [...lines, "", ...summary].join("\n");
}
