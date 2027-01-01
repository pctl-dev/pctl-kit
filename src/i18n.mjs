import { readLocalConfig, readProjectConfig, resolveBundledLocale } from "./config.mjs";

export const MESSAGES = {
  en: {
    "init.created": "created  {file}",
    "init.kept": "kept     {file} (already there, not changed)",
    "init.stacks": "Technologies found in this project: {stacks}",
    "init.noneDetected": "none yet",
    "init.next":
      "Next: open your coding agent (Claude Code, Antigravity or another) in this folder, then copy and send it this sentence:",
    "init.sentence":
      "Read .agents/skills/adapt-harness/SKILL.md and follow it to prepare this project. Explain each step in plain words and ask for my approval before changing anything.",
    "init.attention":
      "Something in this project still needs attention. To see what and how to fix it, run: npx pctl-kit doctor",
    "init.attentionSecrets":
      "Important: Git could include files with passwords or keys from this project. To see what and how to fix it, run: npx pctl-kit doctor",
    "init.lost": 'Lost at any point? Send your agent: "Help, where are we and what can I do next?"',
    "init.guide": "Step-by-step guide: {url}",
    "init.localizeFallbackNote":
      "Note: there is no `{lang}` version of the project documents yet, so they were created in `{used}`. Your agent will propose a translation when you send it the sentence below.",
    "init.invalidExistingConfig":
      "Warning: the existing pctl.json has an error ({reason}) and was not changed. Correct it, or rename it and run: npx pctl-kit init",
    "wizard.header":
      "pctl setup: a few questions about this project (press Enter to accept the answer in brackets)",
    "wizard.onboarding":
      "This project already has a pctl.json: its settings are kept, and only the settings of this computer will be asked.",
    "wizard.q1Language":
      "Language for the conversation with the agent and the documents, such as en or pt-BR [{default}]: ",
    "wizard.q2CodeLanguage":
      "Language for names in the code and for the change history (commits) [{default}]: ",
    "wizard.q3Agents": "Coding agents you use here, separated by commas [{default}]: ",
    "wizard.q4NoEmojis": "Forbid emojis in project files? (y/N) [{default}]: ",
    "wizard.q4Note": "Anything else the agent should always follow, in one sentence (Enter to skip): ",
    "wizard.q5EnvInfo":
      "Found on this computer: system {os}, terminal {shell} (for pctl.local.json, the file with the settings of this computer).",
    "wizard.q5PersonalLang":
      "Language the agent should use with you (Enter to use the project language, `{projectLang}`): ",
    "wizard.q5PersonalLangSuggest":
      "Language the agent should use with you [{suggested}] (or `-` to use the project language, `{projectLang}`): ",
    "doctor.okLabel": "ok  ",
    "doctor.failLabel": "FAIL",
    "doctor.warnLabel": "warn",
    "doctor.fixPrefix": "fix:",
    "doctor.summaryPass": "All checks passed.",
    "doctor.summaryFail": "{failed} of {total} checks failed.",
    "doctor.summaryWarn": "Warnings: {warnings}. They do not block anything, but are worth reading.",
    "doctor.check.agents-md.ok": "AGENTS.md, the rules your agent follows, exists",
    "doctor.check.agents-md.fail": "AGENTS.md, the rules your agent follows, is missing",
    "doctor.check.agents-md.fix":
      "Run: npx pctl-kit init (it adds what is missing and does not change your files)",
    "doctor.check.agents-md-size.msg": "AGENTS.md has {lines} lines (limit {limit})",
    "doctor.check.agents-md-size.fix":
      'Ask your agent: "Move the details of AGENTS.md to files in docs/ and leave a link to each one."',
    "doctor.check.agents-md-bytes.msg": "AGENTS.md has {bytes} bytes (Antigravity reads up to {limit})",
    "doctor.check.agents-md-bytes.fix":
      'Antigravity ignores the text past the limit. Ask your agent: "Move the details of AGENTS.md to files in docs/ and leave a link to each one."',
    "doctor.check.import.msg": "{file}: line that loads the rules from AGENTS.md",
    "doctor.check.import.fix": "Add this line to {file}: @AGENTS.md",
    "doctor.check.gitignore-secrets.ok": ".gitignore keeps passwords, keys and personal settings out of Git",
    "doctor.check.gitignore-secrets.fail": ".gitignore lacks: {missing}",
    "doctor.check.gitignore-secrets.fix":
      "Add each missing entry to .gitignore, one per line, so that passwords and keys stay out of Git.",
    "doctor.check.line-endings.msg": ".gitattributes: same line endings on Windows, macOS and Linux",
    "doctor.check.line-endings.fix": "Add this line to .gitattributes: * text=auto eol=lf",
    "doctor.check.editorconfig.msg": ".editorconfig: text formatting for code editors",
    "doctor.check.editorconfig.fix":
      "Run: npx pctl-kit init (it adds what is missing and does not change your files)",
    "doctor.check.agent-copies.ok": "Instructions copied for each agent match the originals in .agents/",
    "doctor.check.agent-copies.fail": "Agent copies differ: {problems}",
    "doctor.check.agent-copies.none": "There is no .agents/ folder: your agent is missing the PCTL instructions kept there",
    "doctor.check.agent-copies.none.fix":
      "Run: npx pctl-kit init (it adds what is missing and keeps your files)",
    "doctor.check.agent-copies.fix":
      "If you created or edited one of these files, copy it to the same place in .agents/ first. If it is a link in .agents/, put the real file or folder in its place. Then run: npx pctl-kit sync (it replaces the copies and deletes extra files)",
    "doctor.check.progress.msg": "PROGRESS.md: what was done and what comes next",
    "doctor.check.progress.fix":
      "Run: npx pctl-kit init (it adds what is missing and does not change your files)",
    "doctor.check.adr.msg": "docs/adr: folder with the decisions made in the project",
    "doctor.check.adr.fix": "Run: npx pctl-kit init (it adds what is missing and does not change your files)",
    "doctor.check.deny-secret-reads.msg":
      ".claude/settings.json: block on reading .env files, where passwords are kept",
    "doctor.check.deny-secret-reads.fix":
      'In .claude/settings.json, add to the permissions.deny list: "Read(**/.env)", "Read(**/.env.*)"',
    "doctor.check.deny-secret-reads.invalid": ".claude/settings.json is invalid JSON: {error}",
    "doctor.check.deny-secret-reads.invalidFix":
      'Claude Code ignores this file while it has the error. Ask your agent: "Fix the JSON syntax of .claude/settings.json without changing the rules."',
    "doctor.check.pctl-config.ok": "pctl.json is valid",
    "doctor.check.pctl-config.missing": "pctl.json is missing",
    "doctor.check.pctl-config.missingFix":
      "Run: npx pctl-kit init (it adds what is missing and does not change your files)",
    "doctor.check.pctl-config.malformed": "pctl.json is invalid JSON: {error}",
    "doctor.check.pctl-config.malformedFix":
      'Ask your agent: "Fix the JSON syntax of pctl.json." Or rename the file, run npx pctl-kit init and answer the questions again.',
    "doctor.check.pctl-config.invalid": "pctl.json is invalid: {errors}",
    "doctor.check.pctl-config.invalidFix":
      "Edit pctl.json and correct the fields above. Or rename the file, run npx pctl-kit init and answer the questions again.",
    "doctor.check.manifest.ok": ".pctl/manifest.json: list of the files that pctl installed",
    "doctor.check.manifest.missing": ".pctl/manifest.json, the list of the files that pctl installed, is missing",
    "doctor.check.manifest.missing.fix":
      "Run: npx pctl-kit@latest update --adopt (it makes the list and does not change your files)",
    "doctor.check.manifest.invalid": ".pctl/manifest.json, the list of the files that pctl installed, cannot be used: {reason}",
    "doctor.check.manifest.invalid.fix":
      "If you use Git, restore the last version of this file. Otherwise, run: npx pctl-kit@latest update --adopt (it makes the list again and does not change your files)",
    "doctor.check.manifest.newer": ".pctl/manifest.json was written by a newer version of pctl than this one",
    "doctor.check.manifest.newer.fix": "Use the newest version. Run: npx pctl-kit@latest doctor",
  },
  "pt-BR": {
    "init.created": "criado   {file}",
    "init.kept": "mantido  {file} (já existia, não foi alterado)",
    "init.stacks": "Tecnologias encontradas neste projeto: {stacks}",
    "init.noneDetected": "nenhuma ainda",
    "init.next":
      "Próximo passo: abra seu agente de código (Claude Code, Antigravity ou outro) nesta pasta, copie e envie esta frase:",
    "init.sentence":
      "Leia .agents/skills/adapt-harness/SKILL.md e siga as instruções para preparar este projeto. Explique cada etapa em palavras simples e peça minha aprovação antes de mudar qualquer coisa.",
    "init.attention":
      "Algo neste projeto ainda precisa de atenção. Para ver o que é e como corrigir, execute: npx pctl-kit doctor",
    "init.attentionSecrets":
      "Importante: o Git poderia incluir arquivos deste projeto com senhas ou chaves. Para ver o que é e como corrigir, execute: npx pctl-kit doctor",
    "init.lost": 'Ficou em dúvida? Envie ao seu agente: "Ajuda, onde estamos e o que posso fazer agora?"',
    "init.guide": "Guia passo a passo: {url}",
    "init.localizeFallbackNote":
      "Nota: ainda não há versão dos documentos do projeto em `{lang}`, por isso eles foram criados em `{used}`. Seu agente vai propor a tradução quando você enviar a frase abaixo.",
    "init.invalidExistingConfig":
      "Aviso: o pctl.json existente tem um erro ({reason}) e não foi alterado. Corrija o arquivo, ou mude o nome dele e execute: npx pctl-kit init",
    "wizard.header":
      "Configuração do pctl: algumas perguntas sobre este projeto (aperte Enter para aceitar a resposta entre colchetes)",
    "wizard.onboarding":
      "Este projeto já tem um pctl.json: as configurações dele serão mantidas, e só as deste computador serão perguntadas.",
    "wizard.q1Language": "Idioma da conversa com o agente e dos documentos, como pt-BR ou en [{default}]: ",
    "wizard.q2CodeLanguage": "Idioma dos nomes no código e do histórico de mudanças (commits) [{default}]: ",
    "wizard.q3Agents": "Agentes de código que você usa aqui, separados por vírgula [{default}]: ",
    "wizard.q4NoEmojis": "Proibir emojis nos arquivos do projeto? (s/N) [{default}]: ",
    "wizard.q4Note": "Algo mais que o agente deve sempre seguir, em uma frase (Enter para pular): ",
    "wizard.q5EnvInfo":
      "Encontrado neste computador: sistema {os}, terminal {shell} (para o pctl.local.json, o arquivo com as configurações deste computador).",
    "wizard.q5PersonalLang":
      "Idioma que o agente deve usar com você (Enter para usar o idioma do projeto, `{projectLang}`): ",
    "wizard.q5PersonalLangSuggest":
      "Idioma que o agente deve usar com você [{suggested}] (ou `-` para usar o idioma do projeto, `{projectLang}`): ",
    "doctor.okLabel": "ok   ",
    "doctor.failLabel": "FALHA",
    "doctor.warnLabel": "aviso",
    "doctor.fixPrefix": "correção:",
    "doctor.summaryPass": "Todas as verificações passaram.",
    "doctor.summaryFail": "{failed} de {total} verificações falharam.",
    "doctor.summaryWarn": "Avisos: {warnings}. Não impedem nada, mas vale a pena ler.",
    "doctor.check.agents-md.ok": "AGENTS.md, as regras que seu agente segue, existe",
    "doctor.check.agents-md.fail": "AGENTS.md, as regras que seu agente segue, não foi encontrado",
    "doctor.check.agents-md.fix":
      "Execute: npx pctl-kit init (adiciona o que falta e não altera seus arquivos)",
    "doctor.check.agents-md-size.msg": "AGENTS.md tem {lines} linhas (limite {limit})",
    "doctor.check.agents-md-size.fix":
      'Peça ao seu agente: "Mova os detalhes do AGENTS.md para arquivos em docs/ e deixe um link para cada um."',
    "doctor.check.agents-md-bytes.msg": "AGENTS.md tem {bytes} bytes (o Antigravity lê até {limit})",
    "doctor.check.agents-md-bytes.fix":
      'O Antigravity ignora o texto além do limite. Peça ao seu agente: "Mova os detalhes do AGENTS.md para arquivos em docs/ e deixe um link para cada um."',
    "doctor.check.import.msg": "{file}: linha que carrega as regras do AGENTS.md",
    "doctor.check.import.fix": "Adicione esta linha ao {file}: @AGENTS.md",
    "doctor.check.gitignore-secrets.ok":
      ".gitignore mantém senhas, chaves e configurações pessoais fora do Git",
    "doctor.check.gitignore-secrets.fail": ".gitignore não cobre: {missing}",
    "doctor.check.gitignore-secrets.fix":
      "Adicione cada item que falta ao .gitignore, um por linha, para que senhas e chaves fiquem fora do Git.",
    "doctor.check.line-endings.msg": ".gitattributes: mesmas quebras de linha no Windows, macOS e Linux",
    "doctor.check.line-endings.fix": "Adicione esta linha ao .gitattributes: * text=auto eol=lf",
    "doctor.check.editorconfig.msg": ".editorconfig: formatação de texto para editores de código",
    "doctor.check.editorconfig.fix":
      "Execute: npx pctl-kit init (adiciona o que falta e não altera seus arquivos)",
    "doctor.check.agent-copies.ok": "Instruções copiadas para cada agente iguais às originais em .agents/",
    "doctor.check.agent-copies.fail": "Cópias de agentes diferentes: {problems}",
    "doctor.check.agent-copies.none": "Não há pasta .agents/: seu agente está sem as instruções do PCTL que ficam nela",
    "doctor.check.agent-copies.none.fix":
      "Execute: npx pctl-kit init (adiciona o que falta e mantém seus arquivos)",
    "doctor.check.agent-copies.fix":
      "Se você criou ou editou um desses arquivos, copie-o antes para o mesmo lugar em .agents/. Se for um link em .agents/, coloque no lugar dele o arquivo ou a pasta de verdade. Depois execute: npx pctl-kit sync (substitui as cópias e apaga arquivos extras)",
    "doctor.check.progress.msg": "PROGRESS.md: o que foi feito e o que vem a seguir",
    "doctor.check.progress.fix":
      "Execute: npx pctl-kit init (adiciona o que falta e não altera seus arquivos)",
    "doctor.check.adr.msg": "docs/adr: pasta com as decisões tomadas no projeto",
    "doctor.check.adr.fix": "Execute: npx pctl-kit init (adiciona o que falta e não altera seus arquivos)",
    "doctor.check.deny-secret-reads.msg":
      ".claude/settings.json: bloqueio da leitura de arquivos .env, onde ficam senhas",
    "doctor.check.deny-secret-reads.fix":
      'Em .claude/settings.json, adicione à lista permissions.deny: "Read(**/.env)", "Read(**/.env.*)"',
    "doctor.check.deny-secret-reads.invalid": ".claude/settings.json tem JSON inválido: {error}",
    "doctor.check.deny-secret-reads.invalidFix":
      'O Claude Code ignora este arquivo enquanto ele tiver o erro. Peça ao seu agente: "Corrija a sintaxe JSON de .claude/settings.json sem mudar as regras."',
    "doctor.check.pctl-config.ok": "pctl.json é válido",
    "doctor.check.pctl-config.missing": "pctl.json não foi encontrado",
    "doctor.check.pctl-config.missingFix":
      "Execute: npx pctl-kit init (adiciona o que falta e não altera seus arquivos)",
    "doctor.check.pctl-config.malformed": "pctl.json contém JSON inválido: {error}",
    "doctor.check.pctl-config.malformedFix":
      'Peça ao seu agente: "Corrija a sintaxe JSON do pctl.json." Ou mude o nome do arquivo, execute npx pctl-kit init e responda às perguntas de novo.',
    "doctor.check.pctl-config.invalid": "pctl.json inválido: {errors}",
    "doctor.check.pctl-config.invalidFix":
      "Edite o pctl.json e corrija os campos acima. Ou mude o nome do arquivo, execute npx pctl-kit init e responda às perguntas de novo.",
    "doctor.check.manifest.ok": ".pctl/manifest.json: lista dos arquivos que o pctl instalou",
    "doctor.check.manifest.missing": ".pctl/manifest.json, a lista dos arquivos que o pctl instalou, não foi encontrado",
    "doctor.check.manifest.missing.fix":
      "Execute: npx pctl-kit@latest update --adopt (cria a lista e não altera seus arquivos)",
    "doctor.check.manifest.invalid": ".pctl/manifest.json, a lista dos arquivos que o pctl instalou, não pode ser usado: {reason}",
    "doctor.check.manifest.invalid.fix":
      "Se você usa Git, restaure a última versão deste arquivo. Se não, execute: npx pctl-kit@latest update --adopt (cria a lista de novo e não altera seus arquivos)",
    "doctor.check.manifest.newer": ".pctl/manifest.json foi escrito por uma versão do pctl mais nova do que esta",
    "doctor.check.manifest.newer.fix": "Use a versão mais nova. Execute: npx pctl-kit@latest doctor",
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

// Control, format and separator characters that show nothing by themselves. File names and file content can
// carry them, and they can hide or rewrite what pctl reports. Kept: tab, line feed, the two joiners that
// emoji and some languages need, and the visible Arabic and Syriac number signs.
const UNPRINTABLE =
  /(?![\t\n]|\u200c|\u200d|[\u0600-\u0605\u06dd\u070f\u0890\u0891\u08e2])[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

export function printable(text) {
  return String(text).replace(UNPRINTABLE, "\ufffd");
}

/** For a name or message shown inside a line: a line break in it could forge other lines of a report. */
export function inline(text) {
  return printable(text).replace(/\n+/g, " ");
}

export function t(locale, key, params = {}) {
  const bundled = resolveBundledLocale(locale);
  const template = MESSAGES[bundled]?.[key] ?? MESSAGES.en[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (_, name) =>
    params[name] !== undefined ? inline(params[name]) : `{${name}}`,
  );
}
