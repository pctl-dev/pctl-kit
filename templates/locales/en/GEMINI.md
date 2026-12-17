@AGENTS.md

## Gemini and Antigravity notes

- Antigravity reads `AGENTS.md` by itself; for it the line above is only a file reference. The line
  imports `AGENTS.md` for Gemini CLI. Keep `AGENTS.md` at or below 24,000 bytes: Antigravity drops
  the rest.
- Skills live in `.agents/skills/`. Personal preferences belong in `pctl.local.json` (git-ignored)
  or your user-level configuration, not in this file.
