import assert from "node:assert/strict";
import { it } from "node:test";

// Throwaway: fails on purpose to check that the ruleset blocks the merge (T-0008). Never merge.
it("fails on purpose (T-0008)", () => assert.fail("expected failure"));
