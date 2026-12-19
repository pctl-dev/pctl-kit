import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { readProjectConfig, resolveBundledLocale, validateProjectConfig } from "./config.mjs";
import { t } from "./i18n.mjs";
import { verifyAgentCopies } from "./sync.mjs";

// An AGENTS.md is a map, not a manual: past this size it starts to crowd out the task itself.
const AGENTS_MD_MAX_LINES = 150;
// Antigravity reads at most this many bytes of each rule file and drops the rest (ADR 0008).
const AGENTS_MD_MAX_BYTES = 24000;

const RUN_INIT = "Run: npx pctl-kit init (it adds what is missing and does not change your files)";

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
  return existsSync(path) ? readFileSync(path, "utf8").replace(/\r\n/g, "\n") : null;
}

function check(id, ok, message, fix) {
  return ok ? { id, ok, message } : { id, ok, message, fix };
}

function checkAgentsMd(root) {
  const content = read(root, "AGENTS.md");
  if (content === null) {
    return [check("agents-md", false, "AGENTS.md, the rules your agent follows, is missing", RUN_INIT)];
  }
  const lines = content.split("\n").length;
  const bytes = statSync(join(root, "AGENTS.md")).size;
  return [
    check("agents-md", true, "AGENTS.md, the rules your agent follows, exists"),
    check(
      "agents-md-bytes",
      bytes <= AGENTS_MD_MAX_BYTES,
      `AGENTS.md has ${bytes} bytes (Antigravity reads up to ${AGENTS_MD_MAX_BYTES})`,
      'Antigravity ignores the text past the limit. Ask your agent: "Move the details of AGENTS.md to files in docs/ and leave a link to each one."',
    ),
    check(
      "agents-md-size",
      lines <= AGENTS_MD_MAX_LINES,
      `AGENTS.md has ${lines} lines (limit ${AGENTS_MD_MAX_LINES})`,
      'Ask your agent: "Move the details of AGENTS.md to files in docs/ and leave a link to each one."',
    ),
  ];
}

function checkImports(root) {
  return ["CLAUDE.md", "GEMINI.md"]
    .map((file) => ({ file, content: read(root, file) }))
    .filter(({ content }) => content !== null)
    .map(({ file, content }) =>
      check(
        `import-${file.toLowerCase()}`,
        content.includes("@AGENTS.md"),
        `${file}: line that loads the rules from AGENTS.md`,
        `Add this line to ${file}: @AGENTS.md`,
      ),
    );
}

function checkGitignore(root) {
  const content = read(root, ".gitignore");
  const entries = new Set((content ?? "").split("\n").map((line) => line.trim()));
  const missing = REQUIRED_IGNORES.filter((entry) => !entries.has(entry));
  return [
    check(
      "gitignore-secrets",
      missing.length === 0,
      missing.length === 0
        ? ".gitignore keeps passwords, keys and personal settings out of Git"
        : `.gitignore lacks: ${missing.join(", ")}`,
      "Add each missing entry to .gitignore, one per line, so that passwords and keys stay out of Git.",
    ),
  ];
}

function checkPortability(root) {
  const attributes = read(root, ".gitattributes") ?? "";
  return [
    check(
      "line-endings",
      /eol=lf/.test(attributes),
      ".gitattributes: same line endings on Windows, macOS and Linux",
      "Add this line to .gitattributes: * text=auto eol=lf",
    ),
    check("editorconfig", existsSync(join(root, ".editorconfig")), ".editorconfig: text formatting for code editors", RUN_INIT),
  ];
}

function checkAgentCopies(root) {
  const problems = verifyAgentCopies(root);
  return [
    check(
      "agent-copies",
      problems.length === 0,
      problems.length === 0 ? "Instructions copied for each agent match the originals in .agents/" : `Agent copies differ: ${problems.join("; ")}`,
      "If you created or edited one of these files, copy it to the same place in .agents/ first. Then run: npx pctl-kit sync (it replaces the copies and deletes extra files)",
    ),
  ];
}

function checkMemory(root) {
  return [
    check("progress", existsSync(join(root, "PROGRESS.md")), "PROGRESS.md: what was done and what comes next", RUN_INIT),
    check("adr", existsSync(join(root, "docs", "adr")), "docs/adr: folder with the decisions made in the project", RUN_INIT),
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
      check(
        "deny-secret-reads",
        false,
        `.claude/settings.json is invalid JSON: ${error.message}`,
        'Claude Code ignores this file while it has the error. Ask your agent: "Fix the JSON syntax of .claude/settings.json without changing the rules."',
      ),
    ];
  }
  const deny = Array.isArray(settings?.permissions?.deny) ? settings.permissions.deny : [];
  const blocks = (rules) => rules.some((rule) => deny.includes(rule));
  return [
    check(
      "deny-secret-reads",
      blocks(ENV_READ_RULES) && blocks(ENV_VARIANT_READ_RULES),
      ".claude/settings.json: block on reading .env files, where passwords are kept",
      'In .claude/settings.json, add to the permissions.deny list: "Read(**/.env)", "Read(**/.env.*)"',
    ),
  ];
}

function checkConfig(root) {
  const { exists, data, error } = readProjectConfig(root);
  if (!exists) {
    return [check("pctl-config", false, "pctl.json is missing", RUN_INIT)];
  }
  if (error) {
    return [
      check(
        "pctl-config",
        false,
        `pctl.json is invalid JSON: ${error}`,
        'Ask your agent: "Fix the JSON syntax of pctl.json." Or rename the file, run npx pctl-kit init and answer the questions again.',
      ),
    ];
  }
  const validation = validateProjectConfig(data);
  if (!validation.ok) {
    return [
      check(
        "pctl-config",
        false,
        `pctl.json is invalid: ${validation.errors.join("; ")}`,
        "Edit pctl.json and correct the fields above. Or rename the file, run npx pctl-kit init and answer the questions again.",
      ),
    ];
  }
  return [check("pctl-config", true, "pctl.json is valid")];
}

/** Runs every check and returns one result per check: { id, ok, message, fix? }. */
export function runDoctor(root) {
  return [
    ...checkAgentsMd(root),
    ...checkImports(root),
    ...checkGitignore(root),
    ...checkPortability(root),
    ...checkAgentCopies(root),
    ...checkMemory(root),
    ...checkSecretReads(root),
    ...checkConfig(root),
  ];
}

function localizeCheckResult(result, locale) {
  if (locale === "en") return { message: result.message, fix: result.fix };
  switch (result.id) {
    case "agents-md":
      return {
        message: t(locale, result.ok ? "doctor.check.agents-md.ok" : "doctor.check.agents-md.fail"),
        fix: result.fix ? t(locale, "doctor.check.agents-md.fix") : undefined,
      };
    case "agents-md-size": {
      const m = result.message.match(/(\d+) lines \(limit (\d+)\)/);
      return {
        message: m
          ? t(locale, "doctor.check.agents-md-size.msg", { lines: m[1], limit: m[2] })
          : result.message,
        fix: result.fix ? t(locale, "doctor.check.agents-md-size.fix") : undefined,
      };
    }
    case "agents-md-bytes": {
      const m = result.message.match(/(\d+) bytes \(Antigravity reads up to (\d+)\)/);
      return {
        message: m
          ? t(locale, "doctor.check.agents-md-bytes.msg", { bytes: m[1], limit: m[2] })
          : result.message,
        fix: result.fix ? t(locale, "doctor.check.agents-md-bytes.fix") : undefined,
      };
    }
    case "import-claude.md":
    case "import-gemini.md": {
      const file = result.id === "import-claude.md" ? "CLAUDE.md" : "GEMINI.md";
      return {
        message: t(locale, "doctor.check.import.msg", { file }),
        fix: result.fix ? t(locale, "doctor.check.import.fix", { file }) : undefined,
      };
    }
    case "gitignore-secrets": {
      const missing = result.message.replace(/^\.gitignore lacks:\s*/, "");
      return {
        message: result.ok
          ? t(locale, "doctor.check.gitignore-secrets.ok")
          : t(locale, "doctor.check.gitignore-secrets.fail", { missing }),
        fix: result.fix ? t(locale, "doctor.check.gitignore-secrets.fix") : undefined,
      };
    }
    case "line-endings":
      return {
        message: t(locale, "doctor.check.line-endings.msg"),
        fix: result.fix ? t(locale, "doctor.check.line-endings.fix") : undefined,
      };
    case "editorconfig":
      return {
        message: t(locale, "doctor.check.editorconfig.msg"),
        fix: result.fix ? t(locale, "doctor.check.editorconfig.fix") : undefined,
      };
    case "agent-copies": {
      const problems = result.message.replace(/^Agent copies differ:\s*/, "");
      return {
        message: result.ok
          ? t(locale, "doctor.check.agent-copies.ok")
          : t(locale, "doctor.check.agent-copies.fail", { problems }),
        fix: result.fix ? t(locale, "doctor.check.agent-copies.fix") : undefined,
      };
    }
    case "progress":
      return {
        message: t(locale, "doctor.check.progress.msg"),
        fix: result.fix ? t(locale, "doctor.check.progress.fix") : undefined,
      };
    case "adr":
      return {
        message: t(locale, "doctor.check.adr.msg"),
        fix: result.fix ? t(locale, "doctor.check.adr.fix") : undefined,
      };
    case "deny-secret-reads": {
      const m = result.message.match(/is invalid JSON: (.*)$/s);
      if (m) {
        return {
          message: t(locale, "doctor.check.deny-secret-reads.invalid", { error: m[1] }),
          fix: t(locale, "doctor.check.deny-secret-reads.invalidFix"),
        };
      }
      return {
        message: t(locale, "doctor.check.deny-secret-reads.msg"),
        fix: result.fix ? t(locale, "doctor.check.deny-secret-reads.fix") : undefined,
      };
    }
    case "pctl-config": {
      if (result.ok) {
        return { message: t(locale, "doctor.check.pctl-config.ok"), fix: undefined };
      }
      if (result.message === "pctl.json is missing") {
        return {
          message: t(locale, "doctor.check.pctl-config.missing"),
          fix: t(locale, "doctor.check.pctl-config.missingFix"),
        };
      }
      if (result.message.startsWith("pctl.json is invalid JSON: ")) {
        return {
          message: t(locale, "doctor.check.pctl-config.malformed", {
            error: result.message.slice("pctl.json is invalid JSON: ".length),
          }),
          fix: t(locale, "doctor.check.pctl-config.malformedFix"),
        };
      }
      return {
        message: t(locale, "doctor.check.pctl-config.invalid", {
          errors: result.message.replace(/^pctl\.json is invalid:\s*/, ""),
        }),
        fix: t(locale, "doctor.check.pctl-config.invalidFix"),
      };
    }
    default:
      return { message: result.message, fix: result.fix };
  }
}

export function formatReport(results, locale = "en") {
  const bundled = resolveBundledLocale(locale);
  const okLabel = t(bundled, "doctor.okLabel");
  const failLabel = t(bundled, "doctor.failLabel");
  const fixPrefix = t(bundled, "doctor.fixPrefix");
  const lines = results.map((r) => {
    const localized = localizeCheckResult(r, bundled);
    return r.ok
      ? `  ${okLabel}  ${localized.message}`
      : `  ${failLabel}  ${localized.message}\n        ${fixPrefix} ${localized.fix}`;
  });
  const failed = results.filter((r) => !r.ok).length;
  const summary =
    failed === 0
      ? t(bundled, "doctor.summaryPass")
      : t(bundled, "doctor.summaryFail", { failed, total: results.length });
  return [...lines, "", summary].join("\n");
}
