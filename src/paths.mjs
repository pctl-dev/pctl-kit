import { lstatSync, readdirSync, statSync } from "node:fs";
import { join, sep } from "node:path";

// pctl runs inside repositories written by other people, so every path found in one is untrusted: a link
// may lead anywhere, and on macOS and Linux a file name may contain "\\" or a line break.

const ABSENT = new Set(["ENOENT", "ENOTDIR", "ELOOP"]);

/** Uses "/" between folders. A "\\" inside a name, valid outside Windows, stays part of the name. */
export function toPosix(path) {
  return path.split(sep).join("/");
}

/** Like statSync, following links, but null when the path is missing, unreadable or a link to itself. */
export function statOrNull(path) {
  try {
    return statSync(path);
  } catch {
    return null;
  }
}

/** What is at path itself, without following a link there; null when nothing is. Other errors are thrown. */
export function entryAt(path) {
  try {
    return lstatSync(path);
  } catch (error) {
    if (ABSENT.has(error.code)) return null;
    throw error;
  }
}

/**
 * Lists a folder recursively, as sorted paths relative to it. Links inside it are never followed: they, and
 * anything else that is not a file or a folder, go to `others`. Throws when something cannot be read, so
 * that nobody takes a partial list for the whole.
 */
export function listFiles(dir) {
  const files = [];
  const others = [];
  const walk = (folder, prefix) => {
    for (const name of readdirSync(folder)) {
      const path = join(folder, name);
      const stats = lstatSync(path);
      if (stats.isDirectory()) walk(path, `${prefix}${name}/`);
      else (stats.isFile() ? files : others).push(`${prefix}${name}`);
    }
  };
  walk(dir, "");
  return { files: files.sort(), others: others.sort() };
}

/**
 * Finds what prevents writing a file inside the project: a link (writing through it could change a
 * folder outside the project), a file where a folder is needed, or the opposite. Returns its path
 * relative to root, or null. `path` uses "/" and is relative to root.
 */
export function findObstacle(root, path) {
  const parts = path.split("/");
  if (parts.some((part) => part === "" || part === "." || part === ".." || part.includes(sep))) return path;
  for (let depth = 1; depth <= parts.length; depth += 1) {
    const current = parts.slice(0, depth).join("/");
    const entry = entryAt(join(root, current));
    // Nothing here, so nothing below it either: the rest will be created as real folders.
    if (!entry) return null;
    if (depth === parts.length ? !entry.isFile() : !entry.isDirectory()) return current;
  }
  return null;
}
