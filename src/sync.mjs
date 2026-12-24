import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { readProjectConfig } from "./config.mjs";
import { findObstacle, listProjectFiles, overlaps, statOrNull, staysInProject } from "./paths.mjs";

// .agents/ is the single place where skills and subagents are edited. Each agent that reads
// another folder gets a versioned copy instead of a link: links behave differently on Windows,
// macOS and Linux, and a copy works right after `git clone` with no setup step.
const SOURCE_DIR = ".agents";
const FOLDERS = ["skills", "agents"];
const LEGACY_TARGET_DIRS = [".claude"];

function readNormalized(path) {
  // Compare content, not the line endings chosen by whoever checked the files out.
  return readFileSync(path, "utf8").replace(/\r\n/g, "\n");
}

function compareFolders(root, source, target) {
  const { files: fromSource, outside } = listProjectFiles(root, source);
  const { files: fromTarget } = listProjectFiles(root, target);
  const leaving = outside.map((f) => `link leads outside the project, not copied: ${f === "." ? "the whole folder" : f}`);
  const missing = fromSource.filter((f) => !fromTarget.includes(f)).map((f) => `missing: ${f}`);
  const extra = fromTarget.filter((f) => !fromSource.includes(f)).map((f) => `extra: ${f}`);
  const changed = fromSource
    .filter((f) => fromTarget.includes(f))
    .filter((f) => readNormalized(join(source, f)) !== readNormalized(join(target, f)))
    .map((f) => `differs: ${f}`);
  return [...leaving, ...missing, ...extra, ...changed];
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
    existsSync(target) && !statOrNull(target)?.isDirectory()
      ? [`${label}: is a file, not a folder; rename it before running sync`]
      : compareFolders(root, source, target).map((problem) => `${label}: ${problem}`),
  );
}

/**
 * Adds the .agents/ files to each agent folder without deleting anything, for `init`: the folder may
 * already hold the user's own skills. Files with other content are kept unless force is set; links
 * and anything else in the way are always kept. Returns the paths kept.
 */
export function installAgentCopies(root, { force = false } = {}) {
  const kept = new Set();
  for (const { source, target, label } of folderPairs(root)) {
    for (const file of listProjectFiles(root, source).files) {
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
        copyFileSync(from, to); // content, also when the source is a link
      }
    }
  }
  return [...kept];
}

/**
 * Finds why replacing the copies would delete or write files that are not copies. Returns null, or the path
 * in the way and the reason.
 */
export function findSyncObstacle(root) {
  const pairs = folderPairs(root);
  for (const { source, label } of pairs) {
    const [targetDir, folder] = label.split("/");
    const from = `${SOURCE_DIR}/${folder}`;
    if (lstatSync(join(root, targetDir), { throwIfNoEntry: false })?.isSymbolicLink()) {
      return { path: targetDir, reason: "is a link, and sync would change the folder it leads to" };
    }
    if (!statOrNull(source)?.isDirectory()) return { path: from, reason: "is not a folder" };
    if (!staysInProject(root, source)) return { path: from, reason: "leads outside the project" };
    for (const { target, label: copy } of pairs) {
      // A target that is itself a link is only removed, never followed.
      const targetIsLink = lstatSync(target, { throwIfNoEntry: false })?.isSymbolicLink();
      if (!targetIsLink && overlaps(source, target)) {
        return { path: from, reason: `leads to ${copy}, and sync would delete the only copy` };
      }
    }
  }
  return null;
}

/** Replaces each agent copy with the current content of .agents/. */
export function syncAgentCopies(root) {
  const obstacle = findSyncObstacle(root);
  if (obstacle) throw new Error(`${obstacle.path} ${obstacle.reason}`);
  // Everything is read before anything is deleted: a file that cannot be read must not cost the copies.
  const plans = folderPairs(root).map(({ source, target, label }) => ({
    target,
    label,
    files: listProjectFiles(root, source).files.map((file) => ({
      file,
      data: readFileSync(join(source, file)),
      mode: statSync(join(source, file)).mode,
    })),
  }));
  return plans.map(({ target, label, files }) => {
    rmSync(target, { recursive: true, force: true });
    mkdirSync(target, { recursive: true });
    for (const { file, data, mode } of files) {
      mkdirSync(dirname(join(target, file)), { recursive: true });
      writeFileSync(join(target, file), data, { mode });
    }
    return `copied   ${SOURCE_DIR}/${label.split("/")[1]} -> ${label}`;
  });
}
