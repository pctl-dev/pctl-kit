# Guia de acessibilidade e responsividade

Meta: **WCAG 2.2 nível AA**. Muitos países também exigem acessibilidade por lei em sites públicos e
comerciais; registre qual legislação se aplica a este projeto no AGENTS.md (Contexto: Restrições).

Ferramentas automáticas detectam apenas parte dos problemas. Cada tela passa por três verificações:
testes automatizados, revisão manual rápida e o `qa-reviewer`.

## Regras por tela

| Tema | Regra | WCAG 2.2 |
| ---- | ----- | -------- |
| Teclado | Tudo funciona apenas com teclado, sem armadilhas, ordem lógica de foco | 2.1.1, 2.1.2, 2.4.3 |
| Foco | Foco sempre visível e nunca oculto por cabeçalhos fixos, banners de cookies ou chats | 2.4.7, 2.4.11 |
| Tamanho do alvo | Pelo menos 24 por 24 pixels CSS | 2.5.8 |
| Contraste | Texto 4,5:1 (3:1 para texto grande); bordas, ícones e estados de foco 3:1 | 1.4.3, 1.4.11 |
| Cor | Cor nunca é o único sinal (erros, status, seleção) | 1.4.1 |
| Imagens | Texto alternativo útil; imagens decorativas usam `alt=""` | 1.1.1 |
| Estrutura | Atributo `lang` na página, título por página, um `h1`, hierarquia de títulos e landmarks | 3.1.1, 2.4.2, 1.3.1 |
| Formulários | Rótulo visível vinculado a cada campo; erros em texto com sugestão; não pedir o mesmo dado duas vezes | 3.3.1, 3.3.2, 3.3.3, 3.3.7 |
| Login | Permitir colar e gerenciadores de senha; sem teste cognitivo sem alternativa | 3.3.8 |
| Componentes customizados | Nome, papel e estado expostos; preferir HTML nativo a ARIA | 4.1.2 |
| Mensagens de status | Toasts e avisos anunciados a leitores de tela (`role="status"`) sem mover o foco | 4.1.3 |
| Movimento | Respeitar `prefers-reduced-motion`; qualquer animação pode ser pausada | 2.2.2 |
| Tempo de sessão | Avisar antes de expirar e permitir estender | 2.2.1 |
| Ajuda | Ajuda no mesmo lugar em todas as páginas | 3.2.6 |

## Mídia

- Vídeos pré-gravados com fala possuem legendas sincronizadas (1.2.2).
- Informações exibidas apenas visualmente têm descrição: transcrição ou audiodescrição (1.2.3, 1.2.5).
- Players funcionam por teclado, possuem controles nomeados, não iniciam com áudio automático e nada
  pisca mais de três vezes por segundo (2.3.1).
- Produzir legendas e descrições é trabalho de conteúdo, não de código: deixe claro quem é responsável.

## Responsividade

- Mobile first. Teste larguras: 320, 375, 768, 1024 e 1440 pixels CSS.
- Sem rolagem horizontal em 320 pixels CSS, equivalente a 1280 pixels com zoom de 400% (1.4.10).
- Texto em 200% sem perda de conteúdo (1.4.4); aumento no espaçamento de texto não quebra o layout (1.4.12).
- Funciona em retrato e paisagem (1.3.4).
- Tabelas largas viram listas ou rolam dentro do próprio contêiner, nunca na página inteira.
- Unidades relativas (`rem`) para tipografia e espaçamento; imagens com dimensões declaradas.

## Verificação

Automatizada, no quality gate e na CI:

- axe-core nos testes ponta a ponta em cada página, cobrindo WCAG 2.0, 2.1 e 2.2 níveis A e AA, com
  zero violações.
- Testes ponta a ponta em viewport móvel e desktop para os fluxos críticos.
- Linter de acessibilidade da stack, se existir (a skill `adapt-harness` identifica).
- Se houver tokens de design, teste que falha quando algum par texto/fundo planejado fica abaixo do
  contraste mínimo.

Manual, por tela nova (cerca de dez minutos):

1. Navegue usando apenas Tab, Shift+Tab, Enter, Espaço e Esc.
2. Teste com zoom de 200% e 400%.
3. Verifique em celular real ou emulado com 320 pixels.
4. Teste um leitor de tela nos fluxos críticos (NVDA no Windows, VoiceOver no macOS/iOS, TalkBack no Android).

## Referências

- W3C. Web Content Accessibility Guidelines (WCAG) 2.2: https://www.w3.org/TR/WCAG22/
- W3C. Understanding WCAG 2.2: https://www.w3.org/WAI/WCAG22/Understanding/
- Deque. axe-core: https://github.com/dequelabs/axe-core
