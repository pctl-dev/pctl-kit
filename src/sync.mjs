import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { readProjectConfig } from "./config.mjs";
import { entryAt, findObstacle, listFiles, statOrNull } from "./paths.mjs";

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

/**
 * Lists the files of .agents/<folder>. Links are not followed: one could bring a secret of the project, or a
 * file from outside it, into a copy that is committed. `problems` has each path that cannot be copied.
 */
function readSource(root, folder) {
  for (const path of [SOURCE_DIR, `${SOURCE_DIR}/${folder}`]) {
    const entry = entryAt(join(root, path));
    if (entry?.isSymbolicLink()) return { files: [], problems: [{ path, reason: "is a link" }] };
    if (!entry?.isDirectory()) return { files: [], problems: [{ path, reason: "is not a folder" }] };
  }
  const dir = join(root, SOURCE_DIR, folder);
  const { files, others } = listFiles(dir);
  const problems = others.map((name) => ({
    path: `${SOURCE_DIR}/${folder}/${name}`,
    reason: entryAt(join(dir, name))?.isSymbolicLink() ? "is a link" : "is not a regular file",
  }));
  return { files, problems };
}

function isSameFolder(a, b) {
  try {
    return realpathSync(a) === realpathSync(b);
  } catch {
    return false;
  }
}

function compareCopies(root, { folder, source, target }) {
  if (existsSync(target) && !statOrNull(target)?.isDirectory()) {
    return ["is a file, not a folder; rename it before running sync"];
  }
  const { files, problems } = readSource(root, folder);
  if (problems.length === 0 && isSameFolder(source, target)) return []; // the copy is a link to the source
  const copies = existsSync(target) ? listFiles(target) : { files: [], others: [] };
  // The copies may be reached through a link: here they are only read.
  const isThere = (file) => statOrNull(join(target, file))?.isFile() ?? false;
  const isExpected = (name) => files.some((file) => file === name || file.startsWith(`${name}/`));
  return [
    ...problems.map(({ path, reason }) => `${path} ${reason}, so it is not copied`),
    ...files.filter((file) => !isThere(file)).map((file) => `missing: ${file}`),
    ...copies.files.filter((file) => !files.includes(file)).map((file) => `extra: ${file}`),
    ...copies.others.filter((name) => !isExpected(name)).map((name) => `extra: ${name}`),
    ...files
      .filter((file) => isThere(file) && readNormalized(join(source, file)) !== readNormalized(join(target, file)))
      .map((file) => `differs: ${file}`),
  ];
}

function resolveTargetDirs(root) {
  const { exists, data } = readProjectConfig(root);
  if (exists && data && Array.isArray(data.agents)) {
    return data.agents.includes("claude-code") ? [".claude"] : [];
  }
  return LEGACY_TARGET_DIRS;
}

function folderPairs(root) {
  const sourceDir = entryAt(join(root, SOURCE_DIR));
  if (!sourceDir) return [];
  return resolveTargetDirs(root).flatMap((targetDir) =>
    FOLDERS.filter((folder) => !sourceDir.isDirectory() || entryAt(join(root, SOURCE_DIR, folder))).map((folder) => ({
      targetDir,
      folder,
      source: join(root, SOURCE_DIR, folder),
      target: join(root, targetDir, folder),
      label: `${targetDir}/${folder}`,
    })),
  );
}

/** Returns one line per difference between .agents/ and its copies; empty when in sync. */
export function verifyAgentCopies(root) {
  return folderPairs(root).flatMap((pair) => {
    try {
      return compareCopies(root, pair).map((problem) => `${pair.label}: ${problem}`);
    } catch (error) {
      return [`${pair.label}: cannot be checked: ${error.message}`];
    }
  });
}

/**
 * Adds the .agents/ files to each agent folder without deleting anything, for `init`: the folder may
 * already hold the user's own skills. Files with other content are kept unless force is set; links
 * and anything else in the way are always kept. Returns the paths kept.
 */
export function installAgentCopies(root, { force = false } = {}) {
  const kept = new Set();
  for (const { folder, source, target, label } of folderPairs(root)) {
    for (const file of readSource(root, folder).files) {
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
        copyFileSync(from, to);
      }
    }
  }
  return [...kept];
}

/**
 * Finds why the copies cannot be replaced without losing or changing something that is not a copy. Returns
 * null, or the path in the way and the reason.
 */
export function findSyncObstacle(root) {
  for (const { targetDir, folder } of folderPairs(root)) {
    if (entryAt(join(root, targetDir))?.isSymbolicLink()) {
      return { path: targetDir, reason: "is a link, and sync would change the folder it leads to" };
    }
    const [problem] = readSource(root, folder).problems;
    if (problem) return problem;
  }
  return null;
}

/** Replaces each agent copy with the current content of .agents/. */
export function syncAgentCopies(root) {
  const obstacle = findSyncObstacle(root);
  if (obstacle) throw new Error(`${obstacle.path} ${obstacle.reason}`);
  // Everything is read before anything is deleted: a file that cannot be read must not cost the copies.
  const plans = folderPairs(root).map(({ folder, source, target, label }) => ({
    folder,
    target,
    label,
    files: readSource(root, folder).files.map((file) => ({
      file,
      data: readFileSync(join(source, file)),
      mode: statSync(join(source, file)).mode,
    })),
  }));
  return plans.map(({ folder, target, label, files }) => {
    rmSync(target, { recursive: true, force: true }); // a target that is a link is removed, not followed
    mkdirSync(target, { recursive: true });
    for (const { file, data, mode } of files) {
      mkdirSync(dirname(join(target, file)), { recursive: true });
      writeFileSync(join(target, file), data, { mode });
    }
    return `copied   ${SOURCE_DIR}/${folder} -> ${label}`;
  });
}
