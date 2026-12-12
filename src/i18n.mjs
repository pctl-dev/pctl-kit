import { readLocalConfig, readProjectConfig, resolveBundledLocale } from "./config.mjs";

export const MESSAGES = {
  en: {
    "init.created": "created  {file}",
    "init.kept": "kept     {file} (exists; use --force to overwrite)",
    "init.stacks": "Stacks: {stacks}",
    "init.noneDetected": "none detected",
    "init.next": "Next: open your agent and ask it to run the `adapt-harness` skill.",
    "init.lost": "Lost at any point? Ask your agent for `help`.",
    "init.localizeFallbackNote":
      "Note: `{lang}` is not a bundled locale yet; `adapt-harness` will localize the project docs on first run.",
    "init.invalidExistingConfig":
      "Warning: existing pctto.json is invalid ({reason}); keeping it untouched. Fix pctto.json or re-run with --force.",
    "wizard.header": "pctto setup (press Enter to accept defaults)",
    "wizard.onboarding": "Existing pctto.json detected; keeping shared project settings and configuring local machine preferences.",
    "wizard.q1Language": "Project language for agent chat and docs [{default}]: ",
    "wizard.q2CodeLanguage": "Code and commit language [{default}]: ",
    "wizard.q3Agents": "Coding agents in this repo, comma-separated [{default}]: ",
    "wizard.q4NoEmojis": "Disallow emojis in project files? (y/N) [{default}]: ",
    "wizard.q4Note": "Optional short project preference note (Enter to skip): ",
    "wizard.q5EnvInfo": "Local environment detected: os={os}, shell={shell} (saved to pctto.local.json).",
    "wizard.q5PersonalLang": "Personal chat language override (Enter to use project language `{projectLang}`): ",
    "wizard.q5PersonalLangSuggest":
      "Personal chat language override [{suggested}] (or `-` to use project language `{projectLang}`): ",
    "doctor.okLabel": "ok  ",
    "doctor.failLabel": "FAIL",
    "doctor.fixPrefix": "fix:",
    "doctor.summaryPass": "All checks passed.",
    "doctor.summaryFail": "{failed} of {total} checks failed.",
    "doctor.check.agents-md.ok": "AGENTS.md exists",
    "doctor.check.agents-md.fail": "AGENTS.md is missing",
    "doctor.check.agents-md.fix": "Run: pctto init",
    "doctor.check.agents-md-size.msg": "AGENTS.md has {lines} lines (limit {limit})",
    "doctor.check.agents-md-size.fix": "Move detail into docs/ and keep AGENTS.md as a map that points there.",
    "doctor.check.import.msg": "{file} imports AGENTS.md",
    "doctor.check.import.fix": "Add a line with @AGENTS.md to {file} so the rules live in one place.",
    "doctor.check.gitignore-secrets.ok": ".gitignore covers secrets and local agent settings",
    "doctor.check.gitignore-secrets.fail": ".gitignore lacks: {missing}",
    "doctor.check.gitignore-secrets.fix": "Add the missing entries to .gitignore.",
    "doctor.check.line-endings.msg": ".gitattributes normalizes line endings to LF",
    "doctor.check.line-endings.fix": "Add `* text=auto eol=lf` to .gitattributes.",
    "doctor.check.editorconfig.msg": ".editorconfig exists",
    "doctor.check.editorconfig.fix": "Run: pctto init",
    "doctor.check.agent-copies.ok": "Agent copies match .agents/",
    "doctor.check.agent-copies.fail": "Agent copies differ: {problems}",
    "doctor.check.agent-copies.fix": "Edit only .agents/ and run: pctto sync",
    "doctor.check.progress.msg": "PROGRESS.md exists",
    "doctor.check.progress.fix": "Run: pctto init",
    "doctor.check.adr.msg": "docs/adr exists",
    "doctor.check.adr.fix": "Run: pctto init",
    "doctor.check.deny-secret-reads.msg": ".claude/settings.json denies reading .env",
    "doctor.check.deny-secret-reads.fix": 'Add "Read(./.env)" and "Read(./.env.*)" to permissions.deny.',
    "doctor.check.pctto-config.ok": "pctto.json is valid",
    "doctor.check.pctto-config.missing": "pctto.json is missing",
    "doctor.check.pctto-config.missingFix": "Run: pctto init",
    "doctor.check.pctto-config.malformed": "pctto.json is invalid JSON: {error}",
    "doctor.check.pctto-config.malformedFix": "Fix the JSON syntax in pctto.json or re-create it with: pctto init --force",
    "doctor.check.pctto-config.invalid": "pctto.json is invalid: {errors}",
    "doctor.check.pctto-config.invalidFix": "Fix the reported fields in pctto.json.",
  },
  "pt-BR": {
    "init.created": "criado   {file}",
    "init.kept": "mantido  {file} (ja existe; use --force para sobrescrever)",
    "init.stacks": "Stacks: {stacks}",
    "init.noneDetected": "nenhuma detectada",
    "init.next": "Proximo passo: abra seu agente e peca para executar a skill `adapt-harness`.",
    "init.lost": "Ficou em duvida em algum ponto? Peca `help` ao seu agente.",
    "init.localizeFallbackNote":
      "Nota: `{lang}` ainda nao possui templates nativos; a skill `adapt-harness` vai localizar a documentacao do projeto na primeira execucao.",
    "init.invalidExistingConfig":
      "Aviso: pctto.json existente esta invalido ({reason}); mantendo o arquivo sem alteracoes. Corrija o pctto.json ou execute novamente com --force.",
    "wizard.header": "Configuracao do pctto (aperte Enter para aceitar os padroes)",
    "wizard.onboarding":
      "pctto.json ja existe neste repositorio; mantendo as regras do projeto e configurando apenas o ambiente local.",
    "wizard.q1Language": "Idioma do projeto para conversa e documentacao [{default}]: ",
    "wizard.q2CodeLanguage": "Idioma do codigo e commits [{default}]: ",
    "wizard.q3Agents": "Agentes de codigo neste repositorio, separados por virgula [{default}]: ",
    "wizard.q4NoEmojis": "Proibir emojis nos arquivos do projeto? (s/N) [{default}]: ",
    "wizard.q4Note": "Nota curta opcional de preferencia do projeto (Enter para pular): ",
    "wizard.q5EnvInfo": "Ambiente local detectado: os={os}, shell={shell} (salvo em pctto.local.json).",
    "wizard.q5PersonalLang": "Idioma pessoal de conversa (Enter para usar o idioma do projeto `{projectLang}`): ",
    "wizard.q5PersonalLangSuggest":
      "Idioma pessoal de conversa [{suggested}] (ou `-` para usar o idioma do projeto `{projectLang}`): ",
    "doctor.okLabel": "ok   ",
    "doctor.failLabel": "FALHA",
    "doctor.fixPrefix": "correcao:",
    "doctor.summaryPass": "Todas as verificacoes passaram.",
    "doctor.summaryFail": "{failed} de {total} verificacoes falharam.",
    "doctor.check.agents-md.ok": "AGENTS.md existe",
    "doctor.check.agents-md.fail": "AGENTS.md esta ausente",
    "doctor.check.agents-md.fix": "Execute: pctto init",
    "doctor.check.agents-md-size.msg": "AGENTS.md tem {lines} linhas (limite {limit})",
    "doctor.check.agents-md-size.fix": "Mova detalhes para docs/ e mantenha AGENTS.md como um mapa enxuto.",
    "doctor.check.import.msg": "{file} importa AGENTS.md",
    "doctor.check.import.fix": "Adicione uma linha com @AGENTS.md em {file} para centralizar as regras.",
    "doctor.check.gitignore-secrets.ok": ".gitignore protege segredos e configuracoes locais de agentes",
    "doctor.check.gitignore-secrets.fail": ".gitignore nao cobre: {missing}",
    "doctor.check.gitignore-secrets.fix": "Adicione as entradas faltantes ao .gitignore.",
    "doctor.check.line-endings.msg": ".gitattributes normaliza quebras de linha para LF",
    "doctor.check.line-endings.fix": "Adicione `* text=auto eol=lf` ao .gitattributes.",
    "doctor.check.editorconfig.msg": ".editorconfig existe",
    "doctor.check.editorconfig.fix": "Execute: pctto init",
    "doctor.check.agent-copies.ok": "Copias de agentes coincidem com .agents/",
    "doctor.check.agent-copies.fail": "Copias de agentes divergem: {problems}",
    "doctor.check.agent-copies.fix": "Edite apenas .agents/ e execute: pctto sync",
    "doctor.check.progress.msg": "PROGRESS.md existe",
    "doctor.check.progress.fix": "Execute: pctto init",
    "doctor.check.adr.msg": "docs/adr existe",
    "doctor.check.adr.fix": "Execute: pctto init",
    "doctor.check.deny-secret-reads.msg": ".claude/settings.json bloqueia leitura de .env",
    "doctor.check.deny-secret-reads.fix": 'Adicione "Read(./.env)" e "Read(./.env.*)" em permissions.deny.',
    "doctor.check.pctto-config.ok": "pctto.json e valido",
    "doctor.check.pctto-config.missing": "pctto.json esta ausente",
    "doctor.check.pctto-config.missingFix": "Execute: pctto init",
    "doctor.check.pctto-config.malformed": "pctto.json contem JSON invalido: {error}",
    "doctor.check.pctto-config.malformedFix": "Corrija a sintaxe JSON em pctto.json ou recrie com: pctto init --force",
    "doctor.check.pctto-config.invalid": "pctto.json invalido: {errors}",
    "doctor.check.pctto-config.invalidFix": "Corrija os campos indicados em pctto.json.",
  },
};

export function resolveCliLocale({ root, explicitLang, envLocale } = {}) {
  if (explicitLang) return resolveBundledLocale(explicitLang);
  if (root) {
    const local = readLocalConfig(root);
    if (local.data?.language?.communication) {
      return resolveBundledLocale(local.data.language.communication);
    }
    const project = readProjectConfig(root);
    if (project.data?.language?.communication) {
      return resolveBundledLocale(project.data.language.communication);
    }
  }
  if (envLocale) return resolveBundledLocale(envLocale);
  return "en";
}

export function t(locale, key, params = {}) {
  const bundled = resolveBundledLocale(locale);
  const template = MESSAGES[bundled]?.[key] ?? MESSAGES.en[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (_, name) =>
    params[name] !== undefined ? String(params[name]) : `{${name}}`,
  );
}
