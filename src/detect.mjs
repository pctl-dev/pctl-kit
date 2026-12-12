import { closeSync, existsSync, openSync, readdirSync, readSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { normalizeLanguageTag } from "./config.mjs";

// Only the project root is inspected: manifests deeper in the tree usually belong to
// sub-projects, and a monorepo is better served by running pctto in each package.
const STACK_MARKERS = [
  { id: "node", files: ["package.json"] },
  { id: "dotnet", extensions: [".csproj", ".sln", ".slnx", ".fsproj"] },
  { id: "python", files: ["pyproject.toml", "requirements.txt", "setup.py"] },
  { id: "go", files: ["go.mod"] },
  { id: "rust", files: ["Cargo.toml"] },
  { id: "flutter", files: ["pubspec.yaml"] },
  { id: "java", files: ["pom.xml", "build.gradle", "build.gradle.kts"] },
  { id: "containers", files: ["compose.yaml", "compose.yml", "docker-compose.yml", "Dockerfile"] },
];

const AGENT_MARKERS = [
  { id: "claude-code", paths: [".claude", "CLAUDE.md"] },
  { id: "codex", paths: [".codex"] },
  { id: "antigravity", paths: [".agent", "GEMINI.md", ".gemini"] },
  { id: "cursor", paths: [".cursor", ".cursorrules"] },
  { id: "copilot", paths: [".github/copilot-instructions.md"] },
];

const PT_STOPWORDS = new Set([
  "para", "com", "não", "nao", "uma", "como", "você", "voce", "projeto",
  "instalação", "instalacao", "configuração", "configuracao", "também", "tambem",
  "pelo", "pela", "dos", "das", "mais", "sobre", "este", "esta", "são", "sao",
  "está", "esta", "ser", "pode", "entre", "após", "apos", "equipe", "ferramenta",
  "documentação", "documentacao", "segurança", "seguranca", "ambiente", "uso",
  "exemplos", "regras", "tarefa", "tarefas", "decisões", "decisoes", "ajuda",
]);

const EN_STOPWORDS = new Set([
  "the", "and", "for", "with", "this", "that", "from", "your", "project",
  "install", "usage", "configuration", "about", "into", "will", "should",
  "can", "are", "not", "how", "team", "every", "helps", "checks", "tests",
  "repository", "rules", "guide", "tasks", "decisions", "setup",
]);

const PT_DIACRITIC_RE = /[ãõçáéíóúâêôà]/;
const PROSE_BYTE_BUDGET = 4096;
const RAW_READ_CAP = 65536;

function matchesStack(marker, rootEntries) {
  const byName = (marker.files ?? []).some((file) => rootEntries.includes(file));
  const byExtension = (marker.extensions ?? []).some((ext) =>
    rootEntries.some((entry) => entry.endsWith(ext)),
  );
  return byName || byExtension;
}

/**
 * Lists the stacks and agents a project already uses.
 * Example: detectProject("/repo") -> { stacks: ["node"], agents: ["claude-code"] }
 */
export function detectProject(root) {
  const rootEntries = existsSync(root) ? readdirSync(root) : [];
  const stacks = STACK_MARKERS.filter((marker) => matchesStack(marker, rootEntries)).map((m) => m.id);
  const agents = AGENT_MARKERS.filter((marker) =>
    marker.paths.some((path) => existsSync(join(root, path))),
  ).map((m) => m.id);
  return { stacks, agents };
}

function readCappedUtf8(path, maxBytes) {
  if (!existsSync(path)) return "";
  let fd;
  try {
    if (!statSync(path).isFile()) return "";
    fd = openSync(path, "r");
    const buf = Buffer.allocUnsafe(maxBytes);
    const bytesRead = readSync(fd, buf, 0, maxBytes, 0);
    return buf.subarray(0, bytesRead).toString("utf8");
  } catch {
    return "";
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}

function stripNonProse(text) {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/~~~[\s\S]*?~~~/g, " ")
    .replace(/```[\s\S]*$/g, " ")
    .replace(/~~~[\s\S]*$/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/https?:\/\/\S+/gi, " ");
}

function collectProjectProse(root) {
  const chunks = [];
  let remaining = PROSE_BYTE_BUDGET;
  const pushCleanProse = (raw) => {
    if (!raw || remaining <= 0) return;
    const cleaned = stripNonProse(raw).trim();
    if (!cleaned) return;
    const slice = cleaned.slice(0, remaining);
    chunks.push(slice);
    remaining -= slice.length;
  };

  for (const name of ["README.md", "CONTRIBUTING.md", "PROGRESS.md", "AGENTS.md"]) {
    pushCleanProse(readCappedUtf8(join(root, name), RAW_READ_CAP));
  }

  const pkgText = readCappedUtf8(join(root, "package.json"), RAW_READ_CAP);
  if (pkgText) {
    try {
      const pkg = JSON.parse(pkgText);
      if (typeof pkg.description === "string") pushCleanProse(pkg.description);
    } catch {
      // Ignore invalid package.json during heuristic detection.
    }
  }

  const docsDir = join(root, "docs");
  if (remaining > 0 && existsSync(docsDir)) {
    try {
      const entries = readdirSync(docsDir).filter((name) => name.toLowerCase().endsWith(".md")).sort();
      for (const name of entries) {
        if (remaining <= 0) break;
        pushCleanProse(readCappedUtf8(join(docsDir, name), RAW_READ_CAP));
      }
    } catch {
      // Ignore unreadable docs folder.
    }
  }

  return chunks.join("\n");
}

/**
 * Infers the primary human language of a repository from safe prose files (no secrets).
 * Returns "pt-BR", "en", or null when empty or ambiguous.
 */
export function detectProjectLanguage(root) {
  if (!existsSync(root)) return null;

  const html = readCappedUtf8(join(root, "index.html"), 1024);
  if (html) {
    const match = html.match(/<html[^>]*\blang=["']([^"']+)["']/i);
    if (match) {
      const tag = normalizeLanguageTag(match[1]);
      if (tag === "pt" || tag.startsWith("pt-")) return "pt-BR";
      if (tag === "en") return "en";
    }
  }

  const prose = collectProjectProse(root);
  const tokens = prose.toLowerCase().match(/[\p{L}]+/gu) ?? [];
  if (tokens.length === 0) return null;

  let ptScore = 0;
  let enScore = 0;
  for (const token of tokens) {
    if (PT_STOPWORDS.has(token)) ptScore += 2;
    else if (PT_DIACRITIC_RE.test(token)) ptScore += 1;
    if (EN_STOPWORDS.has(token)) enScore += 2;
  }

  if (ptScore >= 2 && ptScore > enScore) return "pt-BR";
  if (enScore >= 2 && enScore > ptScore) return "en";
  return null;
}

function detectOs(platform) {
  if (platform === "win32") return "windows";
  if (platform === "darwin") return "macos";
  return "linux";
}

function detectShell(platform, env) {
  const shellPath = env?.SHELL ?? "";
  if (shellPath) {
    const name = basename(shellPath).toLowerCase().replace(/\.exe$/, "");
    if (name === "pwsh" || name === "powershell") return "powershell";
    if (["bash", "zsh", "fish", "cmd"].includes(name)) return name;
  }
  if (platform === "win32") {
    if (env?.PSModulePath) return "powershell";
    if ((env?.ComSpec ?? "").toLowerCase().includes("cmd")) return "cmd";
  }
  return "unknown";
}

/**
 * Detects host OS, shell, and normalized locale for pctto.local.json and CLI fallback.
 */
export function detectEnvironment({
  platform = process.platform,
  env = process.env,
  intlLocale,
} = {}) {
  const rawLocale =
    env?.LC_ALL ||
    env?.LANG ||
    intlLocale ||
    Intl.DateTimeFormat().resolvedOptions().locale ||
    "en";
  return {
    os: detectOs(platform),
    shell: detectShell(platform, env),
    locale: normalizeLanguageTag(rawLocale),
  };
}
