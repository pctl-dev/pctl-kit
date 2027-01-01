# Primeiros passos

[English](getting-started.md)

Este guia é para quem usa um agente de código, inclusive quem não programa.

## O que a ferramenta faz

Um agente de código trabalha melhor quando o projeto informa as regras: o que é o projeto, como
conferir o trabalho e no que ele não deve mexer. O `pctl-kit` adiciona arquivos com essas regras à
pasta do seu projeto. Depois, você pede ao agente que os ajuste ao projeto.

## 1. Instale o necessário

- **Node.js 22 ou mais recente**: baixe em [nodejs.org](https://nodejs.org/) e instale com as opções
  padrão.
- **Um agente de código**, como Claude Code ou Antigravity.
- **Git** (recomendado, não é exigido na configuração): registra cada mudança, para que você possa
  voltar atrás. Veja [git-scm.com](https://git-scm.com/).

## 2. Abra um terminal na pasta do projeto

O terminal é a janela onde se digitam comandos.

- **Windows**: abra a pasta do projeto no Explorador de Arquivos, clique na barra de endereço, digite
  `cmd` e aperte Enter. Isso abre o Prompt de Comando. O PowerShell pode se recusar a executar o `npx`,
  porque o Windows bloqueia scripts nele por padrão.
- **macOS**: abra o aplicativo Terminal, digite `cd` e um espaço, arraste a pasta do projeto para a
  janela e aperte Enter.
- **Linux**: na maioria dos gerenciadores de arquivos, clique com o botão direito dentro da pasta e
  escolha a opção de abrir um terminal.

Um projeto novo pode começar em uma pasta vazia.

## 3. Execute um comando

```sh
npx pctl-kit init
```

Na primeira vez, o `npx` pergunta se pode baixar o `pctl-kit`: digite `y` e aperte Enter. Em seguida
vêm algumas perguntas. Se tiver dúvida em alguma, aperte Enter para aceitar a resposta sugerida.

Os arquivos que já existem no projeto são mantidos como estão. Se o comando disser que algo ainda
precisa de atenção, execute `npx pctl-kit doctor`: ele lista o que corrigir e como. Isso é comum em um
projeto que já tinha seu próprio `.gitignore` ou suas próprias instruções para agentes.

## 4. Converse com seu agente

Abra o agente na mesma pasta. Copie a frase que o comando mostrou no final e envie:

> Leia .agents/skills/adapt-harness/SKILL.md e siga as instruções para preparar este projeto. Explique
> cada etapa em palavras simples e peça minha aprovação antes de mudar qualquer coisa.

O agente estuda o projeto e apresenta uma proposta. Leia, pergunte sobre o que não estiver claro e
aprove somente quando fizer sentido para você.

Daí em diante, use suas próprias palavras: "Quero uma página com meus contatos", "Continue de onde
paramos", "Registre o que fizemos hoje".

## Para que servem os arquivos

Você não precisa abrir nem editar esses arquivos. Se tiver curiosidade:

| Arquivo ou pasta | Para que serve |
| ---------------- | -------------- |
| `AGENTS.md` | As regras que o agente segue neste projeto |
| `CLAUDE.md`, `GEMINI.md` | Fazem o Claude Code e o Gemini CLI lerem o `AGENTS.md` |
| `PROGRESS.md` | O que foi feito e o que vem a seguir |
| `docs/tasks/` | Uma página para cada trabalho maior |
| `docs/adr/` | Decisões importantes e seus motivos |
| `docs/guides/` | Orientações de segurança e acessibilidade para o agente e, mais tarde, como rodar o seu projeto |
| `.agents/`, `.claude/` | Instruções passo a passo que o agente usa, e suas permissões |
| `pctl.json` | Escolhas do projeto inteiro, como o idioma |
| `pctl.local.json` | Configurações só do seu computador; não compartilhe |
| `.gitignore` | Arquivos que o Git deve deixar de fora, como senhas |
| `.gitattributes`, `.editorconfig` | Mantêm os arquivos de texto iguais em todos os computadores |

## Se você se perder

- **Não sabe o que fazer agora**: envie ao agente "Ajuda, onde estamos e o que posso fazer agora?"
- **Algo parece errado na configuração**: execute `npx pctl-kit doctor`. Ele não altera nada; lista
  cada problema e como corrigir. Você também pode colar o resultado no agente e pedir ajuda.
- **O terminal diz que `npx` não foi encontrado**: instale o Node.js (passo 1), feche o terminal e abra
  de novo.
- **O PowerShell diz que a execução de scripts foi desabilitada**: use o Prompt de Comando, como no
  passo 2.
- **Nada disso ajudou**: [abra uma issue](https://github.com/pctl-dev/pctl-kit/issues) (um relato
  público no GitHub) e conte o que você fez e o que apareceu. Não inclua senhas nem dados pessoais.
