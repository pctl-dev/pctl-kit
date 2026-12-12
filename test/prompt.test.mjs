import assert from "node:assert/strict";
import { PassThrough } from "node:stream";
import { describe, it } from "node:test";
import { runInitWizard } from "../src/prompt.mjs";

function runWithAnswers(opts, lines) {
  const input = new PassThrough();
  const output = new PassThrough();
  let printed = "";
  output.on("data", (chunk) => {
    printed += chunk.toString("utf8");
  });
  const promise = runInitWizard({ ...opts, input, output });
  input.end(`${lines.join("\n")}\n`);
  return promise.then((result) => ({ result, printed }));
}

describe("runInitWizard", () => {
  const baseDefaults = {
    communication: "pt-BR",
    docs: "pt-BR",
    code: "en",
    agents: ["claude-code", "antigravity"],
    noEmojis: false,
    notes: [],
    environment: { os: "windows", shell: "powershell", locale: "pt-BR" },
  };

  it("accepts all detected defaults when pressing Enter on every prompt", async () => {
    const { result } = await runWithAnswers({ locale: "pt-BR", defaults: baseDefaults }, [
      "",
      "",
      "",
      "",
      "",
      "",
    ]);
    assert.deepEqual(result.language, { communication: "pt-BR", docs: "pt-BR", code: "en" });
    assert.deepEqual(result.agents, ["claude-code", "antigravity"]);
    assert.equal(result.preferences.noEmojis, false);
    assert.equal(result.personalCommunicationLanguage, undefined);
  });

  it("captures custom answers including noEmojis and project note", async () => {
    const { result } = await runWithAnswers({ locale: "en", defaults: baseDefaults }, [
      "es-MX",
      "en",
      "claude-code",
      "y",
      "Use concise academic prose",
      "pt-BR",
    ]);
    assert.deepEqual(result.language, { communication: "es-MX", docs: "es-MX", code: "en" });
    assert.deepEqual(result.agents, ["claude-code"]);
    assert.equal(result.preferences.noEmojis, true);
    assert.deepEqual(result.preferences.notes, ["Use concise academic prose"]);
    assert.equal(result.personalCommunicationLanguage, "pt-BR");
  });

  it("skips project questions (Q1-Q4) during team onboarding when pctto.json already exists", async () => {
    const existing = {
      schemaVersion: 1,
      language: { communication: "en", docs: "en", code: "en" },
      agents: ["claude-code"],
      preferences: { tone: "direct", noEmojis: true, notes: [] },
    };
    const { result, printed } = await runWithAnswers(
      {
        locale: "pt-BR",
        defaults: {
          ...baseDefaults,
          communication: "en",
          docs: "en",
          environment: { os: "windows", shell: "powershell", locale: "pt-BR" },
        },
        existingProjectConfig: existing,
      },
      ["pt-BR"],
    );
    assert.deepEqual(result.language, existing.language);
    assert.deepEqual(result.agents, ["claude-code"]);
    assert.equal(result.personalCommunicationLanguage, "pt-BR");
    assert.match(printed, /pctto\.json/);
  });

  it("does not crash when existingProjectConfig has non-array preferences.notes", async () => {
    const { result } = await runWithAnswers(
      {
        locale: "en",
        defaults: baseDefaults,
        existingProjectConfig: {
          language: { communication: "en", docs: "en", code: "en" },
          agents: ["claude-code"],
          preferences: { notes: 123 },
        },
      },
      [""],
    );
    assert.deepEqual(result.preferences.notes, []);
  });
});
