# Getting started

[Português (Brasil)](getting-started.pt-BR.md)

This guide is for anyone who uses a coding agent, including people who do not program.

## What it does

A coding agent works better when the project tells it the rules: what the project is, how to check
the work, and what it must not touch. `pctl-kit` adds files with those rules to your project folder.
You then ask the agent to adjust them to your project.

## 1. Install what you need

- **Node.js 22 or later**: download it from [nodejs.org](https://nodejs.org/) and install it with the
  default options.
- **A coding agent**, such as Claude Code or Antigravity.
- **Git** (recommended, not required for setup): it records each change, so that you can go back.
  See [git-scm.com](https://git-scm.com/).

## 2. Open a terminal in your project folder

The terminal is the window where you type commands.

- **Windows**: open the project folder in File Explorer, click the address bar, type `cmd` and press
  Enter. This opens Command Prompt. PowerShell may refuse to run `npx`, because Windows blocks
  scripts in it by default.
- **macOS**: open the Terminal app, type `cd` and a space, drag the project folder into the window and
  press Enter.
- **Linux**: in most file managers, right-click inside the folder and choose the option to open a
  terminal.

A new project can start from an empty folder.

## 3. Run one command

```sh
npx pctl-kit init
```

The first time, `npx` asks if it may download `pctl-kit`: type `y` and press Enter. Then come a few
questions. If you are not sure about one, press Enter to accept the suggested answer.

Files that already exist in your project are kept as they are. If the command says that
something still needs attention, run `npx pctl-kit doctor`: it lists what to fix and how. This is common
in a project that already had its own `.gitignore` or its own agent instructions.

## 4. Talk to your agent

Open your agent in the same folder. Copy the sentence that the command showed at the end and send it:

> Read .agents/skills/adapt-harness/SKILL.md and follow it to prepare this project. Explain each step
> in plain words and ask for my approval before changing anything.

The agent studies the project and presents a proposal. Read it, ask about anything that is not clear,
and approve it only when it makes sense to you.

From then on, use your own words: "I want a page with my contact details", "Continue where we
stopped", "Record what we did today".

## What the files are for

You do not need to open or edit them. If you are curious:

| File or folder | What it is for |
| -------------- | -------------- |
| `AGENTS.md` | The rules the agent follows in this project |
| `CLAUDE.md`, `GEMINI.md` | Make Claude Code and Gemini CLI read `AGENTS.md` |
| `PROGRESS.md` | What was done and what comes next |
| `docs/tasks/` | One page for each larger piece of work |
| `docs/adr/` | Important decisions and the reasons for them |
| `docs/guides/` | Security and accessibility advice for the agent and, later, how to run your project |
| `.agents/`, `.claude/` | Step-by-step instructions the agent uses, and its permissions |
| `pctl.json` | Choices for the whole project, such as language |
| `pctl.local.json` | Settings of your computer only; do not share it |
| `.gitignore` | Files that Git must leave out, such as passwords |
| `.gitattributes`, `.editorconfig` | Keep text files the same on every computer |

## If you get lost

- **You do not know what to do next**: send your agent "Help, where are we and what can I do next?"
- **Something seems wrong with the setup**: run `npx pctl-kit doctor`. It changes nothing; it lists
  each problem and how to fix it. You can also paste the result into your agent and ask for help.
- **The terminal says `npx` was not found**: install Node.js (step 1), then close the terminal and open
  it again.
- **PowerShell says that running scripts is disabled**: use Command Prompt, as in step 2.
- **None of this helped**: [open an issue](https://github.com/pctl-dev/pctl-kit/issues) and say what
  you did and what appeared. Issues are public: leave out passwords and personal data.
