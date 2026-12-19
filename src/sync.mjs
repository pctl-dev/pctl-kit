import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync } from "node:fs";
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

function listFiles(dir) {
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return [];
  return readdirSync(dir, { recursive: true })
    .map((name) => join(dir, name))
    .filter((path) => statSync(path).isFile())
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
    compareFolders(source, target).map((problem) => `${label}: ${problem}`),
  );
}

/** True when a path that must be a folder is a file, or the path of the file is a folder. */
function isBlocked(target, file) {
  const parts = file.split("/");
  const folders = parts.map((_, index) => join(target, ...parts.slice(0, index)));
  const to = join(target, file);
  return (
    folders.some((path) => existsSync(path) && !statSync(path).isDirectory()) ||
    (existsSync(to) && !statSync(to).isFile())
  );
}

/**
 * Adds the .agents/ files to each agent folder without deleting anything, for `init`: the folder may
 * already hold the user's own skills. Files with other content are kept unless force is set, and so
 * is anything of another type in the way (a file where a folder is needed, or the opposite).
 * Returns the paths kept.
 */
export function installAgentCopies(root, { force = false } = {}) {
  const kept = [];
  for (const { source, target, label } of folderPairs(root)) {
    // A folder linked to .agents/ is already up to date.
    if (existsSync(target) && realpathSync(source) === realpathSync(target)) continue;
    for (const file of listFiles(source)) {
      const from = join(source, file);
      const to = join(target, file);
      if (isBlocked(target, file)) {
        kept.push(`${label}/${file}`);
        continue;
      }
      if (existsSync(to) && !force) {
        if (readNormalized(from) !== readNormalized(to)) kept.push(`${label}/${file}`);
        continue;
      }
      mkdirSync(dirname(to), { recursive: true });
      cpSync(from, to);
    }
  }
  return kept;
}

/** Replaces each agent copy with the current content of .agents/. */
export function syncAgentCopies(root) {
  return folderPairs(root).map(({ source, target, label }) => {
    rmSync(target, { recursive: true, force: true });
    cpSync(source, target, { recursive: true });
    return `copied   ${SOURCE_DIR}/${label.split("/")[1]} -> ${label}`;
  });
}
