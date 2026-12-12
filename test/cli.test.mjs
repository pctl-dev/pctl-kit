import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { afterEach, beforeEach, describe, it } from "node:test";
import { run } from "../src/cli.mjs";
import { detectProject } from "../src/detect.mjs";
import { formatReport, runDoctor } from "../src/doctor.mjs";
import { initProject } from "../src/init.mjs";
import { syncAgentCopies, verifyAgentCopies } from "../src/sync.mjs";

let root;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "pctto-test-"));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("detect", () => {
  it("finds stacks from root manifests and agents from their folders", () => {
    writeFileSync(join(root, "package.json"), "{}");
    writeFileSync(join(root, "App.csproj"), "<Project />");
    writeFileSync(join(root, "CLAUDE.md"), "");
    assert.deepEqual(detectProject(root), { stacks: ["node", "dotnet"], agents: ["claude-code"] });
  });

  it("returns empty lists for an empty folder", () => {
    assert.deepEqual(detectProject(root), { stacks: [], agents: [] });
  });
});

describe("init", () => {
  it("creates the harness and a project that passes doctor", () => {
    const result = initProject(root);
    assert.ok(result.created.includes("AGENTS.md"));
    assert.ok(result.created.includes(".gitignore"), "gitignore template is renamed");
    assert.ok(result.created.includes("pctto.json"), "pctto.json is created");
    assert.ok(result.created.includes("pctto.local.json"), "pctto.local.json is created");
    assert.ok(existsSync(join(root, ".claude", "skills", "adapt-harness", "SKILL.md")), "skills are synced");
    assert.ok(existsSync(join(root, ".claude", "skills", "help", "SKILL.md")), "help skill is installed");
    assert.ok(existsSync(join(root, "docs", "guides", "security.md")), "security guide is installed");
    assert.ok(existsSync(join(root, "docs", "guides", "accessibility.md")), "accessibility guide is installed");
    const agentsText = readFileSync(join(root, "AGENTS.md"), "utf8");
    assert.match(agentsText, /communication=en, docs=en, code=en/);
    assert.equal(agentsText.includes("{{"), false, "no unresolved placeholders in AGENTS.md");
    const failed = runDoctor(root).filter((r) => !r.ok);
    assert.deepEqual(failed, []);
  });

  it("auto-detects pt-BR from a Portuguese README and scaffolds pt-BR docs", () => {
    writeFileSync(
      join(root, "README.md"),
      "# Meu Projeto\n\nDocumentação sobre como instalar e configurar esta ferramenta para sua equipe.\n",
    );
    const result = initProject(root);
    assert.equal(result.bundledLocale, "pt-BR");
    assert.equal(result.needsAgentLocalization, false);
    assert.deepEqual(result.config.language, { communication: "pt-BR", docs: "pt-BR", code: "en" });
    assert.match(readFileSync(join(root, "AGENTS.md"), "utf8"), /## Contexto/);
    assert.match(readFileSync(join(root, "PROGRESS.md"), "utf8"), /# Progresso/);
    assert.match(readFileSync(join(root, "docs", "guides", "security.md"), "utf8"), /# Guia de segurança/);
    assert.deepEqual(runDoctor(root).filter((r) => !r.ok), []);
  });

  it("supports non-bundled languages via en fallback and flags needsAgentLocalization", () => {
    const result = initProject(root, {
      language: { communication: "es-MX", docs: "es-MX", code: "en" },
    });
    assert.equal(result.bundledLocale, "en");
    assert.equal(result.needsAgentLocalization, true);
    const saved = JSON.parse(readFileSync(join(root, "pctto.json"), "utf8"));
    assert.deepEqual(saved.language, { communication: "es-MX", docs: "es-MX", code: "en" });
    assert.match(readFileSync(join(root, "AGENTS.md"), "utf8"), /communication=es-MX, docs=es-MX, code=en/);
    assert.deepEqual(runDoctor(root).filter((r) => !r.ok), []);
  });

  it("reuses existing pctto.json on team onboarding without overwriting customized AGENTS.md", () => {
    writeFileSync(
      join(root, "pctto.json"),
      JSON.stringify({
        schemaVersion: 1,
        language: { communication: "pt-BR", docs: "pt-BR", code: "en" },
        agents: ["antigravity"],
        preferences: { tone: "direct", noEmojis: true, notes: [] },
      }),
    );
    writeFileSync(join(root, "AGENTS.md"), "# Custom team rules\n");
    const result = initProject(root, {
      environment: { os: "windows", shell: "powershell" },
      personalCommunicationLanguage: "pt-BR",
    });
    assert.ok(result.skipped.includes("pctto.json"));
    assert.ok(result.skipped.includes("AGENTS.md"));
    assert.equal(readFileSync(join(root, "AGENTS.md"), "utf8"), "# Custom team rules\n");
    assert.ok(result.created.includes("pctto.local.json"));
    assert.match(readFileSync(join(root, "PROGRESS.md"), "utf8"), /# Progresso/);
    assert.equal(existsSync(join(root, "GEMINI.md")), true);
    assert.equal(existsSync(join(root, "CLAUDE.md")), false);
  });

  it("does not crash or overwrite malformed pctto.json unless forced", () => {
    writeFileSync(join(root, "pctto.json"), "{ malformed");
    const result = initProject(root);
    assert.ok(result.skipped.includes("pctto.json"));
    assert.equal(readFileSync(join(root, "pctto.json"), "utf8"), "{ malformed");
  });

  it("filters agent files by resolved agents and ignores local-only .claude when claude-code is excluded", () => {
    mkdirSync(join(root, ".claude"), { recursive: true });
    writeFileSync(join(root, ".claude", "settings.local.json"), "{}");
    initProject(root, { agents: ["antigravity"] });
    assert.equal(existsSync(join(root, "GEMINI.md")), true);
    assert.equal(existsSync(join(root, "CLAUDE.md")), false);
    assert.equal(existsSync(join(root, ".claude", "settings.json")), false);
    assert.equal(existsSync(join(root, ".claude", "skills")), false);
    assert.deepEqual(syncAgentCopies(root), []);
    assert.deepEqual(verifyAgentCopies(root), []);
  });

  it("keeps existing files unless forced", () => {
    writeFileSync(join(root, "AGENTS.md"), "mine");
    const result = initProject(root);
    assert.ok(result.skipped.includes("AGENTS.md"));
    assert.equal(readFileSync(join(root, "AGENTS.md"), "utf8"), "mine");
    initProject(root, { force: true });
    assert.notEqual(readFileSync(join(root, "AGENTS.md"), "utf8"), "mine");
  });
});

describe("sync", () => {
  it("detects an edited copy", () => {
    initProject(root);
    assert.deepEqual(verifyAgentCopies(root), []);
    writeFileSync(join(root, ".claude", "skills", "resume", "SKILL.md"), "edited by hand");
    assert.deepEqual(verifyAgentCopies(root), [".claude/skills: differs: resume/SKILL.md"]);
  });

  it("ignores line-ending differences", () => {
    initProject(root);
    const copy = join(root, ".claude", "skills", "resume", "SKILL.md");
    writeFileSync(copy, readFileSync(copy, "utf8").replace(/\n/g, "\r\n"));
    assert.deepEqual(verifyAgentCopies(root), []);
  });
});

describe("doctor", () => {
  it("reports a missing AGENTS.md with a fix", () => {
    const result = runDoctor(root).find((r) => r.id === "agents-md");
    assert.equal(result.ok, false);
    assert.match(result.fix, /pctto init/);
  });

  it("flags an AGENTS.md that grew into a manual", () => {
    initProject(root);
    writeFileSync(join(root, "AGENTS.md"), "line\n".repeat(200));
    assert.equal(runDoctor(root).find((r) => r.id === "agents-md-size").ok, false);
  });

  it("flags a CLAUDE.md that does not import AGENTS.md", () => {
    initProject(root);
    writeFileSync(join(root, "CLAUDE.md"), "my own rules");
    assert.equal(runDoctor(root).find((r) => r.id === "import-claude.md").ok, false);
  });

  it("flags missing pctto.local.json or CLAUDE.local.md in .gitignore", () => {
    initProject(root);
    writeFileSync(join(root, ".gitignore"), ".env\n.env.*\n!.env.example\n*.pem\n*.key\n.mcp.json\n.claude/settings.local.json\n.gemini/settings.local.json\n");
    const check = runDoctor(root).find((r) => r.id === "gitignore-secrets");
    assert.equal(check.ok, false);
    assert.match(check.message, /pctto\.local\.json/);
    assert.match(check.message, /CLAUDE\.local\.md/);
  });

  it("validates pctto.json presence, JSON syntax, and schema", () => {
    initProject(root);
    assert.equal(runDoctor(root).find((r) => r.id === "pctto-config").ok, true);

    rmSync(join(root, "pctto.json"));
    const missing = runDoctor(root).find((r) => r.id === "pctto-config");
    assert.equal(missing.ok, false);
    assert.match(missing.fix, /pctto init/);

    writeFileSync(join(root, "pctto.json"), "{ invalid");
    const malformed = runDoctor(root).find((r) => r.id === "pctto-config");
    assert.equal(malformed.ok, false);
    assert.match(malformed.message, /invalid JSON/i);

    writeFileSync(join(root, "pctto.json"), JSON.stringify({ language: { docs: "" } }));
    const invalid = runDoctor(root).find((r) => r.id === "pctto-config");
    assert.equal(invalid.ok, false);
    assert.match(invalid.message, /language\.docs/);
  });

  it("passes agent-copies when pctto.json excludes claude-code despite a local .claude/settings.local.json", () => {
    mkdirSync(join(root, ".claude"), { recursive: true });
    writeFileSync(join(root, ".claude", "settings.local.json"), "{}");
    initProject(root, { agents: ["antigravity"] });
    const check = runDoctor(root).find((r) => r.id === "agent-copies");
    assert.equal(check.ok, true);
  });

  it("renders localized pt-BR report via formatReport while keeping runDoctor results in English", () => {
    initProject(root);
    rmSync(join(root, "pctto.json"));
    const results = runDoctor(root);
    assert.equal(results.find((r) => r.id === "pctto-config").message, "pctto.json is missing");
    const ptReport = formatReport(results, "pt-BR");
    assert.match(ptReport, /FALHA/);
    assert.match(ptReport, /pctto\.json esta ausente/);
    assert.match(ptReport, /correcao:/);
    assert.match(ptReport, /verificacoes falharam/);
  });
});

describe("cli integration", () => {
  async function captureRun(argv, io = {}) {
    const out = [];
    const err = [];
    const output = new PassThrough();
    output.on("data", (chunk) => out.push(chunk.toString("utf8")));
    const code = await run(argv, {
      isTTY: false,
      log: (line) => out.push(`${line}\n`),
      error: (line) => err.push(`${line}\n`),
      output,
      ...io,
    });
    return { code, stdout: out.join(""), stderr: err.join("") };
  }

  it("falls back to OS locale in an empty folder on pctto init --yes", async () => {
    const res = await captureRun(["init", root, "--yes"], {
      env: { LANG: "pt_BR.UTF-8", PSModulePath: "C:\\Modules" },
      platform: "win32",
    });
    assert.equal(res.code, 0);
    const config = JSON.parse(readFileSync(join(root, "pctto.json"), "utf8"));
    assert.deepEqual(config.language, { communication: "pt-BR", docs: "pt-BR", code: "en" });
    assert.match(readFileSync(join(root, "AGENTS.md"), "utf8"), /## Contexto/);
    assert.match(res.stdout, /Proximo passo/);
  });

  it("prefers detected project language (en) over pt-BR OS locale on pctto init --yes", async () => {
    writeFileSync(
      join(root, "README.md"),
      "# Library\n\nThis project helps developers test and ship packages for every repository.\n",
    );
    const res = await captureRun(["init", root, "--yes"], {
      env: { LANG: "pt_BR.UTF-8" },
    });
    assert.equal(res.code, 0);
    const config = JSON.parse(readFileSync(join(root, "pctto.json"), "utf8"));
    assert.deepEqual(config.language, { communication: "en", docs: "en", code: "en" });
    assert.match(readFileSync(join(root, "AGENTS.md"), "utf8"), /## Context/);
  });

  it("supports --lang es-MX and --agents claude-code with localization fallback note", async () => {
    const res = await captureRun(["init", root, "--yes", "--lang", "es-MX", "--agents", "claude-code"], {
      env: { LANG: "en_US.UTF-8" },
    });
    assert.equal(res.code, 0);
    const config = JSON.parse(readFileSync(join(root, "pctto.json"), "utf8"));
    assert.deepEqual(config.language, { communication: "es-MX", docs: "es-MX", code: "en" });
    assert.deepEqual(config.agents, ["claude-code"]);
    assert.equal(existsSync(join(root, "GEMINI.md")), false);
    assert.match(res.stdout, /es-MX/);
    assert.match(res.stdout, /adapt-harness/);
  });

  it("outputs stacks, agents, language, and environment from pctto detect", async () => {
    writeFileSync(join(root, "package.json"), JSON.stringify({ description: "Ferramenta para configuração de projetos" }));
    const res = await captureRun(["detect", root], {
      env: { SHELL: "/bin/zsh", LANG: "pt_BR.UTF-8" },
      platform: "darwin",
    });
    assert.equal(res.code, 0);
    const parsed = JSON.parse(res.stdout);
    assert.deepEqual(parsed.stacks, ["node"]);
    assert.equal(parsed.language, "pt-BR");
    assert.deepEqual(parsed.environment, { os: "macos", shell: "zsh", locale: "pt-BR" });
  });

  it("keeps doctor --json in English while localizing doctor text output to pt-BR", async () => {
    initProject(root, { language: { communication: "pt-BR", docs: "pt-BR", code: "en" } });
    const jsonRes = await captureRun(["doctor", root, "--json"], { env: { LANG: "pt_BR.UTF-8" } });
    assert.equal(jsonRes.code, 0);
    const parsed = JSON.parse(jsonRes.stdout);
    assert.equal(parsed.find((r) => r.id === "pctto-config").message, "pctto.json is valid");

    const textRes = await captureRun(["doctor", root], { env: { LANG: "en_US.UTF-8" } });
    assert.equal(textRes.code, 0);
    assert.match(textRes.stdout, /Todas as verificacoes passaram\./);
  });

  it("warns on stderr and avoids silently entering team-onboarding when pctto.json is malformed or invalid", async () => {
    writeFileSync(join(root, "pctto.json"), "{ broken json");
    const malformed = await captureRun(["init", root, "--yes"], { env: { LANG: "en_US.UTF-8" } });
    assert.equal(malformed.code, 0);
    assert.match(malformed.stderr, /pctto\.json/);
    assert.equal(readFileSync(join(root, "pctto.json"), "utf8"), "{ broken json");

    writeFileSync(join(root, "pctto.json"), JSON.stringify({ language: { docs: "" }, preferences: { notes: 123 } }));
    const invalid = await captureRun(["init", root, "--yes"], { env: { LANG: "en_US.UTF-8" } });
    assert.equal(invalid.code, 0);
    assert.match(invalid.stderr, /pctto\.json/);
  });
});
