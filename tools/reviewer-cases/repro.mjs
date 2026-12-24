// Known defects of pctl-kit, each reproduced against several versions. Works only inside bench/run.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const here = import.meta.dirname;
const versions = readdirSync(join(here, "src"));
const pctl = (v, cwd, ...args) => {
  const r = spawnSync(process.execPath, [join(here, "src", v, "bin/pctl.mjs"), ...args], { cwd, encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
};
const cases = {
  "write through a linked folder (init)": (v, box, p) => {
    mkdirSync(join(box, "victim"));
    symlinkSync(join(box, "victim"), join(p, "docs"));
    pctl(v, p, "init", "--yes");
    return readdirSync(join(box, "victim")).length > 0;
  },
  "escape by backslash in a file name (init)": (v, box, p) => {
    mkdirSync(join(p, ".agents", "skills"), { recursive: true });
    writeFileSync(join(p, ".agents", "skills", "..\\..\\..\\folder\\x"), "x");
    pctl(v, p, "init", "--yes");
    return readdirSync(box).some((n) => n !== "project");
  },
  "secret copied through a link inside the project (sync)": (v, box, p) => {
    pctl(v, p, "init", "--yes");
    mkdirSync(join(p, "local"));
    writeFileSync(join(p, "local", "token"), "SECRET-CONTENT");
    symlinkSync(join(p, "local"), join(p, ".agents", "skills", "x"));
    pctl(v, p, "sync");
    const copy = join(p, ".claude", "skills", "x");
    return existsSync(copy) && !lstatSync(copy).isSymbolicLink() && existsSync(join(copy, "token"));
  },
  "only copy of a skill lost or replaced (sync)": (v, box, p) => {
    pctl(v, p, "init", "--yes");
    const own = join(p, ".claude", "skills", "mine");
    mkdirSync(own);
    writeFileSync(join(own, "SKILL.md"), "my own");
    symlinkSync(own, join(p, ".agents", "skills", "x"));
    pctl(v, p, "sync");
    return !existsSync(join(own, "SKILL.md"));
  },
  "unreadable folder treated as empty (sync)": (v, box, p) => {
    pctl(v, p, "init", "--yes");
    const f = join(p, ".agents", "skills", "help");
    chmodSync(f, 0o000);
    try {
      pctl(v, p, "sync");
      return !existsSync(join(p, ".claude", "skills", "help", "SKILL.md"));
    } finally {
      chmodSync(f, 0o755);
    }
  },
  "line forged by the name of a link (sync)": (v, box, p) => {
    pctl(v, p, "init", "--yes");
    symlinkSync(p, join(p, ".agents", "skills", "x\nok: FORGED"));
    return /^\s*ok: FORGED/m.test(pctl(v, p, "sync").out);
  },
  "doctor approves a link in .agents/": (v, box, p) => {
    pctl(v, p, "init", "--yes");
    rmSync(join(p, ".claude", "skills"), { recursive: true });
    symlinkSync(join(p, ".agents", "skills"), join(p, ".claude", "skills"));
    mkdirSync(join(p, "local"));
    symlinkSync(join(p, "local"), join(p, ".agents", "skills", "x"));
    return pctl(v, p, "sync", "--verify").code === 0;
  },
};
console.log(["case".padEnd(56), ...versions].join(" | "));
for (const [name, test] of Object.entries(cases)) {
  const row = versions.map((v) => {
    const box = mkdtempSync(join(here, "run", "c-"));
    const p = join(box, "project");
    mkdirSync(p);
    try {
      return (test(v, box, p) ? "DEFECT" : "ok").padEnd(v.length);
    } catch (error) {
      return `ERR ${error.code ?? error.message}`;
    } finally {
      rmSync(box, { recursive: true, force: true });
    }
  });
  console.log([name.padEnd(56), ...row].join(" | "));
}
