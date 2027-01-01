import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { BUNDLED_LOCALES } from "./config.mjs";
import { entryAt, findObstacle } from "./paths.mjs";

// The install manifest records what the kit wrote, so that an update can tell a file of the kit from a file of
// the user (ADR 0003). It is committed with the project, which may come from someone else: a path read from it
// must still go through findObstacle before anything is written or deleted there.
export const MANIFEST_PATH = ".pctl/manifest.json";
const SCHEMA_VERSION = 1;
const SHA256 = /^[0-9a-f]{64}$/;

export function readKitVersion() {
  return JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
}

/**
 * SHA-256 of a text or of bytes, with CRLF taken as LF: a Windows checkout is not an edit. Works on bytes, because
 * decoding would give the same hash to different files that are not valid UTF-8.
 */
export function hashText(content) {
  const bytes = Buffer.from(content).toString("latin1").replace(/\r\n/g, "\n");
  return createHash("sha256").update(bytes, "latin1").digest("hex");
}

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isHash = (value) => typeof value === "string" && SHA256.test(value);
// null: the file was adopted as edited, so no content of it counts as the kit's (ADR 0010).
const hasFileHash = (entry) => entry.sha256 === null || isHash(entry.sha256);

const VALID_ENTRY = {
  owned: hasFileHash,
  copy: hasFileHash,
  "managed-blocks": (entry) => isObject(entry.blocks) && Object.values(entry.blocks).every(isHash),
  seed: () => true,
};

function findProblem(data) {
  if (typeof data.kitVersion !== "string" || !/^\d+\.\d+\.\d+/.test(data.kitVersion)) return "kitVersion must be a version";
  if (!BUNDLED_LOCALES.includes(data.locale)) return `locale must be one of: ${BUNDLED_LOCALES.join(", ")}`;
  if (!isObject(data.files)) return "files must be an object";
  for (const [path, entry] of Object.entries(data.files)) {
    if (path.split("/").some((part) => ["", ".", ".."].includes(part))) return `${path} is not a path inside the project`;
    if (!isObject(entry) || !Object.hasOwn(VALID_ENTRY, entry.mode) || !VALID_ENTRY[entry.mode](entry)) {
      return `the entry of ${path} is not valid`;
    }
  }
  return null;
}

/**
 * Reads the manifest of a project: { state, data, reason }. `state` is "ok", "missing", "invalid" or "newer"
 * (written by a kit with another format); only "ok" has data. Never throws because of what the file holds.
 */
export function readManifest(root) {
  const invalid = (reason) => ({ state: "invalid", data: null, reason });
  let data;
  try {
    const obstacle = findObstacle(root, MANIFEST_PATH);
    if (obstacle) return invalid(`${obstacle} is a link, or not the kind of file or folder expected`);
    if (!entryAt(join(root, MANIFEST_PATH))) return { state: "missing", data: null, reason: null };
    data = JSON.parse(readFileSync(join(root, MANIFEST_PATH), "utf8").replace(/^\uFEFF/, ""));
  } catch (error) {
    return invalid(error.message);
  }
  if (!isObject(data) || !Number.isInteger(data.schemaVersion) || data.schemaVersion < 1) {
    return invalid("schemaVersion must be a whole number from 1");
  }
  if (data.schemaVersion > SCHEMA_VERSION) return { state: "newer", data: null, reason: `schemaVersion ${data.schemaVersion}` };
  const problem = findProblem(data);
  return problem ? invalid(problem) : { state: "ok", data, reason: null };
}

/** What the manifest records about a file, from the content just written. Blocks are recorded with their markers (T-0016). */
export function manifestEntry(mode, content) {
  if (mode === "seed") return { mode };
  if (mode === "managed-blocks") return { mode, blocks: {} };
  return { mode, sha256: hashText(content) };
}

/**
 * Writes the manifest, with the files in a fixed order so that it changes little between versions. The new content
 * goes to a temporary file first: an interruption never leaves half a manifest. The caller checks findObstacle.
 */
export function writeManifest(root, { kitVersion, locale, files }) {
  const destination = join(root, MANIFEST_PATH);
  const sorted = Object.fromEntries(Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1)));
  const text = `${JSON.stringify({ schemaVersion: SCHEMA_VERSION, kitVersion, locale, files: sorted }, null, 2)}\n`;
  mkdirSync(dirname(destination), { recursive: true });
  const temporary = `${destination}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, text, { encoding: "utf8", flag: "wx" });
    renameSync(temporary, destination);
  } finally {
    rmSync(temporary, { force: true });
  }
}
