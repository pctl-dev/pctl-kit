@AGENTS.md

## Notas para Gemini e Antigravity

- O Antigravity lê o `AGENTS.md` sozinho; para ele a linha acima é só uma referência ao arquivo. A
  linha importa o `AGENTS.md` para o Gemini CLI. Mantenha o `AGENTS.md` em até 24.000 bytes: o
  Antigravity descarta o resto.
- As skills ficam em `.agents/skills/`. Preferências pessoais ficam em `pctl.local.json`
  (ignorado no Git) ou na sua configuração global de usuário, não neste arquivo.
