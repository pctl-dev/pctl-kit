import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { readProjectConfig } from "./config.mjs";

// .agents/ is the single place where skills and subagents are edited. Each agent that reads
// another folder gets a versioned copy instead of a link: links behave differently on Windows,
// macOS and Linux, and a copy works right after `git clone` with no setup step.
const SOURCE_DIR = ".agents";
const FOLDERS = ["skills", "agents"];
const LEGACY_TARGET_DIRS = [".claude"];

function toPosix(path) {
  return path.split("\\").join("/");
}

function isDirectory(path) {
  return Boolean(statSync(path, { throwIfNoEntry: false })?.isDirectory());
}

function listFiles(dir) {
  if (!isDirectory(dir)) return [];
  return readdirSync(dir, { recursive: true })
    .map((name) => join(dir, name))
    .filter((path) => statSync(path, { throwIfNoEntry: false })?.isFile()) // skips broken links
    .map((path) => toPosix(relative(dir, path)))
    .sort();
}

function readNormalized(path) {
  // Compare content, not the line endings chosen by whoever checked the files out.
  return readFileSync(path, "utf8").replace(/\r\n/g, "\n");
}

function compareFolders(source, target) {
  const fromSource = listFiles(source);
  const fromTarget = listFiles(target);
  const missing = fromSource.filter((f) => !fromTarget.includes(f)).map((f) => `missing: ${f}`);
  const extra = fromTarget.filter((f) => !fromSource.includes(f)).map((f) => `extra: ${f}`);
  const changed = fromSource
    .filter((f) => fromTarget.includes(f))
    .filter((f) => readNormalized(join(source, f)) !== readNormalized(join(target, f)))
    .map((f) => `differs: ${f}`);
  return [...missing, ...extra, ...changed];
}

function resolveTargetDirs(root) {
  const { exists, data } = readProjectConfig(root);
  if (exists && data && Array.isArray(data.agents)) {
    return data.agents.includes("claude-code") ? [".claude"] : [];
  }
  return LEGACY_TARGET_DIRS;
}

function folderPairs(root) {
  return resolveTargetDirs(root).flatMap((targetDir) =>
    FOLDERS.filter((folder) => existsSync(join(root, SOURCE_DIR, folder))).map((folder) => ({
      source: join(root, SOURCE_DIR, folder),
      target: join(root, targetDir, folder),
      label: `${targetDir}/${folder}`,
    })),
  );
}

/** Returns one line per difference between .agents/ and its copies; empty when in sync. */
export function verifyAgentCopies(root) {
  return folderPairs(root).flatMap(({ source, target, label }) =>
    existsSync(target) && !isDirectory(target)
      ? [`${label}: is a file, not a folder; rename it before running sync`]
      : compareFolders(source, target).map((problem) => `${label}: ${problem}`),
  );
}

/**
 * Finds what prevents writing a file inside the project: a link (writing through it could change a
 * folder outside the project), a file where a folder is needed, or the opposite. Returns its path
 * relative to root, or null.
 */
export function findObstacle(root, path) {
  const parts = path.split("/");
  for (let depth = 1; depth <= parts.length; depth += 1) {
    const current = parts.slice(0, depth).join("/");
    const stats = lstatSync(join(root, current), { throwIfNoEntry: false });
    if (!stats) return null;
    const expected = depth === parts.length ? stats.isFile() : stats.isDirectory();
    if (stats.isSymbolicLink() || !expected) return current;
  }
  return null;
}

/**
 * Adds the .agents/ files to each agent folder without deleting anything, for `init`: the folder may
 * already hold the user's own skills. Files with other content are kept unless force is set; links
 * and anything else in the way are always kept. Returns the paths kept.
 */
export function installAgentCopies(root, { force = false } = {}) {
  const kept = new Set();
  for (const { source, target, label } of folderPairs(root)) {
    for (const file of listFiles(source)) {
      const from = join(source, file);
      const to = join(target, file);
      // Reached through a link to .agents/: already up to date.
      if (existsSync(to) && realpathSync(from) === realpathSync(to)) continue;
      const obstacle = findObstacle(root, `${label}/${file}`);
      if (obstacle) {
        kept.add(obstacle);
      } else if (existsSync(to) && !force) {
        if (readNormalized(from) !== readNormalized(to)) kept.add(`${label}/${file}`);
      } else {
        mkdirSync(dirname(to), { recursive: true });
        cpSync(from, to);
      }
    }
  }
  return [...kept];
}

/**
 * Returns the agent folders that are links. Replacing the copies inside one would delete and write files
 * in the folder it leads to, which may be outside the project or be .agents/ itself.
 */
export function linkedAgentDirs(root) {
  return resolveTargetDirs(root).filter((dir) =>
    lstatSync(join(root, dir), { throwIfNoEntry: false })?.isSymbolicLink(),
  );
}

/** Replaces each agent copy with the current content of .agents/. */
export function syncAgentCopies(root) {
  const [linked] = linkedAgentDirs(root);
  if (linked) throw new Error(`${linked} is a link; sync does not write through links`);
  return folderPairs(root).map(({ source, target, label }) => {
    rmSync(target, { recursive: true, force: true });
    cpSync(source, target, { recursive: true });
    return `copied   ${SOURCE_DIR}/${label.split("/")[1]} -> ${label}`;
  });
}
