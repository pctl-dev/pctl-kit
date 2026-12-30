// Installs the package as a user would and runs it: catches a file missing from "files", a broken "bin" and
// anything else that only works inside this repository. No network: the package has no dependencies.
//
// Usage: node scripts/package-smoke.mjs

import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const repository = join(import.meta.dirname, "..");
const work = mkdtempSync(join(tmpdir(), "pctl package ")); // the space is part of the test
// execSync goes through the shell because npm and npx are .cmd files on Windows. No command holds outside input.
const inFolder = (cwd, command) => {
  console.log(`> ${command}`);
  execSync(command, { cwd, stdio: "inherit", timeout: 120_000 });
};

try {
  const project = join(work, "project");
  mkdirSync(project);
  inFolder(repository, `npm pack --silent --pack-destination "${work}"`);
  const [tarball] = readdirSync(work).filter((name) => name.endsWith(".tgz"));
  inFolder(project, "npm init -y --silent");
  inFolder(project, `npm install --offline --no-audit --no-fund "../${tarball}"`);
  const templates = (folder) => readdirSync(join(folder, "templates"), { recursive: true }).filter((name) => !name.endsWith(".DS_Store"));
  assert.deepEqual(templates(join(project, "node_modules", "pctl-kit")).sort(), templates(repository).sort());
  inFolder(project, "npx --no -- pctl-kit --version"); // the name used in every guide
  for (const lang of ["en", "pt-BR"]) {
    mkdirSync(join(project, lang));
    inFolder(project, `npx --no -- pctl init ${lang} --yes --lang ${lang}`);
    inFolder(project, `npx --no -- pctl doctor ${lang}`);
  }
  console.log("ok: the packed file installs and works");
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
