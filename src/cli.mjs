import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  normalizeLanguageTag,
  readProjectConfig,
  resolveAgents,
  resolveBundledLocale,
  validateProjectConfig,
} from "./config.mjs";
import { detectEnvironment, detectProject, detectProjectLanguage } from "./detect.mjs";
import { failures, formatReport, runDoctor } from "./doctor.mjs";
import { inline, printable, resolveCliLocale, t } from "./i18n.mjs";
import { initProject } from "./init.mjs";
import { runInitWizard } from "./prompt.mjs";
import { findSyncObstacle, syncAgentCopies, verifyAgentCopies } from "./sync.mjs";

const HELP = `pctl-kit (pctl): harness engineering kit for AI coding agents

Usage:
  pctl init [dir] [options]    Set up the harness in a project (default: current directory)
    --yes, -y                  Skip interactive prompts and accept defaults/flags
    --lang <tag>               Set communication and docs language (e.g. en, pt-BR, es-MX)
    --comm-lang <tag>          Set agent communication language
    --docs-lang <tag>          Set project documentation language
    --code-lang <tag>          Set code and commit language (default: en)
    --agents <csv>             Comma-separated coding agents (e.g. claude-code,antigravity)
    --force                    Overwrite existing files
  pctl doctor [dir] [--json]   Audit a project against the harness practices
  pctl sync [dir] [--verify]   Copy .agents/ skills to each agent folder, or check the copies
  pctl detect [dir]            Show stacks, agents, language and local environment
  pctl help | --version

Also runnable without installing via: npx pctl-kit <command>
Persona, Context, Task, Limits: https://github.com/pctl-dev/pctl-kit`;

const GUIDE_URLS = {
  en: "https://github.com/pctl-dev/pctl-kit/blob/main/docs/getting-started.md",
  "pt-BR": "https://github.com/pctl-dev/pctl-kit/blob/main/docs/getting-started.pt-BR.md",
};

function readVersion() {
  const manifest = new URL("../package.json", import.meta.url);
  return JSON.parse(readFileSync(manifest, "utf8")).version;
}

function parseCommand(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      force: { type: "boolean", default: false },
      yes: { type: "boolean", short: "y", default: false },
      lang: { type: "string" },
      "comm-lang": { type: "string" },
      "docs-lang": { type: "string" },
      "code-lang": { type: "string" },
      agents: { type: "string" },
      json: { type: "boolean", default: false },
      verify: { type: "boolean", default: false },
      version: { type: "boolean", short: "v", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  const [command = "help", target = "."] = positionals;
  return { command, root: resolve(target), options: values };
}

function parseAgentsFlag(raw) {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

async function runInit(root, options, io) {
  const log = io.log ?? console.log;
  const error = io.error ?? console.error;
  const detected = detectProject(root);
  const detectedLanguage = detectProjectLanguage(root);
  const environment = detectEnvironment({
    platform: io.platform,
    env: io.env,
    intlLocale: io.intlLocale,
  });
  const existing = !options.force ? readProjectConfig(root) : { exists: false, data: null, error: null };
  const existingValidation = existing.exists && !existing.error ? validateProjectConfig(existing.data) : null;
  const existingData = existingValidation?.ok ? existing.data : null;

  if (existing.exists && !existingData) {
    const warnLocale = resolveCliLocale({
      explicitLang: options["comm-lang"] ?? options.lang,
      envLocale: environment.locale,
    });
    const reason = existing.error ?? existingValidation.errors.join("; ");
    error(t(warnLocale, "init.invalidExistingConfig", { reason }));
  }

  const explicitAgents = parseAgentsFlag(options.agents);
  const resolvedAgents = resolveAgents({
    existingAgents: existingData?.agents,
    explicitAgents,
    detectedAgents: detected.agents,
  });

  const fallbackProjectLang = detectedLanguage ?? environment.locale ?? "en";
  const defaultDocs = normalizeLanguageTag(
    existingData?.language?.docs ?? options["docs-lang"] ?? options.lang ?? fallbackProjectLang,
  );
  const defaultComm = normalizeLanguageTag(
    existingData?.language?.communication ?? options["comm-lang"] ?? options.lang ?? defaultDocs,
  );
  const defaultCode = normalizeLanguageTag(
    existingData?.language?.code ?? options["code-lang"] ?? "en",
  );

  const wizardLocale = resolveCliLocale({
    root,
    explicitLang: options["comm-lang"] ?? options.lang,
    envLocale: environment.locale,
  });

  const isInteractive =
    (io.isTTY ?? Boolean(process.stdin.isTTY && process.stdout.isTTY)) && !options.yes;

  let language = { communication: defaultComm, docs: defaultDocs, code: defaultCode };
  let agents = resolvedAgents;
  let preferences = existingData?.preferences ?? { tone: "direct", noEmojis: false, notes: [] };
  let personalCommunicationLanguage;

  if (isInteractive) {
    const answers = await runInitWizard({
      locale: wizardLocale,
      defaults: {
        communication: defaultComm,
        docs: defaultDocs,
        code: defaultCode,
        agents: resolvedAgents,
        noEmojis: Boolean(preferences.noEmojis),
        notes: preferences.notes ?? [],
        environment,
      },
      existingProjectConfig: existingData,
      input: io.input ?? process.stdin,
      output: io.output ?? process.stdout,
    });
    language = answers.language;
    agents = answers.agents;
    preferences = answers.preferences;
    personalCommunicationLanguage = answers.personalCommunicationLanguage;
  }

  const result = initProject(root, {
    force: options.force,
    language,
    agents,
    preferences,
    environment: { os: environment.os, shell: environment.shell },
    personalCommunicationLanguage,
  });

  const outputLocale = resolveCliLocale({
    root,
    explicitLang: personalCommunicationLanguage ?? options["comm-lang"] ?? options.lang ?? result.config.language.communication,
    envLocale: environment.locale,
  });

  for (const file of result.created) log(t(outputLocale, "init.created", { file }));
  for (const file of result.skipped) log(t(outputLocale, "init.kept", { file }));
  const stacksText = result.detected.stacks.join(", ") || t(outputLocale, "init.noneDetected");
  log(`\n${t(outputLocale, "init.stacks", { stacks: stacksText })}`);
  if (result.needsAgentLocalization) {
    log(t(outputLocale, "init.localizeFallbackNote", { lang: result.config.language.docs, used: result.bundledLocale }));
  }
  const failed = failures((io.runDoctor ?? runDoctor)(root));
  if (failed.length > 0) {
    const secrets = failed.some(
      (check) => check.id === "gitignore-secrets" && /\s(\.env|\*\.pem|\*\.key)/.test(check.message),
    );
    log(`\n${t(outputLocale, secrets ? "init.attentionSecrets" : "init.attention")}`);
  }
  log(`\n${t(outputLocale, "init.next")}`);
  log(`\n${t(outputLocale, "init.sentence")}\n`);
  log(t(outputLocale, "init.lost"));
  log(t(outputLocale, "init.guide", { url: GUIDE_URLS[resolveBundledLocale(outputLocale)] }));
  return 0;
}

function runSync(root, options, io) {
  const log = io.log ?? console.log;
  const error = io.error ?? console.error;
  if (!options.verify) {
    const obstacle = findSyncObstacle(root);
    if (obstacle) {
      error(`Nothing was changed: ${inline(obstacle.path)} ${obstacle.reason}.`);
      error(`Put the real file or folder there and run: npx pctl-kit sync`);
      return 1;
    }
    for (const line of syncAgentCopies(root)) log(line);
    return 0;
  }
  const problems = verifyAgentCopies(root);
  if (problems.length === 0) {
    log("ok: agent copies match .agents/");
    return 0;
  }
  error("Agent copies differ from .agents/. Edit only .agents/ and run: npx pctl-kit sync");
  for (const problem of problems) error(`  ${inline(problem)}`);
  return 1;
}

function runDoctorCommand(root, options, io) {
  const log = io.log ?? console.log;
  const audit = io.runDoctor ?? runDoctor;
  let results;
  if (options.json) {
    results = audit(root);
    log(JSON.stringify(results, null, 2));
  } else {
    const environment = detectEnvironment({
      platform: io.platform,
      env: io.env,
      intlLocale: io.intlLocale,
    });
    const locale = resolveCliLocale({ root, envLocale: environment.locale });
    results = audit(root, locale);
    log(formatReport(results, locale));
  }
  return failures(results).length === 0 ? 0 : 1;
}

function runDetect(root, _options, io) {
  const log = io.log ?? console.log;
  const payload = {
    ...detectProject(root),
    language: detectProjectLanguage(root),
    environment: detectEnvironment({
      platform: io.platform,
      env: io.env,
      intlLocale: io.intlLocale,
    }),
  };
  log(JSON.stringify(payload, null, 2));
  return 0;
}

const COMMANDS = {
  init: runInit,
  sync: runSync,
  doctor: runDoctorCommand,
  detect: runDetect,
};

export async function run(argv, hostIo = {}) {
  const log = (line) => (hostIo.log ?? console.log)(printable(line));
  const error = (line) => (hostIo.error ?? console.error)(printable(line));
  const io = { ...hostIo, log, error };
  try {
    return await dispatch(argv, io);
  } catch (failure) {
    // The message may carry names from the project, so it is printed on one line; see inline().
    const message = inline(failure?.message ?? failure);
    if (String(failure?.code).startsWith("ERR_PARSE_ARGS")) {
      error(`${message}\nRun: npx pctl-kit help`);
    } else {
      const calls = String(failure?.stack).split("\n").filter((line) => /^\s+at /.test(line));
      error([`pctl stopped: ${message}`, ...calls].join("\n"));
    }
    return 1;
  }
}

async function dispatch(argv, io) {
  const { log } = io;
  const { command, root, options } = parseCommand(argv);
  if (options.version) {
    log(readVersion());
    return 0;
  }
  const handler = COMMANDS[command];
  if (options.help || !handler) {
    log(HELP);
    return handler || command === "help" ? 0 : 1;
  }
  return handler(root, options, io);
}
