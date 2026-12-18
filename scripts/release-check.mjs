// Release checks run by .github/workflows/release.yml before publishing, and by the tests.
// Built-ins only, no network: it reads package.json and CHANGELOG.md and compares them with a tag.
//
// Usage: node scripts/release-check.mjs <tag>     (for example: v0.1.0)

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const UPGRADE_NOTES = "### Upgrade notes";

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** The tag that releases `version` must be exactly `v<version>`. */
export function checkTag(tag, version) {
  const expected = `v${version}`;
  if (tag === expected) {
    return { ok: true, message: `Tag ${tag} matches package.json version ${version}` };
  }
  return {
    ok: false,
    message: `Tag ${JSON.stringify(tag ?? "")} does not match package.json version ${version}`,
    fix: `Tag the release commit as ${expected}, or set "version" in package.json to the tag without the leading v.`,
  };
}

/**
 * CHANGELOG.md must have a `## [<version>] - YYYY-MM-DD` entry whose own section contains a
 * non-empty "### Upgrade notes" subsection: what changes for repositories that installed the harness.
 */
export function checkChangelog(text, version) {
  const lines = String(text).replace(/\r\n/g, "\n").split("\n");
  const heading = new RegExp(`^## \\[${escapeRegExp(version)}\\] - \\d{4}-\\d{2}-\\d{2}( \\[YANKED\\])?$`);
  const start = lines.findIndex((line) => heading.test(line));
  if (start === -1) {
    return {
      ok: false,
      message: `CHANGELOG.md has no entry for ${version}`,
      fix: `Add "## [${version}] - YYYY-MM-DD" to CHANGELOG.md with a "${UPGRADE_NOTES}" subsection.`,
    };
  }
  const nextRelease = lines.findIndex((line, i) => i > start && line.startsWith("## "));
  const section = lines.slice(start + 1, nextRelease === -1 ? lines.length : nextRelease);
  const notesAt = section.findIndex((line) => line.trim() === UPGRADE_NOTES);
  const nextSubsection = section.findIndex((line, i) => i > notesAt && line.startsWith("### "));
  const notes = notesAt === -1 ? [] : section.slice(notesAt + 1, nextSubsection === -1 ? section.length : nextSubsection);
  if (!notes.some((line) => line.trim() !== "")) {
    return {
      ok: false,
      message: `CHANGELOG.md entry for ${version} has no "${UPGRADE_NOTES}" text`,
      fix: `Under "## [${version}]", add "${UPGRADE_NOTES}" saying what repositories that installed the harness must do (or "None.").`,
    };
  }
  return { ok: true, message: `CHANGELOG.md has upgrade notes for ${version}` };
}

function main(argv) {
  const root = join(import.meta.dirname, "..");
  const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const changelog = readFileSync(join(root, "CHANGELOG.md"), "utf8");
  const results = [checkTag(argv[0], version), checkChangelog(changelog, version)];
  for (const result of results) {
    console.log(result.ok ? `  ok    ${result.message}` : `  FAIL  ${result.message}\n        fix: ${result.fix}`);
  }
  return results.every((result) => result.ok) ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
