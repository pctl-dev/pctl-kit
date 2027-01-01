import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  buildLocalConfig,
  buildProjectConfig,
  isBundledLanguage,
  readProjectConfig,
  resolveAgents,
  resolveBundledLocale,
  validateProjectConfig,
} from "./config.mjs";
import { detectProject, detectProjectLanguage } from "./detect.mjs";
import { MANIFEST_PATH, manifestEntry, readKitVersion, readManifest, writeManifest } from "./manifest.mjs";
import { entryAt, findObstacle } from "./paths.mjs";
import { installAgentCopies } from "./sync.mjs";
import { listTemplates, renderTemplate } from "./templates.mjs";

// A file that only the kit creates: where it exists, the harness was installed before.
const KIT_FILE = ".agents/skills/adapt-harness/SKILL.md";

function writeJsonIfAllowed(root, filename, data, { force, created, skipped }) {
  const destination = join(root, filename);
  if (findObstacle(root, filename) || (existsSync(destination) && !force)) {
    skipped.push(filename);
    return;
  }
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  created.push(filename);
}

/**
 * Records in the manifest the files that init wrote. Entries of other files stay as they are, and so does
 * kitVersion: adding what was missing does not bring the rest to this version; force does.
 */
function recordFiles(root, files, { force, locale, installedBefore, created, skipped }) {
  const obstacle = findObstacle(root, MANIFEST_PATH);
  if (obstacle) {
    skipped.push(obstacle);
    return;
  }
  const { state, data } = readManifest(root);
  // Installed by a version without a manifest. A new one would list only what was missing and look complete;
  // without it, doctor says how to record every file.
  if (state === "missing" && installedBefore && !force) return;
  const unchanged = state === "ok" && Object.keys(files).length === 0;
  if (!force && (unchanged || (state !== "ok" && state !== "missing"))) {
    skipped.push(MANIFEST_PATH);
    return;
  }
  const isNew = force || state === "missing";
  writeManifest(root, {
    kitVersion: isNew ? readKitVersion() : data.kitVersion,
    locale: isNew ? locale : data.locale,
    files: { ...data?.files, ...files },
  });
  if (isNew) created.push(MANIFEST_PATH);
}

/**
 * Copies the core and localized harness into a project. Existing files are kept unless force
 * is set, so running init twice, or onboarding onto a repo with pctl.json, is safe. Links are kept
 * even with force.
 */
export function initProject(root, options = {}) {
  const {
    force = false,
    language,
    agents: explicitAgents,
    preferences,
    environment,
    personalCommunicationLanguage,
  } = options;

  const existing = !force ? readProjectConfig(root) : { exists: false, data: null, error: null };
  const detected = detectProject(root);
  const detectedLanguage = detectProjectLanguage(root);

  const reuseExisting =
    existing.exists && existing.data !== null && validateProjectConfig(existing.data).ok;
  const agents = resolveAgents({
    existingAgents: reuseExisting ? existing.data.agents : undefined,
    explicitAgents,
    detectedAgents: detected.agents,
  });

  const defaultProjectLang = detectedLanguage ?? "en";
  const config = reuseExisting
    ? buildProjectConfig({
        language: existing.data.language,
        agents,
        preferences: existing.data.preferences,
      })
    : buildProjectConfig({
        language: {
          communication: language?.communication ?? language?.docs ?? defaultProjectLang,
          docs: language?.docs ?? language?.communication ?? defaultProjectLang,
          code: language?.code ?? "en",
        },
        agents,
        preferences,
      });

  const localConfig = buildLocalConfig({
    environment: environment ?? { os: "linux", shell: "unknown" },
    communicationLanguage: personalCommunicationLanguage,
  });

  const bundledLocale = resolveBundledLocale(config.language.docs);
  const needsAgentLocalization = !isBundledLanguage(config.language.docs);
  const installedBefore = ["pctl.json", KIT_FILE].some((path) => entryAt(join(root, path)));

  const created = [];
  const skipped = [];
  const recorded = {};

  for (const template of listTemplates({ locale: bundledLocale, agents })) {
    const { name, mode } = template;
    const destination = join(root, name);
    // Never write through a link: the repository may come from someone else and lead anywhere.
    const obstacle = findObstacle(root, name);
    if (obstacle) {
      skipped.push(obstacle);
      continue;
    }
    if (existsSync(destination) && !force) {
      skipped.push(name);
      continue;
    }
    mkdirSync(dirname(destination), { recursive: true });
    const content = renderTemplate(template, config, bundledLocale);
    writeFileSync(destination, content);
    recorded[name] = manifestEntry(mode, content);
    created.push(name);
  }

  writeJsonIfAllowed(root, "pctl.json", config, { force, created, skipped });
  writeJsonIfAllowed(root, "pctl.local.json", localConfig, { force, created, skipped });
  const copies = installAgentCopies(root, { force });
  skipped.push(...copies.kept);
  for (const { path, content } of copies.written) recorded[path] = manifestEntry("copy", content);
  // Last: after an interruption, a file without an entry counts as the user's, which is the safe side.
  recordFiles(root, recorded, { force, locale: bundledLocale, installedBefore, created, skipped });

  return {
    created,
    skipped: [...new Set(skipped)],
    detected: { ...detected, language: detectedLanguage },
    config,
    localConfig,
    bundledLocale,
    needsAgentLocalization,
  };
}
