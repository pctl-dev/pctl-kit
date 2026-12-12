import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import { detectEnvironment, detectProjectLanguage } from "../src/detect.mjs";

let root;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "pctto-detect-"));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("detectProjectLanguage", () => {
  it("returns null for an empty repository", () => {
    assert.equal(detectProjectLanguage(root), null);
  });

  it("detects pt-BR from Portuguese README prose even with long English code blocks and URLs", () => {
    const readme = [
      "# Meu Projeto",
      "",
      "Este projeto ajuda a configurar o ambiente de desenvolvimento para sua equipe com segurança.",
      "Consulte https://example.com/the/and/for/with/this/from/your/project/install/usage",
      "",
      "```js",
      "// This function returns the configuration for the project and installs with defaults",
      "export function installProjectFromConfig(theConfig) { return theConfig; }",
      "```",
    ].join("\n");
    writeFileSync(join(root, "README.md"), readme);
    assert.equal(detectProjectLanguage(root), "pt-BR");
  });

  it("detects en from English README and docs", () => {
    writeFileSync(
      join(root, "README.md"),
      "# Tool\n\nThis project helps your team configure checks and tests for every repository.\n",
    );
    assert.equal(detectProjectLanguage(root), "en");
  });

  it("detects language from index.html lang attribute when no README exists", () => {
    writeFileSync(join(root, "index.html"), '<!doctype html><html lang="pt-BR"><body></body></html>');
    assert.equal(detectProjectLanguage(root), "pt-BR");
  });

  it("ignores .env files and reads package.json description and top-level docs/*.md", () => {
    writeFileSync(join(root, ".env"), "SECRET=this and for with the project\n");
    mkdirSync(join(root, "docs"));
    writeFileSync(
      join(root, "docs", "visao.md"),
      "Documentação sobre como usar esta ferramenta no projeto com exemplos.",
    );
    assert.equal(detectProjectLanguage(root), "pt-BR");
  });

  it("detects pt-BR when README has a >4 KB English fenced code block before Portuguese prose", () => {
    const bigCodeBlock = [
      "```js",
      "// The configuration for this project helps your team run checks and tests",
      ...Array.from(
        { length: 90 },
        (_, i) => `export const value_${i} = "this and for with your project install usage";`,
      ),
      "```",
    ].join("\n");
    const readme = `# Meu Projeto\n\n${bigCodeBlock}\n\nEsta ferramenta ajuda sua equipe a configurar o ambiente de desenvolvimento com segurança.\n`;
    writeFileSync(join(root, "README.md"), readme);
    assert.equal(detectProjectLanguage(root), "pt-BR");
  });

  it("reads description from a package.json larger than 2048 bytes", () => {
    const scripts = Object.fromEntries(
      Array.from({ length: 60 }, (_, i) => [`script_${i}`, `node ./scripts/step-${i}.mjs --flag-value-${i}`]),
    );
    const pkg = { name: "meu-app", scripts, description: "Ferramenta para configuração segura de projetos da equipe." };
    const raw = JSON.stringify(pkg, null, 2);
    assert.ok(raw.length > 2048);
    writeFileSync(join(root, "package.json"), raw);
    assert.equal(detectProjectLanguage(root), "pt-BR");
  });
});

describe("detectEnvironment", () => {
  it("maps Windows + PowerShell + POSIX pt_BR locale", () => {
    const env = detectEnvironment({
      platform: "win32",
      env: { PSModulePath: "C:\\Modules", LANG: "pt_BR.UTF-8" },
      intlLocale: "en-US",
    });
    assert.deepEqual(env, { os: "windows", shell: "powershell", locale: "pt-BR" });
  });

  it("maps macOS + zsh + LC_ALL en_US.UTF-8", () => {
    const env = detectEnvironment({
      platform: "darwin",
      env: { SHELL: "/bin/zsh", LC_ALL: "en_US.UTF-8" },
      intlLocale: "pt-BR",
    });
    assert.deepEqual(env, { os: "macos", shell: "zsh", locale: "en" });
  });

  it("maps Linux + bash and falls back to intlLocale when env locale vars are absent", () => {
    const env = detectEnvironment({
      platform: "linux",
      env: { SHELL: "/usr/bin/bash" },
      intlLocale: "es-MX",
    });
    assert.deepEqual(env, { os: "linux", shell: "bash", locale: "es-MX" });
  });
});
