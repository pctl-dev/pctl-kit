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

describe("coverage", () => {
  it("loads every source file, because Node measures only what the tests load", async () => {
    const files = readdirSync(new URL("../src/", import.meta.url), { recursive: true }).filter((name) => name.endsWith(".mjs"));
    assert.ok(files.length > 0);
    for (const name of files) await import(new URL(`../src/${name.replaceAll("\\", "/")}`, import.meta.url));
  });
});

describe("own harness (T-0022)", () => {
  const files = (folder) => listFiles(fileURLToPath(new URL(`../${folder}`, import.meta.url))).files;

  for (const [own, template] of [
    [".agents", "templates/core/.agents"],
    ["docs/guides", "templates/locales/en/docs/guides"],
  ]) {
    it(`keeps ${own} equal to ${template}`, () => {
      assert.deepEqual(files(own), files(template));
      for (const file of files(own)) assert.equal(read(`${own}/${file}`), read(`${template}/${file}`), file);
    });
  }

  it("passes its own doctor without warnings", () => {
    const results = runDoctor(fileURLToPath(new URL("..", import.meta.url)));
    assert.deepEqual(failures(results), []);
    assert.deepEqual(results.filter((result) => !result.ok), []);
  });
});

describe("main branch protection", () => {
  const ruleset = JSON.parse(read(".github/rulesets/main.json"));
  const rule = (type) => ruleset.rules.find((r) => r.type === type);

  it("requires every CI matrix job, and only those", () => {
    const workflow = read(".github/workflows/ci.yml");
    const expected = [];
    for (const os of matrixValues(workflow, "os")) {
      for (const node of matrixValues(workflow, "node")) expected.push(`test (${os}, ${node})`);
    }
    const job = workflow.slice(workflow.indexOf("\n  test:\n"), workflow.indexOf("    steps:"));
    assert.doesNotMatch(job, /^ {4}name:/m, "a job name would change the check names GitHub reports");
    const checks = rule("required_status_checks").parameters.required_status_checks;
    assert.deepEqual(checks.map((c) => c.context).sort(), [...expected].sort());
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
