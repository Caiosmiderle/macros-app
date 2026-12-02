# Auditoria de componentes (beUI v0.2.0, MIT)

`audit.md` (relatório completo) e `audit.json` (307 itens com notas U, C, F, R e nota final) avaliam a biblioteca
https://github.com/starc007/ui-components (MIT, © 2026 Saurabh Chauhan) como **fonte de ideias** para este app.

- Nenhum código dela foi copiado para o app. Se algum trecho for portado, manter o aviso de copyright MIT.
- Cobertura honesta: das 307 entradas, 30 tiveram o arquivo principal lido (L1), 59 tiveram trechos lidos (L2) e
  218 foram avaliadas só pela descrição do registro e por varredura automática (L3). Nada foi visto rodando.
- As notas são julgamento aplicado à régua do relatório (U, C, F, R), não medição.

## Segunda passada (v2)
`audit-v2.md` e `audit-v2.json`: 355 nomes listados, funil de 6 filtros (355 → 111 sobreviventes), 38 sobreviventes lidos
por inteiro (L1) e 29 ainda sem leitura completa (L2/L3). As notas v1 → v2 aparecem em `deltaScore`.

## Status de implementação (v2, seções 5, 6 e 7)

Itens do ranking dos 94 sobreviventes e onde estão no app. O código é próprio: nada do zip foi copiado.

| Item do audit | Onde está |
|---|---|
| touch.ts, Hold Action Button | `src/ui/hold.tsx` (`useHold`, `HoldRow`, `HoldButton`) |
| ease.ts | tokens `--dur`, `--dur-fast`, `--ease` em `src/styles/theme.css` |
| path.ts, scale.ts, model.ts | `src/domain/chartMath.ts`, `src/features/progress/progressData.ts` |
| Line Chart, Bar Chart, data-table, inspector, axis, legend | `src/features/progress/LineChart.tsx`, `BarChart.tsx` |
| Donut Chart | `src/ui/Donut.tsx` + `MacroDonutCard` em Progresso (matemática em `src/domain/consistency.ts`) |
| Heat Calendar | `src/ui/HeatCalendar.tsx` + `ConsistencyCard` em Progresso |
| Sparkline | `src/ui/Sparkline.tsx` (aba Semana do Hoje) |
| scroll-lock, focus-trap, focusable, use-dismiss, Bottom Sheet | `src/ui/BottomSheet.tsx`, `src/ui/scrollLock.ts` |
| presence-gate | animação de saída em `BottomSheet` (só nas sheets controladas por `open`) |
| Animated Number, Number Ticker | `src/ui/AnimatedNumber.tsx` |
| Digit Swap | `src/ui/DigitSwap.tsx` (ficha de preparo, estoque) |
| use-copy, Copy Button, icon-swap | `src/ui/CopyButton.tsx` |
| command-search | busca sem acento em `src/data/taco.ts` |
| Message, Message Bubble, Message Scroller | `src/features/chat/MessageBubble.tsx`, `usePinnedScroll.ts` |
| Approval Card, Tool Approval | `src/features/chat/ProposalCard.tsx` |
| Thinking Shimmer | texto "Pensando…" no indicador de digitação (`.shimmer`) |
| Animated Collapsible, agent-disclosure | `src/ui/Collapsible.tsx` |
| Tabs | `src/ui/Tabs.tsx` |
| Sortable List | "Reordenar" em `src/features/plan/PlanPage.tsx` (botões subir/descer; regras em `src/plan/ops.ts`) |
| Swipeable List | `src/ui/SwipeRow.tsx` (diário, estoque, itens do plano) |
| Checkbox | `src/ui/Checkbox.tsx` (compras, ficha de preparo, passo a passo) |
| Switch | `src/ui/Switch.tsx` (Semana: refeições que viram marmita) |
| Morphing Modal, Approval Card com perguntas, Adaptive Stepper (a ideia) | `src/features/prep/PrepWizard.tsx` (passo a passo do preparo) |
| Todo List | item riscado ao marcar na ficha |

Descartado de propósito: segurar no "Comi" (o toque já faz a ação), stepper de quantidade no estoque e nas compras
(marmita e embalagem são unidades inteiras), tabela virtualizada (20 a 100 linhas), hooks genéricos do zip
(use-controllable, merge-refs, i18n, theme-css, use-hover-capable, use-touch-capable, use-width, use-points,
use-row-cursor, use-listbox, use-slider), Wheel Picker, Range Sliders, Context Menu, Text Shimmer/Morph, Streaming
Response (a resposta do chat chega inteira), Add to Cart, Delete Button, Download/Send/Stateful Button, Morphing
Search, Expandable Control, Bookmark (favoritos já existem), Prompt Input (o campo do chat é próprio).

Limite conhecido: a animação de saída só existe nas sheets controladas por `open`; as que montam e desmontam por
dados (substituição, edição de item) somem na hora.
