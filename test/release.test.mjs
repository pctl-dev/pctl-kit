import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { checkChangelog, checkTag } from "../scripts/release-check.mjs";

const ROOT = join(import.meta.dirname, "..");

const VALID = `# Changelog

## [Unreleased]

## [0.1.0] - 2026-12-17

### Added

- First release.

### Upgrade notes

- Nothing to do.

## [0.0.9] - 2026-11-01

### Upgrade notes

- Old notes.
`;

describe("checkTag", () => {
  it("accepts a tag that is v plus the package version", () => {
    assert.equal(checkTag("v0.1.0", "0.1.0").ok, true);
  });

  for (const tag of ["0.1.0", "v0.1.1", "v0.1.0-rc.1", "", undefined]) {
    it(`rejects ${JSON.stringify(tag)} for 0.1.0 with a fix`, () => {
      const result = checkTag(tag, "0.1.0");
      assert.equal(result.ok, false);
      assert.match(result.fix, /v0\.1\.0/);
    });
  }
});

describe("checkChangelog", () => {
  it("accepts an entry with upgrade notes", () => {
    assert.equal(checkChangelog(VALID, "0.1.0").ok, true);
  });

  it("accepts CRLF line endings", () => {
    assert.equal(checkChangelog(VALID.replace(/\n/g, "\r\n"), "0.1.0").ok, true);
  });

  it("rejects a missing entry", () => {
    const result = checkChangelog(VALID, "0.2.0");
    assert.equal(result.ok, false);
    assert.match(result.message, /no entry for 0\.2\.0/);
    assert.ok(result.fix);
  });

  it("rejects an entry without upgrade notes", () => {
    const text = VALID.replace("### Upgrade notes\n\n- Nothing to do.\n", "");
    const result = checkChangelog(text, "0.1.0");
    assert.equal(result.ok, false);
    assert.match(result.message, /Upgrade notes/);
  });

  it("rejects empty upgrade notes", () => {
    const text = VALID.replace("- Nothing to do.\n", "");
    assert.equal(checkChangelog(text, "0.1.0").ok, false);
  });

  it("does not borrow the upgrade notes of another version", () => {
    const text = VALID.replace("### Upgrade notes\n\n- Nothing to do.\n", "");
    assert.equal(checkChangelog(text, "0.1.0").ok, false);
    assert.equal(checkChangelog(text, "0.0.9").ok, true);
  });

  it("does not match a version that only starts with the same digits", () => {
    assert.equal(checkChangelog(VALID.replace("[0.1.0]", "[0.1.00]"), "0.1.0").ok, false);
  });
});

describe("repository release metadata", () => {
  it("has a CHANGELOG.md entry with upgrade notes for the package.json version", () => {
    const { version } = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
    const changelog = readFileSync(join(ROOT, "CHANGELOG.md"), "utf8");
    const result = checkChangelog(changelog, version);
    assert.equal(result.ok, true, `${result.message}\n${result.fix ?? ""}`);
  });
});
