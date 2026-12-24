import { lstatSync, readdirSync, realpathSync, statSync } from "node:fs";
import { isAbsolute, join, relative, sep } from "node:path";

// pctl runs inside repositories written by other people, so every path found in one is untrusted: a link
// may lead anywhere, and on macOS and Linux a file name may contain "\\" or a line break.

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

function realOrNull(path) {
  try {
    return realpathSync(path);
  } catch {
    return null;
  }
}

/** Tells whether path is folder itself or something in it. Both must already be real paths. */
function isInside(folder, path) {
  const way = relative(folder, path);
  return way !== ".." && !way.startsWith(`..${sep}`) && !isAbsolute(way);
}

/** Tells whether path, after following links, exists and stays in the project. */
export function staysInProject(root, path) {
  const real = realOrNull(path);
  return real !== null && isInside(realpathSync(root), real);
}

/** Tells whether two paths, after following links, are the same folder or one holds the other. */
export function overlaps(a, b) {
  const [realA, realB] = [realOrNull(a), realOrNull(b)];
  return realA !== null && realB !== null && (isInside(realA, realB) || isInside(realB, realA));
}

/**
 * Lists the files of a folder of the project, recursively, as paths relative to it. Links are followed only
 * while they stay in the project; `outside` has the ones that lead out of it. Broken links are ignored.
 */
export function listProjectFiles(root, dir) {
  const files = [];
  const outside = [];
  const walk = (folder, prefix, parents) => {
    const real = realOrNull(folder);
    if (real === null || parents.includes(real)) return; // a link to a folder above would never end
    for (const name of readdirSync(folder)) {
      const path = join(folder, name);
      const label = `${prefix}${name}`;
      const stats = statOrNull(path);
      if (!stats) continue;
      if (!staysInProject(root, path)) outside.push(label);
      else if (stats.isDirectory()) walk(path, `${label}/`, [...parents, real]);
      else if (stats.isFile()) files.push(label);
    }
  };
  if (statOrNull(dir)?.isDirectory()) {
    if (staysInProject(root, dir)) walk(dir, "", []);
    else outside.push(".");
  }
  return { files: files.sort(), outside: outside.sort() };
}

/**
 * Finds what prevents writing a file inside the project: a link (writing through it could change a
 * folder outside the project), a file where a folder is needed, or the opposite. Returns its path
 * relative to root, or null. `path` uses "/" and is relative to root.
 */
export function findObstacle(root, path) {
  const parts = path.split("/");
  if (parts.some((part) => part === "" || part === "." || part === ".." || (sep === "\\" && part.includes("\\")))) return path;
  for (let depth = 1; depth <= parts.length; depth += 1) {
    const current = parts.slice(0, depth).join("/");
    const stats = lstatSync(join(root, current), { throwIfNoEntry: false });
    // Nothing here, so nothing below it either: the rest will be created as real folders.
    if (!stats) return null;
    const expected = depth === parts.length ? stats.isFile() : stats.isDirectory();
    if (stats.isSymbolicLink() || !expected) return current;
  }
  return null;
}
