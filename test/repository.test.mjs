import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { failures, runDoctor } from "../src/doctor.mjs";
import { listFiles } from "../src/paths.mjs";

// The repository is the reference implementation of PCTL: its own protection is checked like code.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

function matrixValues(workflow, key) {
  const match = workflow.match(new RegExp(`^\\s+${key}: \\[([^\\]]+)\\]`, "m"));
  assert.ok(match, `ci.yml has a matrix.${key} list`);
  return match[1].split(",").map((value) => value.trim());
}

/** The jobs left out of the matrix, except in a release. */
function matrixExclusions(workflow) {
  const match = workflow.match(
    /^ {8}exclude: \$\{\{ fromJSON\(startsWith\(github\.ref, 'refs\/tags\/'\) && '\[\]' \|\| '(\[.+\])'\) \}\}$/m,
  );
  assert.ok(match, "ci.yml leaves jobs out only when the run is not for a tag");
  return JSON.parse(match[1]);
}

describe("coverage", () => {
  it("loads every source file, because Node measures only what the tests load", async () => {
    const files = readdirSync(new URL("../src/", import.meta.url), { recursive: true }).filter((name) => name.endsWith(".mjs"));
    assert.ok(files.length > 0);
    for (const name of files) await import(new URL(`../src/${name.replaceAll("\\", "/")}`, import.meta.url));
  });
});

describe("own harness (T-0022)", () => {
  const files = (folder) => listFiles(fileURLToPath(new URL(`../${folder}`, import.meta.url))).files;

  for (const [own, template, onlyHere] of [
    [".agents", "templates/core/.agents", []],
    ["docs/guides", "templates/locales/en/docs/guides", ["running.md"]],
  ]) {
    it(`keeps ${own} equal to ${template}`, () => {
      assert.deepEqual(files(own).sort(), [...files(template), ...onlyHere].sort());
      for (const file of files(template)) assert.equal(read(`${own}/${file}`), read(`${template}/${file}`), file);
    });
  }

  it("uses the same agent permissions it installs", () => {
    assert.equal(read(".claude/settings.json"), read("templates/core/.claude/settings.json"));
  });

  it("writes the running guide where the agent looks for it", () => {
    for (const skill of ["adapt-harness", "verify-change"]) {
      const guides = read(`templates/core/.agents/skills/${skill}/SKILL.md`).match(/`docs\/guides\/[a-z-]+\.md`/g);
      assert.ok(guides, skill);
      for (const guide of guides) assert.equal(guide, "`docs/guides/running.md`", skill);
    }
    for (const locale of ["en", "pt-BR"]) {
      assert.match(read(`templates/locales/${locale}/AGENTS.md`), /^- `docs\/guides\/`:(?:(?!\n- )[\s\S])*`running\.md`/m, locale);
    }
  });

  it("names every skill where the agent and the user look for them", () => {
    const skills = readdirSync(new URL("../templates/core/.agents/skills/", import.meta.url)).sort();
    // The list itself, not the whole file: a skill may also be named elsewhere in the text.
    for (const [path, list] of [
      ["templates/locales/en/AGENTS.md", /^- Use the skills in `\.agents\/skills\/`:([^.]+)\./m],
      ["templates/locales/pt-BR/AGENTS.md", /^- Use as skills em `\.agents\/skills\/`:([^.]+)\./m],
      ["templates/core/.agents/skills/help/SKILL.md", /^\| Ask for \| When \|\n\| -+ \| -+ \|\n((?:\| `[^`]+` \|.*\n)+)/m],
      ["docs/vision.md", /^\| `\.agents\/skills\/` \|(.+)\|$/m],
    ]) {
      const found = read(path).match(list);
      assert.ok(found, `${path} has the list of skills`);
      const names = [...found[1].matchAll(/`([a-z-]+)`/g)].map((match) => match[1]);
      assert.deepEqual([...new Set(names)].sort(), skills, path);
    }
  });

  it("passes its own doctor without warnings", () => {
    const results = runDoctor(fileURLToPath(new URL("..", import.meta.url)));
    assert.deepEqual(failures(results), []);
    assert.deepEqual(results.filter((result) => !result.ok), []);
  });
});

describe("main branch protection", () => {
  const ruleset = JSON.parse(read(".github/rulesets/main.json"));
  const rule = (type) => ruleset.rules.find((r) => r.type === type);

  it("requires every CI job of a pull request, and only those", () => {
    const workflow = read(".github/workflows/ci.yml");
    const excluded = matrixExclusions(workflow).map(({ os, node }) => `test (${os}, ${node})`);
    const all = [];
    for (const os of matrixValues(workflow, "os")) {
      for (const node of matrixValues(workflow, "node")) all.push(`test (${os}, ${node})`);
    }
    assert.ok(excluded.every((name) => all.includes(name)), "only jobs of the matrix are left out");
    const expected = all.filter((name) => !excluded.includes(name));
    for (const os of matrixValues(workflow, "os")) {
      assert.ok(expected.some((name) => name.includes(`(${os},`)), `a pull request is tested on ${os}`);
    }
    const job = workflow.slice(workflow.indexOf("\n  test:\n"), workflow.indexOf("    steps:"));
    assert.doesNotMatch(job, /^ {4}name:/m, "a job name would change the check names GitHub reports");
    const checks = rule("required_status_checks").parameters.required_status_checks;
    assert.deepEqual(checks.map((c) => c.context).sort(), expected.sort());
    assert.ok(checks.every((c) => c.integration_id === 15368), "checks must come from GitHub Actions");
  });

  it("targets the default branch, blocks force pushes and deletion, and requires pull requests", () => {
    assert.equal(ruleset.enforcement, "active");
    assert.deepEqual(ruleset.conditions.ref_name.include, ["~DEFAULT_BRANCH"]);
    assert.ok(rule("non_fast_forward") && rule("deletion"));
    const pr = rule("pull_request").parameters;
    assert.ok(!pr.allowed_merge_methods.includes("squash"), "squash would merge task-card commits");
    assert.ok(ruleset.bypass_actors.every((actor) => actor.bypass_mode === "pull_request"));
  });

  it("names an owner for every path in CODEOWNERS", () => {
    const rules = read(".github/CODEOWNERS")
      .split("\n")
      .filter((line) => line.trim() && !line.startsWith("#"));
    assert.ok(rules.some((line) => /^\*\s+@\S+/.test(line)));
  });
});
