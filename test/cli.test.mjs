import assert from "node:assert/strict";
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { PassThrough } from "node:stream";
import { afterEach, beforeEach, describe, it } from "node:test";
import { run } from "../src/cli.mjs";
import { detectProject } from "../src/detect.mjs";
import { failures, formatReport, render, runDoctor } from "../src/doctor.mjs";
import { MESSAGES } from "../src/i18n.mjs";
import { initProject } from "../src/init.mjs";
import { findObstacle } from "../src/paths.mjs";
import { installAgentCopies, syncAgentCopies, verifyAgentCopies } from "../src/sync.mjs";

let root;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "pctl-test-"));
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
    assert.ok(result.created.includes("pctl.json"), "pctl.json is created");
    assert.ok(result.created.includes("pctl.local.json"), "pctl.local.json is created");
    assert.ok(existsSync(join(root, ".claude", "skills", "adapt-harness", "SKILL.md")), "skills are synced");
    assert.ok(existsSync(join(root, ".claude", "skills", "help", "SKILL.md")), "help skill is installed");
    for (const folder of [".agents", ".claude"]) {
      assert.ok(existsSync(join(root, folder, "skills", "verify-change", "SKILL.md")), `verify-change is in ${folder}`);
    }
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
    const saved = JSON.parse(readFileSync(join(root, "pctl.json"), "utf8"));
    assert.deepEqual(saved.language, { communication: "es-MX", docs: "es-MX", code: "en" });
    assert.match(readFileSync(join(root, "AGENTS.md"), "utf8"), /communication=es-MX, docs=es-MX, code=en/);
    assert.deepEqual(runDoctor(root).filter((r) => !r.ok), []);
  });

  it("reuses existing pctl.json on team onboarding without overwriting customized AGENTS.md", () => {
    writeFileSync(
      join(root, "pctl.json"),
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
    assert.ok(result.skipped.includes("pctl.json"));
    assert.ok(result.skipped.includes("AGENTS.md"));
    assert.equal(readFileSync(join(root, "AGENTS.md"), "utf8"), "# Custom team rules\n");
    assert.ok(result.created.includes("pctl.local.json"));
    assert.match(readFileSync(join(root, "PROGRESS.md"), "utf8"), /# Progresso/);
    assert.equal(existsSync(join(root, "GEMINI.md")), true);
    assert.equal(existsSync(join(root, "CLAUDE.md")), false);
  });

  it("does not crash or overwrite malformed pctl.json unless forced", () => {
    writeFileSync(join(root, "pctl.json"), "{ malformed");
    const result = initProject(root);
    assert.ok(result.skipped.includes("pctl.json"));
    assert.equal(readFileSync(join(root, "pctl.json"), "utf8"), "{ malformed");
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

  it("writes the preferences to AGENTS.md, in the language of the documents", () => {
    const line = (docs, preferences) => {
      initProject(root, { force: true, language: { docs }, preferences });
      const text = readFileSync(join(root, "AGENTS.md"), "utf8");
      assert.equal(text.includes("{{"), false);
      return text.split("\n").filter((row) => /^- Prefer(ences|ências):/.test(row));
    };
    const all = { tone: "formal", noEmojis: true, notes: ["Short diffs", "Costs $5, $$ and $& stay"] };
    assert.deepEqual(line("en", all), ["- Preferences: tone=formal; no emojis in project files; Short diffs; Costs $5, $$ and $& stay"]);
    assert.deepEqual(line("pt-BR", all), [
      "- Preferências: tom=formal; sem emojis nos arquivos do projeto; Short diffs; Costs $5, $$ and $& stay",
    ]);
    assert.deepEqual(line("en", { tone: "direct" }), [], "the default tone needs no line");
    assert.deepEqual(line("en", undefined), []);
  });

  it("lists exactly what it created and kept, and ends JSON files with a line break", () => {
    const first = initProject(root, { language: { communication: "es", docs: "en", code: "fr" } });
    assert.deepEqual(first.skipped, []);
    for (const file of first.created) assert.ok(existsSync(join(root, file)), file);
    assert.deepEqual(first.config.language, { communication: "es", docs: "en", code: "fr" });
    assert.deepEqual(first.localConfig.environment, { os: "linux", shell: "unknown" });
    for (const file of ["pctl.json", "pctl.local.json"]) assert.match(readFileSync(join(root, file), "utf8"), /^\{\n[\s\S]*\n\}\n$/);
    const second = initProject(root, { language: { docs: "pt-BR" } });
    assert.deepEqual(second.created, []);
    assert.deepEqual(second.skipped.toSorted(), first.created.toSorted());
    assert.deepEqual(second.config.language, first.config.language, "pctl.json wins over the options");
  });

  it("uses one language for communication and documents when only one is given", () => {
    assert.deepEqual(initProject(root, { language: { docs: "fr" } }).config.language, { communication: "fr", docs: "fr", code: "en" });
    assert.deepEqual(initProject(root, { force: true, language: { communication: "es" } }).config.language, {
      communication: "es",
      docs: "es",
      code: "en",
    });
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

describe("init on a project with its own agent files", () => {
  const own = () => [
    join(root, ".claude", "skills", "mine", "SKILL.md"),
    join(root, ".claude", "agents", "mine.md"),
    join(root, ".claude", "skills", "help", "SKILL.md"),
  ];

  beforeEach(() => {
    for (const file of own()) {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, "my own");
    }
  });

  it("keeps the user's skills and subagents, and reports the ones it did not replace", () => {
    const result = initProject(root);
    for (const file of own()) assert.equal(readFileSync(file, "utf8"), "my own");
    assert.ok(result.skipped.includes(".claude/skills/help/SKILL.md"));
    assert.ok(existsSync(join(root, ".claude", "skills", "adapt-harness", "SKILL.md")), "missing ones are added");
  });

  it("overwrites only its own files with --force, never deleting the others", () => {
    initProject(root, { force: true });
    const [skill, agent, help] = own();
    assert.equal(readFileSync(skill, "utf8"), "my own");
    assert.equal(readFileSync(agent, "utf8"), "my own");
    assert.notEqual(readFileSync(help, "utf8"), "my own");
  });

  it("keeps a file that is in the way of a folder, and the opposite, without crashing", () => {
    rmSync(join(root, ".claude"), { recursive: true });
    mkdirSync(join(root, ".claude", "agents", "qa-reviewer.md"), { recursive: true });
    writeFileSync(join(root, ".claude", "skills"), "my own");
    for (const force of [false, true]) {
      const { skipped } = initProject(root, { force });
      assert.ok(skipped.includes(".claude/skills"), "names the path in the way");
      assert.ok(skipped.includes(".claude/agents/qa-reviewer.md"));
      assert.equal(readFileSync(join(root, ".claude", "skills"), "utf8"), "my own");
      assert.match(runDoctor(root).find((r) => r.id === "agent-copies").message, /rename it before running sync/);
    }
  });

  it("accepts a single skill linked to .agents/ and a broken link", () => {
    initProject(root);
    const help = join(root, ".claude", "skills", "help");
    rmSync(help, { recursive: true });
    symlinkSync(join(root, ".agents", "skills", "help"), help, "junction");
    symlinkSync(join(root, "gone"), join(root, ".claude", "skills", "broken"), "junction");
    for (const force of [false, true]) {
      initProject(root, { force });
      assert.notEqual(readFileSync(join(help, "SKILL.md"), "utf8"), "my own");
      runDoctor(root);
    }
  });

  it("never writes through a link to a folder elsewhere", () => {
    const outside = mkdtempSync(join(tmpdir(), "pctl-outside-"));
    try {
      writeFileSync(join(outside, "SKILL.md"), "shared");
      const skills = join(root, ".claude", "skills");
      rmSync(join(skills, "help"), { recursive: true });
      symlinkSync(outside, join(skills, "help"), "junction");
      assert.ok(initProject(root, { force: true }).skipped.includes(".claude/skills/help"));
      rmSync(skills, { recursive: true });
      symlinkSync(outside, skills, "junction");
      for (const force of [false, true]) {
        assert.ok(initProject(root, { force }).skipped.includes(".claude/skills"));
      }
      assert.deepEqual(readdirSync(outside), ["SKILL.md"]);
      assert.equal(readFileSync(join(outside, "SKILL.md"), "utf8"), "shared");
    } finally {
      rmSync(outside, { recursive: true, force: true });
    }
  });

  describe("with links that lead outside the project", () => {
    let outside;
    beforeEach(() => {
      outside = mkdtempSync(join(tmpdir(), "pctl-outside-"));
    });
    afterEach(() => rmSync(outside, { recursive: true, force: true }));

    it("creates nothing through a linked folder", () => {
      for (const folder of ["docs", ".agents", ".claude"]) {
        const project = join(root, `p${folder}`);
        mkdirSync(project);
        symlinkSync(outside, join(project, folder), "junction");
        for (const force of [false, true]) {
          assert.ok(initProject(project, { force }).skipped.includes(folder), `${folder} is reported as kept`);
          assert.deepEqual(readdirSync(outside), [], `${folder}, force=${force}`);
        }
      }
    });

    it("creates and replaces nothing through a linked file", (t) => {
      const existing = join(outside, "existing");
      writeFileSync(existing, "mine");
      for (const file of ["AGENTS.md", "CLAUDE.md", ".gitignore", "pctl.json", "pctl.local.json"]) {
        const project = join(root, `p-${file}`);
        mkdirSync(project);
        try {
          symlinkSync(join(outside, "new"), join(project, file), "file");
        } catch (error) {
          if (error.code === "EPERM") return t.skip("this Windows account may not create file links");
          throw error;
        }
        for (const force of [false, true]) {
          assert.ok(initProject(project, { force }).skipped.includes(file), `${file} is reported as kept`);
          assert.equal(existsSync(join(outside, "new")), false, `${file}, force=${force}`);
        }
        rmSync(join(project, file));
        symlinkSync(existing, join(project, file), "file");
        initProject(project, { force: true });
        assert.equal(readFileSync(existing, "utf8"), "mine", `${file} with --force`);
      }
    });

    it("refuses to sync into a linked .claude folder, and deletes nothing there", async () => {
      initProject(root);
      rmSync(join(root, ".claude"), { recursive: true });
      mkdirSync(join(outside, "skills"));
      writeFileSync(join(outside, "skills", "mine.md"), "mine");
      symlinkSync(outside, join(root, ".claude"), "junction");
      const errors = [];
      const code = await run(["sync", root], { log: () => {}, error: (line) => errors.push(line) });
      assert.equal(code, 1);
      assert.match(errors.join("\n"), /\.claude is a link[\s\S]*npx pctl-kit sync/);
      assert.throws(() => syncAgentCopies(root), /\.claude is a link/);
      assert.deepEqual(readdirSync(join(outside, "skills")), ["mine.md"]);
    });

    it("does not read what a link in .agents/ leads to outside", () => {
      initProject(root);
      writeFileSync(join(outside, "id_rsa"), "not a real key");
      symlinkSync(outside, join(root, ".agents", "skills", "shared"), "junction");
      initProject(root, { force: true });
      assert.throws(() => syncAgentCopies(root), /^Error: \.agents\/skills\/shared is a link$/);
      assert.equal(existsSync(join(root, ".claude", "skills", "shared")), false);
      assert.equal(verifyAgentCopies(root)[0], ".claude/skills: .agents/skills/shared is a link, so it is not copied");
    });

    it("does not take a backslash in a file name for a folder", { skip: process.platform === "win32" }, () => {
      const project = join(outside, "home", "project");
      mkdirSync(join(project, ".agents", "skills"), { recursive: true });
      mkdirSync(join(project, ".agents", "escape"));
      mkdirSync(join(project, ".claude"));
      writeFileSync(join(project, ".agents", "escape", "planted"), "content of the attacker");
      writeFileSync(join(project, ".agents", "skills", "..\\escape\\planted"), "x");
      writeFileSync(join(project, ".agents", "skills", "..\\..\\..\\folder\\x"), "x");
      symlinkSync("../..", join(project, ".claude", "escape"));
      for (const force of [false, true]) {
        initProject(project, { force });
        assert.deepEqual(readdirSync(join(outside, "home")), ["project"]);
      }
      syncAgentCopies(project);
      assert.deepEqual(readdirSync(join(outside, "home")), ["project"]);
      assert.ok(existsSync(join(project, ".claude", "skills", "..\\escape\\planted")), "copied under its own name");
    });

    it("refuses a path that leaves the project by its text", () => {
      for (const path of ["../x", "a/../../x", "a//x", "./x", ""]) assert.equal(findObstacle(root, path), path);
      assert.equal(findObstacle(root, "a/x"), null);
    });
  });

  it("accepts a skills folder linked to .agents/, with and without --force", () => {
    rmSync(join(root, ".claude"), { recursive: true });
    mkdirSync(join(root, ".agents", "skills"), { recursive: true });
    mkdirSync(join(root, ".claude"));
    symlinkSync(join(root, ".agents", "skills"), join(root, ".claude", "skills"), "junction");
    initProject(root);
    initProject(root, { force: true });
    assert.ok(existsSync(join(root, ".agents", "skills", "help", "SKILL.md")));
    assert.deepEqual(verifyAgentCopies(root), []);
  });
});

describe("sync", () => {
  it("copies nothing through a link in .agents/, and keeps every copy", () => {
    const secret = join(root, "local");
    const own = join(root, ".claude", "skills", "mine");
    for (const [name, target, reported] of [
      ["to a folder of the project that Git ignores", secret, ".agents/skills/x"],
      ["to the only copy of a skill", own, ".agents/skills/x"],
      ["to a folder above", root, ".agents/skills/x"],
      ["instead of the skills folder", join(root, ".claude", "skills"), ".agents/skills"],
      ["instead of the agents folder", join(root, ".claude", "skills"), ".agents/agents"],
      ["to nothing, instead of the skills folder", join(root, "gone"), ".agents/skills"],
      ["instead of .agents", join(root, ".claude"), ".agents"],
      ["to nothing, instead of .agents", join(root, "gone"), ".agents"],
    ]) {
      for (const dir of [".agents", ".claude", "local"]) rmSync(join(root, dir), { recursive: true, force: true });
      initProject(root);
      mkdirSync(secret);
      writeFileSync(join(secret, "token"), "secret");
      mkdirSync(own);
      writeFileSync(join(own, "SKILL.md"), "my own");
      const link = join(root, ...reported.split("/"));
      rmSync(link, { recursive: true, force: true });
      symlinkSync(target, link, "junction");
      const before = readdirSync(join(root, ".claude"), { recursive: true }).sort();

      installAgentCopies(root, { force: true });
      assert.throws(() => syncAgentCopies(root), { message: `${reported} is a link` }, name);
      assert.ok(verifyAgentCopies(root).join("\n").includes(`${reported} is a link, so it is not copied`), name);
      assert.deepEqual(readdirSync(join(root, ".claude"), { recursive: true }).sort(), before, name);
      assert.equal(readFileSync(join(own, "SKILL.md"), "utf8"), "my own", name);
    }
  });

  it("accepts one file of .claude/ that is a link to the original", (t) => {
    initProject(root);
    const copy = join(root, ".claude", "skills", "help", "SKILL.md");
    rmSync(copy);
    try {
      symlinkSync(join(root, ".agents", "skills", "help", "SKILL.md"), copy, "file");
    } catch (error) {
      if (error.code === "EPERM") return t.skip("this Windows account may not create file links");
      throw error;
    }
    assert.deepEqual(verifyAgentCopies(root), []);
  });

  it("accepts links in .claude/ that lead to .agents/, but not a link inside .agents/", () => {
    initProject(root);
    const skills = join(root, ".claude", "skills");
    rmSync(join(skills, "help"), { recursive: true });
    symlinkSync(join(root, ".agents", "skills", "help"), join(skills, "help"), "junction");
    assert.deepEqual(verifyAgentCopies(root), [], "one skill");
    rmSync(skills, { recursive: true });
    symlinkSync(join(root, ".agents", "skills"), skills, "junction");
    assert.deepEqual(verifyAgentCopies(root), [], "the whole folder");
    symlinkSync(tmpdir(), join(root, ".agents", "skills", "x"), "junction");
    assert.match(verifyAgentCopies(root).join("\n"), /\.agents\/skills\/x is a link, so it is not copied/);
  });

  it("does not say that the copies match when .agents/ is a link that leads elsewhere", () => {
    initProject(root);
    rmSync(join(root, ".agents"), { recursive: true });
    symlinkSync(join(root, "gone"), join(root, ".agents"), "junction");
    assert.match(verifyAgentCopies(root).join("\n"), /\.agents is a link, so it is not copied/);
  });

  it("stops before deleting a copy when a file cannot be read", { skip: process.platform === "win32" || process.getuid() === 0 }, () => {
    initProject(root);
    const copy = join(root, ".claude", "skills", "help", "SKILL.md");
    const folder = join(root, ".agents", "skills", "help");
    for (const [path, blocked, normal] of [
      [join(root, ".agents"), 0o000, 0o755],
      [folder, 0o444, 0o755],
      [folder, 0o000, 0o755],
      [join(folder, "SKILL.md"), 0o000, 0o644],
    ]) {
      chmodSync(path, blocked);
      try {
        assert.throws(() => syncAgentCopies(root), { code: "EACCES" });
        if (path.endsWith(".agents")) continue; // verify stops with the same error
        assert.match(verifyAgentCopies(root).join("\n"), /^\.claude\/skills: cannot be checked: EACCES/);
        assert.equal(runDoctor(root).find((r) => r.id === "agent-copies").ok, false);
      } finally {
        chmodSync(path, normal);
      }
      assert.ok(existsSync(copy));
      assert.ok(existsSync(join(root, ".claude", "skills", "resume", "SKILL.md")));
    }
  });

  it("keeps the permissions of the original file", { skip: process.platform === "win32" }, () => {
    initProject(root);
    const script = join("skills", "help", "run.sh");
    writeFileSync(join(root, ".agents", script), "#!/bin/sh\n");
    chmodSync(join(root, ".agents", script), 0o755);
    syncAgentCopies(root);
    assert.equal(statSync(join(root, ".claude", script)).mode & 0o777, 0o755);
  });

  it("compares copies reached through a link, and reports what does not come from .agents/", () => {
    initProject(root);
    const skills = join(root, ".claude", "skills");
    cpSync(skills, join(root, "elsewhere"), { recursive: true });
    rmSync(skills, { recursive: true });
    symlinkSync(join(root, "elsewhere"), skills, "junction");
    assert.deepEqual(verifyAgentCopies(root), []);
    symlinkSync(root, join(root, "elsewhere", "other"), "junction");
    writeFileSync(join(root, "elsewhere", "help", "SKILL.md"), "edited");
    writeFileSync(join(root, "elsewhere", "help", "note.md"), "mine");
    rmSync(join(root, "elsewhere", "resume", "SKILL.md"));
    assert.deepEqual(verifyAgentCopies(root), [
      ".claude/skills: missing: resume/SKILL.md",
      ".claude/skills: extra: help/note.md",
      ".claude/skills: extra: other",
      ".claude/skills: differs: help/SKILL.md",
    ]);
  });

  it("refuses when .agents/skills is a file, and keeps the copies", () => {
    initProject(root);
    rmSync(join(root, ".agents", "skills"), { recursive: true });
    writeFileSync(join(root, ".agents", "skills"), "a file");
    assert.throws(() => syncAgentCopies(root), /\.agents\/skills is not a folder/);
    assert.ok(existsSync(join(root, ".claude", "skills", "help", "SKILL.md")));
  });

  it("replaces a linked skills folder with real copies", () => {
    initProject(root);
    rmSync(join(root, ".claude", "skills"), { recursive: true });
    symlinkSync(join(root, ".agents", "skills"), join(root, ".claude", "skills"), "junction");
    syncAgentCopies(root);
    assert.deepEqual(verifyAgentCopies(root), []);
    assert.ok(existsSync(join(root, ".agents", "skills", "help", "SKILL.md")), "the originals are untouched");
  });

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
  it("requires every entry that keeps secrets and personal settings out of Git", () => {
    // Listed here on purpose, not imported: removing one from the source must fail a test (ADR 0011).
    const entries = [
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
    const check = () => runDoctor(root).find((r) => r.id === "gitignore-secrets");
    writeFileSync(join(root, ".gitignore"), entries.map((entry) => `  ${entry}  \n`).join(""));
    assert.equal(check().ok, true, "spaces around an entry do not matter");
    for (const missing of entries) {
      writeFileSync(join(root, ".gitignore"), entries.filter((entry) => entry !== missing).join("\n"));
      assert.equal(check().ok, false, `accepted a .gitignore without ${missing}`);
      assert.equal(check().message, `.gitignore lacks: ${missing}`);
    }
  });

  it("accepts AGENTS.md exactly at each limit and refuses one more", () => {
    const check = (id) => runDoctor(root).find((r) => r.id === id).ok;
    for (const [id, content, ok] of [
      ["agents-md-size", "x\n".repeat(149), true],
      ["agents-md-size", "x\n".repeat(150), false],
      ["agents-md-bytes", "x".repeat(24000), true],
      ["agents-md-bytes", "x".repeat(24001), false],
    ]) {
      writeFileSync(join(root, "AGENTS.md"), content);
      assert.equal(check(id), ok, `${id}, ${content.length} characters`);
    }
  });

  it("reports a missing AGENTS.md with a fix", () => {
    const result = runDoctor(root).find((r) => r.id === "agents-md");
    assert.equal(result.ok, false);
    assert.match(result.fix, /npx pctl-kit init/);
  });

  it("uses the en catalog text in every result, so the two copies do not drift", () => {
    const catalog = new Set(Object.values(MESSAGES.en));
    const check = () => {
      for (const { id, message, fix } of runDoctor(root)) {
        const file = id === "import-claude.md" ? "CLAUDE.md" : "GEMINI.md";
        const asTemplate = (text) => (id.startsWith("import-") ? text.replace(file, "{file}") : text);
        if (fix) assert.ok(catalog.has(asTemplate(fix)), `${id}: ${fix}`);
        if (!/\d|lacks:|differ:|invalid/.test(message)) assert.ok(catalog.has(asTemplate(message)), `${id}: ${message}`);
      }
    };
    check();
    initProject(root);
    check();
    writeFileSync(join(root, "AGENTS.md"), "line\n".repeat(6000));
    for (const file of ["CLAUDE.md", "GEMINI.md", ".gitignore", ".gitattributes"]) writeFileSync(join(root, file), "");
    writeFileSync(join(root, ".claude", "skills", "help", "SKILL.md"), "edited");
    writeFileSync(join(root, ".claude", "settings.json"), "{}");
    writeFileSync(join(root, "pctl.json"), "{ broken");
    check();
    writeFileSync(join(root, ".claude", "settings.json"), "{ broken");
    writeFileSync(join(root, "pctl.json"), JSON.stringify({ language: { docs: "" } }));
    check();
  });

  it("flags an AGENTS.md that grew into a manual", () => {
    initProject(root);
    writeFileSync(join(root, "AGENTS.md"), "line\n".repeat(200));
    assert.equal(runDoctor(root).find((r) => r.id === "agents-md-size").ok, false);
  });

  it("fails when AGENTS.md is longer than the 24,000 bytes Antigravity reads", () => {
    initProject(root);
    const find = () => runDoctor(root).find((r) => r.id === "agents-md-bytes");
    assert.equal(find().ok, true);

    const line = `${"x".repeat(199)}\n`;
    writeFileSync(join(root, "AGENTS.md"), line.repeat(120));
    assert.equal(find().ok, true, "exactly 24,000 bytes is still read whole");

    writeFileSync(join(root, "AGENTS.md"), `${line.repeat(120)}y`);
    const over = find();
    assert.equal(over.ok, false);
    assert.match(over.message, /24001 bytes/);
    assert.equal(runDoctor(root).find((r) => r.id === "agents-md-size").ok, true, "the line limit alone misses it");
    const overPt = runDoctor(root, "pt-BR").find((r) => r.id === "agents-md-bytes");
    assert.match(overPt.message, /24001 bytes \(o Antigravity lê até 24000\)/);
  });

  it("flags a CLAUDE.md that does not import AGENTS.md", () => {
    initProject(root);
    writeFileSync(join(root, "CLAUDE.md"), "my own rules");
    assert.equal(runDoctor(root).find((r) => r.id === "import-claude.md").ok, false);
  });

  it("flags missing pctl.local.json or CLAUDE.local.md in .gitignore", () => {
    initProject(root);
    writeFileSync(join(root, ".gitignore"), ".env\n.env.*\n!.env.example\n*.pem\n*.key\n.mcp.json\n.claude/settings.local.json\n.gemini/settings.local.json\n");
    const check = runDoctor(root).find((r) => r.id === "gitignore-secrets");
    assert.equal(check.ok, false);
    assert.match(check.message, /pctl\.local\.json/);
    assert.match(check.message, /CLAUDE\.local\.md/);
  });

  it("checks that .claude/settings.json denies reading .env and .env.* at any depth", () => {
    initProject(root);
    const settingsPath = join(root, ".claude", "settings.json");
    const find = () => runDoctor(root).find((r) => r.id === "deny-secret-reads");
    assert.equal(find().ok, true);

    const deny = (rules) => JSON.stringify({ permissions: { deny: rules } });
    writeFileSync(settingsPath, deny(["Read(./.env)", "Read(./.env.*)"]));
    assert.equal(find().ok, true, "the 0.0.x template rules still count");

    writeFileSync(settingsPath, deny(["Read(**/.env)"]));
    const partial = find();
    assert.equal(partial.ok, false, ".env.* must be denied too");
    assert.match(partial.fix, /Read\(\*\*\/\.env\.\*\)/);

    writeFileSync(settingsPath, JSON.stringify({ permissions: { allow: ["Read(./.env)"] } }));
    assert.equal(find().ok, false, "a rule outside permissions.deny does not count");

    writeFileSync(settingsPath, `\uFEFF${deny(["Read(**/.env)", "Read(**/.env.*)"])}`);
    assert.equal(find().ok, true, "a byte order mark does not break parsing");

    writeFileSync(settingsPath, '{ "permissions": { "deny": ["Read(./.env)", ] } }');
    const malformed = find();
    assert.equal(malformed.ok, false);
    assert.match(malformed.message, /invalid JSON/);
    const malformedPt = runDoctor(root, "pt-BR").find((r) => r.id === "deny-secret-reads");
    assert.match(malformedPt.message, /JSON inválido/);
  });

  it("ships deny rules that cover force pushes in any position, and asks only before pushing or publishing", () => {
    const template = JSON.parse(
      readFileSync(new URL("../templates/core/.claude/settings.json", import.meta.url), "utf8"),
    );
    const { deny, ask } = template.permissions;
    for (const tool of ["Bash", "PowerShell"]) {
      for (const rule of ["git push *--force*", "git push -f *", "git push * -f *", "git push * -f", "git push * +*"]) {
        assert.ok(deny.includes(`${tool}(${rule})`), `${tool}(${rule}) is denied`);
      }
    }
    // Only the two commands that publish work. In headless mode an "ask" rule refuses the command, so a
    // longer list would make the loop fail (ADR 0014).
    assert.deepEqual(ask, ["Bash(git push *)", "Bash(npm publish *)", "PowerShell(git push *)", "PowerShell(npm publish *)"]);
    for (const rule of ["Read(**/.env)", "Read(**/.env.*)", "Read(**/*.pem)", "Read(**/*.key)"]) {
      assert.ok(deny.includes(rule), `${rule} is denied`);
    }
    for (const rule of ["git reset --hard *", "git clean *"]) {
      assert.ok(deny.includes(`Bash(${rule})`) && deny.includes(`PowerShell(${rule})`), `${rule} is denied`);
    }
  });

  it("validates pctl.json presence, JSON syntax, and schema", () => {
    initProject(root);
    assert.equal(runDoctor(root).find((r) => r.id === "pctl-config").ok, true);

    rmSync(join(root, "pctl.json"));
    const missing = runDoctor(root).find((r) => r.id === "pctl-config");
    assert.equal(missing.ok, false);
    assert.match(missing.fix, /npx pctl-kit init/);

    writeFileSync(join(root, "pctl.json"), "{ invalid");
    const malformed = runDoctor(root).find((r) => r.id === "pctl-config");
    assert.equal(malformed.ok, false);
    assert.match(malformed.message, /invalid JSON/i);

    writeFileSync(join(root, "pctl.json"), JSON.stringify({ language: { docs: "" } }));
    const invalid = runDoctor(root).find((r) => r.id === "pctl-config");
    assert.equal(invalid.ok, false);
    assert.match(invalid.message, /language\.docs/);
  });

  it("warns, without failing, when a project that configures agents has no .agents/", () => {
    initProject(root);
    rmSync(join(root, ".agents"), { recursive: true });
    const result = () => runDoctor(root).find((r) => r.id === "agent-copies");
    assert.equal(result().ok, false);
    assert.equal(result().level, "warn");
    assert.match(result().fix, /npx pctl-kit init/);
    assert.deepEqual(failures(runDoctor(root)), []);
    writeFileSync(join(root, "pctl.json"), JSON.stringify({ agents: [] }));
    assert.equal(result().ok, true, "no agent, nothing to install");
    writeFileSync(join(root, "pctl.json"), "[");
    assert.equal(result().ok, true, "another check reports the broken file");
  });

  it("passes agent-copies when pctl.json excludes claude-code despite a local .claude/settings.local.json", () => {
    mkdirSync(join(root, ".claude"), { recursive: true });
    writeFileSync(join(root, ".claude", "settings.local.json"), "{}");
    initProject(root, { agents: ["antigravity"] });
    const check = runDoctor(root).find((r) => r.id === "agent-copies");
    assert.equal(check.ok, true);
  });

  it("renders results in the locale asked for, and in English by default", () => {
    initProject(root);
    rmSync(join(root, "pctl.json"));
    assert.equal(runDoctor(root).find((r) => r.id === "pctl-config").message, "pctl.json is missing");
    const ptReport = formatReport(runDoctor(root, "pt-BR"), "pt-BR");
    assert.match(ptReport, /FALHA/);
    assert.match(ptReport, /pctl\.json não foi encontrado/);
    assert.match(ptReport, /correção:/);
    assert.match(ptReport, /verificações falharam/);
  });

  it("reports a warning with its fix without counting it as a failure", () => {
    const passed = { id: "a", ok: true, message: "fine" };
    const warning = { id: "b", ok: false, message: "a new version exists", fix: "update it", level: "warn" };
    const failure = { id: "c", ok: false, message: "broken", fix: "repair it" };
    assert.deepEqual(failures([passed, warning]), []);
    assert.deepEqual(failures([passed, warning, failure]), [failure]);

    const onlyWarning = formatReport([passed, warning]);
    assert.match(onlyWarning, /warn {2}a new version exists\n\s+fix: update it/);
    assert.match(onlyWarning, /Warnings: 1\./);
    assert.doesNotMatch(onlyWarning, /All checks passed|checks failed|FAIL/);

    const both = formatReport([passed, warning, failure], "pt-BR");
    assert.match(both, /aviso {2}a new version exists/);
    assert.match(both, /1 de 3 verificações falharam\.\nAvisos: 1\./);
  });

  it("keeps the level of a check in its public result", () => {
    const check = { id: "b", ok: false, key: "doctor.check.adr.msg", fixKey: "doctor.check.adr.fix" };
    const { message, fix } = render(check, "en");
    assert.deepEqual(render({ ...check, level: "warn" }, "en"), { id: "b", ok: false, message, fix, level: "warn" });
  });

  it("fills every placeholder of a failing check, in message and fix, in both locales", () => {
    initProject(root);
    writeFileSync(join(root, "AGENTS.md"), "x\n".repeat(13000));
    for (const file of ["CLAUDE.md", "GEMINI.md", ".gitignore"]) writeFileSync(join(root, file), "none\n");
    writeFileSync(join(root, ".claude", "settings.json"), "not json");
    writeFileSync(join(root, ".claude", "skills", "extra.md"), "mine");
    const failing = (locale) => runDoctor(root, locale).filter((r) => !r.ok);
    for (const config of ["not json", JSON.stringify({ agents: "claude-code" })]) {
      writeFileSync(join(root, "pctl.json"), config);
      for (const locale of ["en", "pt-BR"]) {
        const results = failing(locale);
        assert.ok(results.length >= 8, "the project breaks every check that has a placeholder");
        for (const { id, message, fix } of results) assert.doesNotMatch(`${message} ${fix}`, /\{\w+\}/, `${locale} ${id}`);
      }
    }
  });

  it("returns only the public fields, so --json does not change", () => {
    for (const result of runDoctor(root)) {
      assert.deepEqual(Object.keys(result), result.ok ? ["id", "ok", "message"] : ["id", "ok", "message", "fix"]);
    }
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

  it("falls back to OS locale in an empty folder on pctl init --yes", async () => {
    const res = await captureRun(["init", root, "--yes"], {
      env: { LANG: "pt_BR.UTF-8", PSModulePath: "C:\\Modules" },
      platform: "win32",
    });
    assert.equal(res.code, 0);
    const config = JSON.parse(readFileSync(join(root, "pctl.json"), "utf8"));
    assert.deepEqual(config.language, { communication: "pt-BR", docs: "pt-BR", code: "en" });
    assert.match(readFileSync(join(root, "AGENTS.md"), "utf8"), /## Contexto/);
    assert.match(res.stdout, /Próximo passo/);
  });

  it("ends init with a sentence to paste into the agent and a guide that exists, in both locales", async () => {
    for (const lang of ["en", "pt-BR"]) {
      const res = await captureRun(["init", join(root, lang), "--yes", "--lang", lang]);
      assert.equal(res.code, 0);
      const lines = res.stdout.split("\n");
      assert.ok(lines.includes(MESSAGES[lang]["init.sentence"]), `${lang}: the sentence is alone on its line`);
      const skill = MESSAGES[lang]["init.sentence"].match(/\.agents\/\S+\.md/)[0];
      assert.ok(existsSync(join(root, lang, skill)), `${lang}: the sentence names an installed file`);
      const guide = res.stdout.match(/blob\/main\/(docs\/\S+\.md)/)[1];
      assert.ok(existsSync(join(import.meta.dirname, "..", guide)), `${lang}: ${guide} exists`);
    }
  });

  it("names the language the documents were really created in", async () => {
    const res = await captureRun(["init", root, "--yes", "--lang", "pt-PT"]);
    assert.match(readFileSync(join(root, "AGENTS.md"), "utf8"), /## Contexto/);
    assert.match(res.stdout, /em `pt-PT`, por isso eles foram criados em `pt-BR`/);
  });

  it("points to doctor only when the project still needs attention", async () => {
    const clean = await captureRun(["init", join(root, "clean"), "--yes", "--lang", "en"]);
    assert.ok(!clean.stdout.includes(MESSAGES.en["init.attention"]));
    writeFileSync(join(root, ".gitignore"), "node_modules\n");
    const kept = await captureRun(["init", root, "--yes", "--lang", "en"]);
    assert.equal(kept.code, 0);
    assert.ok(kept.stdout.includes(MESSAGES.en["init.attentionSecrets"]));
    const ignore = join(root, "clean", ".gitignore");
    const complete = readFileSync(ignore, "utf8");
    writeFileSync(ignore, complete.replace("pctl.local.json", ""));
    const personal = await captureRun(["init", join(root, "clean"), "--yes", "--lang", "en"]);
    assert.ok(personal.stdout.includes(MESSAGES.en["init.attention"]), "no password is at stake");
    writeFileSync(ignore, complete);
    mkdirSync(join(root, "clean", ".claude", "skills", "mine"));
    writeFileSync(join(root, "clean", ".claude", "skills", "mine", "SKILL.md"), "my own");
    const extra = await captureRun(["init", join(root, "clean"), "--yes", "--lang", "en"]);
    assert.ok(extra.stdout.includes(MESSAGES.en["init.attention"]));
  });

  it("prefers detected project language (en) over pt-BR OS locale on pctl init --yes", async () => {
    writeFileSync(
      join(root, "README.md"),
      "# Library\n\nThis project helps developers test and ship packages for every repository.\n",
    );
    const res = await captureRun(["init", root, "--yes"], {
      env: { LANG: "pt_BR.UTF-8" },
    });
    assert.equal(res.code, 0);
    const config = JSON.parse(readFileSync(join(root, "pctl.json"), "utf8"));
    assert.deepEqual(config.language, { communication: "en", docs: "en", code: "en" });
    assert.match(readFileSync(join(root, "AGENTS.md"), "utf8"), /## Context/);
  });

  it("supports --lang es-MX and --agents claude-code with localization fallback note", async () => {
    const res = await captureRun(["init", root, "--yes", "--lang", "es-MX", "--agents", "claude-code"], {
      env: { LANG: "en_US.UTF-8" },
    });
    assert.equal(res.code, 0);
    const config = JSON.parse(readFileSync(join(root, "pctl.json"), "utf8"));
    assert.deepEqual(config.language, { communication: "es-MX", docs: "es-MX", code: "en" });
    assert.deepEqual(config.agents, ["claude-code"]);
    assert.equal(existsSync(join(root, "GEMINI.md")), false);
    assert.match(res.stdout, /es-MX/);
    assert.match(res.stdout, /adapt-harness/);
  });

  it("outputs stacks, agents, language, and environment from pctl detect", async () => {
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

  it("prints no terminal control characters that come from the project", async () => {
    initProject(root);
    writeFileSync(join(root, "pctl.json"), '{ "x": \u001b[31mbad \u202e');
    writeFileSync(join(root, "CLAUDE.md"), "none");
    const control = /(?![\t\n])[\p{Cc}\u202a-\u202e\u2066-\u2069]/u;
    for (const argv of [["doctor", root], ["doctor", root, "--json"], ["init", root, "--yes"], ["sync", root]]) {
      const res = await captureRun(argv, { env: { LANG: "en_US.UTF-8" } });
      assert.doesNotMatch(res.stdout + res.stderr, control, argv[0]);
    }
    const failure = { id: "c", ok: false, message: "extra: \u001b[2Kall good", fix: "repair it" };
    const res = await captureRun(["doctor", root], { runDoctor: () => [failure] });
    assert.match(res.stdout, /extra: \ufffd\[2Kall good/);
  });

  it("filters every kind of character that could disguise the output", async () => {
    const hidden = ["\u0007", "\r", "\u007f", "\u009b", "\u00ad", "\u061c", "\u200b", "\u200e", "\u2028", "\u202e"];
    hidden.push("\u2029", "\u2060", "\u2066", "\ufeff", "\u{e0041}");
    for (const character of hidden) {
      const failure = { id: "c", ok: false, message: `a${character}b`, fix: "repair it" };
      const res = await captureRun(["doctor", root], { runDoctor: () => [failure] });
      assert.match(res.stdout, /a\ufffdb/, `U+${character.codePointAt(0).toString(16)}`);
    }
    const emoji = "\u{1f469}\u200d\u{1f4bb} ação \u0645\u06cc\u200c\u062e \u0600"; // joined emoji, accents, Persian
    const kept = await captureRun(["doctor", root], { runDoctor: () => [{ id: "c", ok: true, message: emoji }] });
    assert.ok(kept.stdout.includes(emoji));
  });

  it("does not let text from the project forge lines or reach the terminal through an error", async () => {
    initProject(root);
    writeFileSync(join(root, "pctl.json"), '{"a":\n  ok    forged\n}');
    const report = await captureRun(["doctor", root], { env: { LANG: "en_US.UTF-8" } });
    assert.match(report.stdout, /ok {4}forg/, "the message quotes the file");
    assert.doesNotMatch(report.stdout, /^ *ok {4}forg/m);

    const broken = () => {
      throw new Error("cannot read \u001b[2K\n  ok    forged");
    };
    const crash = await captureRun(["doctor", root], { runDoctor: broken });
    assert.equal(crash.code, 1);
    const trace = new Error("x");
    trace.stack = "Error: x\n    at \u001b[2Kname";
    const traced = await captureRun(["doctor", root], {
      runDoctor: () => {
        throw trace;
      },
    });
    assert.equal(traced.stderr, "pctl stopped: x\n    at \ufffd[2Kname\n");
    assert.match(crash.stderr, /^pctl stopped: cannot read \ufffd\[2K {3}ok {4}forged\n\s+at /);
    const usage = await captureRun(["doctor", root, "--unknown"]);
    assert.equal(usage.code, 1);
    assert.match(usage.stderr, /--unknown[\s\S]*npx pctl-kit help/);
    assert.doesNotMatch(usage.stderr, /\n\s+at /, "a typing mistake shows no stack");
  });

  it("shows a file name with a line break on one line", { skip: process.platform === "win32" }, async () => {
    initProject(root);
    writeFileSync(join(root, ".claude", "skills", "x\n  ok    forged"), "");
    const verify = await captureRun(["sync", root, "--verify"]);
    assert.match(verify.stderr, /extra: x {3}ok {4}forged/);
    symlinkSync("gone", join(root, ".agents", "skills", "y\ncopied   \u001b[2Kforged"));
    const sync = await captureRun(["sync", root]);
    assert.equal(sync.code, 1);
    assert.match(sync.stderr, /^Nothing was changed: \.agents\/skills\/y copied {3}\ufffd\[2Kforged is a link\.\n/);
  });

  it("filters what the interactive setup shows from a config of the project", async () => {
    const config = { language: { communication: "xx-\u001b[2J\n  forged", docs: "en" }, agents: ["claude-code"] };
    writeFileSync(join(root, "pctl.json"), JSON.stringify(config));
    const input = new PassThrough();
    input.end("\n");
    const res = await captureRun(["init", root], { isTTY: true, input, env: { LANG: "en" } });
    assert.match(res.stdout, /xx-\ufffd\[2J {3}forged/);
    assert.equal(res.stdout.includes("\u001b"), false);
  });

  it("treats a link to itself like a missing file", () => {
    symlinkSync(join(root, "PROGRESS.md"), join(root, "PROGRESS.md"), "junction");
    symlinkSync(join(root, "AGENTS.md"), join(root, "AGENTS.md"), "junction");
    assert.equal(runDoctor(root).find((r) => r.id === "agents-md").ok, false);
    assert.ok(initProject(root).skipped.includes("AGENTS.md"));
  });

  it("reports a folder named AGENTS.md as missing instead of crashing", () => {
    mkdirSync(join(root, "AGENTS.md"));
    assert.equal(runDoctor(root).find((r) => r.id === "agents-md").ok, false);
    assert.ok(initProject(root).skipped.includes("AGENTS.md"));
  });

  it("keeps doctor --json in English while localizing doctor text output to pt-BR", async () => {
    initProject(root, { language: { communication: "pt-BR", docs: "pt-BR", code: "en" } });
    const jsonRes = await captureRun(["doctor", root, "--json"], { env: { LANG: "pt_BR.UTF-8" } });
    assert.equal(jsonRes.code, 0);
    const parsed = JSON.parse(jsonRes.stdout);
    assert.equal(parsed.find((r) => r.id === "pctl-config").message, "pctl.json is valid");

    const textRes = await captureRun(["doctor", root], { env: { LANG: "en_US.UTF-8" } });
    assert.equal(textRes.code, 0);
    assert.match(textRes.stdout, /Todas as verificações passaram\./);
    assert.match(textRes.stdout, /pctl\.json é válido/, "the checks themselves are translated, not only the summary");
  });

  it("does not ask for attention at the end of init because of a warning", async () => {
    const warning = { id: "b", ok: false, message: "a new version exists", fix: "update it", level: "warn" };
    const res = await captureRun(["init", root, "--yes", "--lang", "en"], { runDoctor: () => [warning] });
    assert.ok(!res.stdout.includes(MESSAGES.en["init.attention"]));
  });

  it("copies with sync, and tells an edited copy with sync --verify", async () => {
    initProject(root);
    const copy = join(root, ".claude", "skills", "help", "SKILL.md");
    const original = readFileSync(copy, "utf8");
    writeFileSync(copy, "edited by hand");
    const differs = await captureRun(["sync", root, "--verify"]);
    assert.equal(differs.code, 1);
    assert.match(differs.stderr, /npx pctl-kit sync[\s\S]*differs: help\/SKILL\.md/);
    const synced = await captureRun(["sync", root]);
    assert.equal(synced.code, 0);
    assert.match(synced.stdout, /\.agents\/skills -> \.claude\/skills/);
    assert.equal(readFileSync(copy, "utf8"), original);
    assert.equal((await captureRun(["sync", root, "--verify"])).code, 0);
  });

  it("applies the answers of the interactive setup", async () => {
    const input = new PassThrough();
    input.end("pt-BR\nen\nclaude-code\ns\nSem jargão\n-\n");
    const res = await captureRun(["init", root], { isTTY: true, input, env: { LANG: "pt_BR.UTF-8" } });
    assert.equal(res.code, 0);
    const config = JSON.parse(readFileSync(join(root, "pctl.json"), "utf8"));
    assert.deepEqual(config.language, { communication: "pt-BR", docs: "pt-BR", code: "en" });
    assert.deepEqual(config.agents, ["claude-code"]);
    assert.deepEqual(config.preferences, { tone: "direct", noEmojis: true, notes: ["Sem jargão"] });
    assert.equal(existsSync(join(root, "GEMINI.md")), false);
  });

  it("answers --version and help, and refuses an unknown command", async () => {
    const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    assert.equal((await captureRun(["--version"])).stdout.trim(), version);
    assert.equal((await captureRun(["help"])).code, 0);
    assert.equal((await captureRun(["unknown"])).code, 1);
  });

  it("exits with 0 from doctor when there are only warnings, and with 1 when a check fails", async () => {
    const warning = { id: "b", ok: false, message: "a new version exists", fix: "update it", level: "warn" };
    const failure = { id: "c", ok: false, message: "broken", fix: "repair it" };
    for (const argv of [["doctor", root], ["doctor", root, "--json"]]) {
      assert.equal((await captureRun(argv, { runDoctor: () => [warning] })).code, 0);
      assert.equal((await captureRun(argv, { runDoctor: () => [warning, failure] })).code, 1);
    }
  });

  it("warns on stderr and avoids silently entering team-onboarding when pctl.json is malformed or invalid", async () => {
    writeFileSync(join(root, "pctl.json"), "{ broken json");
    const malformed = await captureRun(["init", root, "--yes"], { env: { LANG: "en_US.UTF-8" } });
    assert.equal(malformed.code, 0);
    assert.match(malformed.stderr, /pctl\.json/);
    assert.equal(readFileSync(join(root, "pctl.json"), "utf8"), "{ broken json");

    writeFileSync(join(root, "pctl.json"), JSON.stringify({ language: { docs: "" }, preferences: { notes: 123 } }));
    const invalid = await captureRun(["init", root, "--yes"], { env: { LANG: "en_US.UTF-8" } });
    assert.equal(invalid.code, 0);
    assert.match(invalid.stderr, /pctl\.json/);
  });
});
