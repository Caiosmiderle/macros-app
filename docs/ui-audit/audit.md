# Auditoria dos componentes do zip `ui-components-main` (beUI v0.2.0) para o app de macros

Relatório em português do Brasil. Gerado por leitura de código e varredura de texto; **nada do zip foi executado**. Origem: `748b6406-ui-components-main.zip` (extraído em `.../scratchpad/zip-src/`). Dados completos em `audit.json`.

## 1. Resumo executivo

- **O que é:** beUI v0.2.0 (`starc007/ui-components`, MIT), biblioteca de componentes animados React 19 + Tailwind 4 + `motion` (Framer Motion v12) entregue como código copiável. 1.318 arquivos (13,3 MB), 876 `.tsx`; catálogo de 197 itens (61 componentes, 24 blocos, 22 micro-interações, 20 de agente/chat, 17 gráficos, 4 jogos de cassino, 49 sons) + 41 componentes React Native (só referência).
- **Avaliados 307 itens** (web 239, utilitários/hooks 23, internos 4, React Native 41). **Faixas: A 5 · B 32 · C 59 · D 211.** Nenhum componente de tela chega a A; os 5 A são utilitários (touch.ts, use-copy, scroll-lock, escala/caminho de gráficos, tokens de movimento).
- **Melhor encaixe:** chat/agente (Message, MessageBubble, MessageScroller, ApprovalCard, ThinkingShimmer, CopyButton), listas (SortableList, SwipeableList, Collapsible), números (AnimatedNumber), gráficos SVG (LineChart/Bar/Donut/Sparkline), e o padrão de long-press (HoldActionButton + `lib/touch.ts`). Top por nota: lib/touch.ts 8.9, components/charts/xy/scale.ts + path.ts 8.6, lib/hooks/use-copy.ts 8.6, lib/scroll-lock.ts 8.6, lib/ease.ts 8.4, AnimatedNumber 7.8.
- **Pior encaixe (D):** tudo que depende de hover, é decorativo ou de outro domínio (cassino, cripto, shader/WebGL, 404, sidebars, tilt/magnético/goo) e os 41 componentes React Native.
- **Decisão estrutural:** o custo real é `motion` (≈35–45 kB gz, estimativa) + classes Tailwind em todo componente. Recomendo portar os *padrões* (long-press, count-up, `:active` scale, tokens de movimento, SVG de gráficos) para CSS/TS puro e só adotar `motion` se Sortable/Swipeable/animações do chat entrarem juntos.
- **Alertas técnicos:** `<style>` inline em TextShimmer/ReasoningText/ThemeToggle quebra com `style-src 'self'`; `shiki` em 4 componentes; sem safe-area/`dvh` na maioria (BottomSheet usa `vh`); alvos <48 px e texto 11–12 px frequentes; textarea do PromptInput com 14 px causa zoom de foco no iOS; BottomSheet anima 500 ms (régua: 150–250 ms).
- **Licença/segurança:** MIT (© 2026 Saurabh Chauhan), fontes OFL; os componentes não fazem `fetch`/XHR (só 2 blocos fora de escopo apontam imagens remotas: flagcdn, dicebear). O **site** do zip tem telemetria (script Tracwell em produção, GA opcional): não copiar nada de `src/` nem `components/app/`.
- **Limite:** não li 85 mil linhas; li de ponta a ponta ~40 arquivos-chave e o resto só por varredura/descrição do registro (campo `evidence`: L1 30, L2 59, L3 218). Nada foi visto rodando; pesos em kB são estimativas.


## 2. Metodologia, régua e cobertura da leitura

**Como foi feito.** O zip foi extraído em diretório novo e vazio (`zip-src/`); nenhum arquivo do zip foi executado, nenhum `npm/bun install`, nenhum script do projeto, nenhum bundler. Só leitura (`Read`, `grep`, `unzip`) e scripts meus de análise de texto, rodados fora do diretório extraído. Textos de README/AGENTS.md/CONTRIBUTING.md/brand.md foram tratados como conteúdo a analisar (são instruções para contribuidores do repositório deles, não para mim).

**Régua (0–10):** U = utilidade para este app; C = compatibilidade técnica (CSP, offline, iOS standalone, toque, a11y, reduced-motion, sem CDN); F = facilidade de adaptar (10 = copiar; 0 = reescrever); R = risco baixo (10 = sem risco).
**NOTA FINAL = 0,40·U + 0,25·C + 0,20·F + 0,15·R**, uma casa decimal (arredondamento "meio para cima"). Faixas: **A ≥ 8,0 · B 6,5–7,9 · C 5,0–6,4 · D < 5,0**.
Calibração: a nota pesa muito a utilidade (40%), então um componente tecnicamente excelente mas sem uso nas telas fica em D (ex.: Crash, Plinko, ShaderBackground). Nenhum componente "de tela" chegou a A porque quase todos exigem trabalho de adaptação (Tailwind→tokens, alvos de 48 px, texto ≥14 px, `<style>`/CSP, `vh`/safe-area).

**Níveis de evidência por item (campo `evidence` no JSON):**
- **L1** — li o arquivo principal inteiro (ou a parte que decide o comportamento) e raciocinei sobre o código.
- **L2** — li trechos relevantes (props/API, lógica de gesto/estado) e cruzei com varredura automática.
- **L3** — NÃO li o código linha a linha: a nota vem da descrição do registro (`lib/registry.ts`, escrita pelos autores), de métricas automáticas (imports, tamanho do fecho de dependências, uso de hover/touch-action/ARIA/reduced-motion/`<style>`/canvas/WebGL/rede) e de greps pontuais.

**Cobertura honesta.** O zip tem 1.318 arquivos / 13,25 MB descompactados (876 `.tsx`, 268 `.ts`, 18 `.json`, 13 `.md`, 5 `.svg`, 5 `.png`, 3 `.ttf`, 1 `.gif`...). A biblioteca (`components/motion` 257 arquivos/63 mil linhas, `components/agents` 41/9,7 mil, `components/charts` 107/11,8 mil) soma ≈85 mil linhas; **não foi humanamente viável ler tudo linha a linha e eu não finjo que li**. O que foi lido de fato:
- Lidos de ponta a ponta ou quase: README, LICENSE, CLAUDE.md, package.json, AGENTS.md, CONTRIBUTING.md, `lib/ease.ts`, `lib/touch.ts`, `lib/utils.ts`, 8 hooks de `lib/hooks`, `lib/scroll-lock.ts`, `lib/presence-gate.tsx`, `lib/text-shimmer.ts`, `lib/analytics.ts`, `worker/index.ts`, `wrangler.jsonc`, workflow de CI, `google-analytics.tsx`, `__root.tsx`, e os componentes HoldActionButton, SlideActionButton, BottomSheet, SwipeableList, SortableList, Message, AnimatedNumber, NumberTicker (metade final), Confetti, ClickBurst, Switch, AddToCart, parte do Tabs, do ContextMenu (long-press), do ApprovalCard, do MessageScroller (≈75%), do AnimatedToastStack (≈40%), do Collapsible, do DeleteButton, do ReasoningText, do LineChart, do XYInspector, `xy/scale.ts`, `xy/path.ts`, ClipResizeFrame/IconSwap (cabeçalho), `command-search.ts` (cabeçalho).
- Lidos em parte (interface de props + docblock via script, e leitura de trechos): ≈45 componentes adicionais (agents, charts, micro-interações, Button, Stepper, Wheel Picker, Range Slider, Pull-to-Refresh etc.).
- Só varredura automática + descrição do registro (L3): o restante (≈200 itens: sons, cassino, blocos exóticos, a maioria das variantes e dos gráficos financeiros). Os 49 sons foram tratados em bloco (motor `engine.ts` lido em 60 linhas; receitas têm ≈20 linhas cada).
- **Não lidos** (fora do escopo de "componente"): site de documentação (`src/` 66 arquivos, `components/app/` 118, `messages/`, `content/blog/` 5 posts, `lib/seo-pages`, `lib/og*`, `lib/sitemap`...), `tests/` (43 arquivos; só listei os nomes e li que são testes axe em happy-dom), `components/previews/` (352 arquivos; li `message.usage.tsx`, `message-scroller.usage.tsx` e fatiei o demo de streaming por grep), `scripts/` e `mcp/` (só grep de rede/URLs), `skills/`, `lib/native/catalog.json` (1,4 MB; li a estrutura e a lista de dependências por componente, não o código RN), binários (`file` apenas; PNG/GIF/TTF não foram abertos).
- **Nada foi executado nem visto rodando.** Todas as notas vêm de leitura de código; comportamentos de iOS (long-press, callout, silêncio do botão de som, zoom de foco, `scrollend`, háptico) citados abaixo vêm do que o próprio código/comentários dizem ou de conhecimento geral de WebKit e estão marcados como "não testado". Pesos em kB são **estimativas** de gzip, não medições (não buildei nada).


## 3. Custos globais de adoção (valem para quase todos os componentes)

1. **`motion` (Framer Motion v12)** é importado como `motion/react` por ~245 arquivos, sempre o componente completo (`motion.div`), não `m` + `LazyMotion`. Estimativa: ≈35–45 kB gz só com o bundle do motion (não medido). É a maior decisão do projeto: adotar a lib para o app todo ou portar padrões para CSS/TS puro. Para um PWA offline com CSP restritiva, minha recomendação é **não adotar a biblioteca inteira**; portar os padrões baratos (long-press, count-up, `:active` scale, indicadores) em CSS/TS e só adotar `motion` se Sortable/Swipeable/Message-animations forem implantados juntos (aí o custo se dilui).
2. **Tailwind CSS 4 + tokens shadcn.** Todos os componentes são escritos com classes utilitárias (`bg-primary`, `text-muted-foreground`, `pointer-coarse:select-none`, `size-14`...) e variáveis shadcn. O app tem design system próprio em CSS variables; portanto cada componente exige **traduzir classes para CSS/CSS modules** ou adotar Tailwind 4 no build (dev-dependency; o CSS gerado é um arquivo `'self'`, compatível com a CSP; o projeto Tailwind documenta exigir Safari 16.4+ para a v4 — não verificado aqui). `tailwind-merge` (`cn()`) custa ≈7 kB gz e é descartável.
3. **Mapa de tokens sugerido** (shadcn → app): `--background`→#F6F8F7 · `--card`/`--popover`→#FFFFFF · `--border`→#E3E8E5 · `--foreground`→#0F1412 · `--muted-foreground`→#56615B · `--primary`/`--accent`/`--ring`→#0E7C5F (texto sobre ele #FFFFFF) · macros: proteína #2F5FD0, carboidrato #C8780A, gordura #8A4FD6 (sempre com rótulo). **Criar** `--danger`, `--success`, `--warning` próprios: vários componentes usam a paleta Tailwind (emerald/amber/rose) e o âmbar de aviso colidiria com o âmbar do carboidrato. Remover todos os `dark:`.
4. **CSP `style-src 'self'`.** Estilos aplicados por CSSOM (`element.style.x`, `style={{}}` do React, o que o `motion` faz) **não** são bloqueados. O que é bloqueado: elementos `<style>` e atributos `style=` vindos de markup. Achados: `text-shimmer.tsx` e `loading-states/reasoning-text.tsx` renderizam `<style>{keyframes}</style>` e `theme-toggle.tsx` cria `<style>` via `document.createElement` → o shimmer simplesmente não anima sob a CSP (correção: levar as 2 linhas de `@keyframes` de `lib/text-shimmer.ts` para o CSS global). `lib/highlight.ts` (site) injeta `<style>` mas é só do site. Nenhum componente carrega script/fonte/CDN externo nem faz `fetch`/WebSocket/beacon; **exceção: imagens remotas por padrão** em `knockout-bracket.tsx`/`knockout-wheel.tsx` (`https://flagcdn.com/w80/<código>.png`) e `wallet-card/utils.ts` (`https://api.dicebear.com/9.x/glass/svg?seed=…`) — são `<img src>` (violam `img-src 'self'` se a CSP restringir imagens e quebram offline); os previews do site usam Unsplash.
5. **Alvos de toque e texto.** Muitos controles têm 28–40 px (Switch 28×48, Checkbox 20, stepper do AddToCart 32, alça do Sortable 36, trigger do Collapsible 40, Button md 40, `icon` 32) e meta-texto de 11–12 px (cabeçalho/rodapé do Message, erro do Input, badges). O app exige ≥48 px e ≥14 px: ajuste caso a caso (anotado nas fichas). O `AdaptiveStepper` (h-12) e o `HoldActionButton` (h-16) já atendem.
6. **Viewport iOS.** Quase nenhum componente trata `env(safe-area-inset-*)` (só `animated-sidebar`) nem `dvh` (só 3 arquivos da biblioteca); BottomSheet usa `vh`; Confetti usa `100vw/100vh`. Nenhum trata teclado virtual (só `morphing-search` escuta `visualViewport`). O `PromptInput` usa textarea `text-sm` (14 px): **o iOS dá zoom automático no foco abaixo de 16 px** (conhecimento geral de WebKit; não testado).
7. **i18n.** Strings passam por `useMessages` (`lib/i18n.tsx`) com defaults em inglês; para o app basta trocar por constantes pt-BR (ou usar `LocaleProvider`). Formatadores de gráfico usam `Intl('en')` por padrão: passar `formatValue/formatTick` em pt-BR.
8. **Reduced-motion.** Quase todos os componentes que animam transform consultam `useReducedMotion()` e caem para fade; mas o CSS global deles (`globals.css`, não distribuído) é que zera animações CSS — quem copiar componentes sem esse reset precisa do próprio `@media (prefers-reduced-motion)`.
9. **Tempos.** Muitos usam molas (stiffness 360–500) que assentam em ≈250–400 ms e o BottomSheet usa tween de 500 ms: acima da régua do app (150–250 ms). `lib/ease.ts` é bom ponto de partida de tokens, mas as durações precisam ser definidas.

## 4. Inventário completo

Resumo por categoria (todos os itens abaixo têm nota na seção 5 e ficha na seção 6):

| Categoria | Itens | A | B | C | D | Maior nota |
|---|---:|---:|---:|---:|---:|---|
| Som | 49 | 0 | 0 | 11 | 38 | Check Sound 5.7 |
| React Native (referência) | 41 | 0 | 0 | 0 | 41 | [RN] Keypad numérico nativo — ideia para entrada de peso/gramas 2.4 |
| Páginas/blocos | 30 | 0 | 0 | 0 | 30 | FileUpload 4.9 |
| Hooks e utilitários | 23 | 5 | 8 | 8 | 2 | lib/touch.ts 8.9 |
| Chat e agente | 22 | 0 | 5 | 7 | 10 | Message 7.6 |
| Formulários | 21 | 0 | 4 | 4 | 13 | AdaptiveStepper 7.2 |
| Micro-interações | 21 | 0 | 3 | 7 | 11 | CopyButton 7.4 |
| Navegação e containers | 19 | 0 | 1 | 5 | 13 | Collapsible 7.3 |
| Gráficos | 17 | 0 | 4 | 3 | 10 | LineChart 7.4 |
| Decorativo | 16 | 0 | 0 | 0 | 16 | ScrollReveal 4.6 |
| Texto e números | 12 | 0 | 2 | 3 | 7 | AnimatedNumber 7.8 |
| Overlays | 11 | 0 | 0 | 2 | 9 | BottomSheet 5.9 |
| Botões e confirmação | 8 | 0 | 1 | 4 | 3 | HoldActionButton 7.5 |
| Cassino/jogos | 7 | 0 | 0 | 0 | 7 | Crash 1.8 |
| Internos reutilizáveis | 4 | 0 | 1 | 2 | 1 | IconSwap 7.0 |
| Feedback e status | 3 | 0 | 0 | 3 | 0 | TextMorph 6.3 |
| Listas e reordenação | 3 | 0 | 3 | 0 | 0 | SortableList 7.2 |

Fonte do catálogo: `lib/registry.ts` (3.391 linhas; categorias `motion` 61, `blocks` 24, `micro-interactions` 22, `agents` 20, `charts` 17, `casino` 4, `sounds` 49 = 197 entradas, 75 variantes com arquivo próprio). Hooks/utilitários em `lib/` (146 arquivos, dos quais ≈60 são infraestrutura do site). Dependências externas realmente usadas pelos componentes: `motion/react` (245 arquivos), `lucide-react` (98), `react-dom` (20), `@tanstack/react-virtual` (3), `@floating-ui/dom`, `lenis`, `uqr`, `shiki`, `next-themes`, `@paper-design/shaders-react` (1 cada).


### 4.1 Padrões de interação e técnicas de animação encontrados (não são componentes avulsos)

| Padrão | Onde está | Técnica | Vale para o app? |
|---|---|---|---|
| Segurar para confirmar (preenchimento líquido) | HoldActionButton | transform+opacity linear, `onAnimationComplete`, clip-path estático | Sim, com tempo menor e sem ondas |
| Deslizar para confirmar | SlideActionButton | `drag="x"` + MotionValue | Só ações raras |
| Long-press que abre menu (520 ms / 10 px) | ContextMenu | timer + `holdSelection()` + tolerância | Sim (lógica), não o menu flutuante |
| Feedback de pressão (scale .97, 100–160 ms) | Button, `.press` em globals.css | `whileTap` ou `:active` | Sim, em CSS puro |
| Indicador deslizante compartilhado | Tabs, Dock, Radio, ColorSelector | `layoutId` ou `useSpring` de x/largura | Sim para Tabs/NavBar |
| Pílula que mede a largura da face e anima | AddToCart, DeleteButton | `offsetWidth` + animar `width` | Sim (estepper) |
| Crossfade com blur (2–3 px) em troca de rótulo/ícone | IconSwap, TextMorph, ActionSwap | `AnimatePresence popLayout` | Sim, com blur 0–2 px |
| Sheet com alça, snap e fling | BottomSheet | `drag="y"` + `dragControls` | Referência para o BottomSheet existente |
| Scroll lock que segura no iOS | scroll-lock.ts | `position:fixed` + restaurar scrollY | Sim |
| Inert na saída de overlays | PresenceGate | `useIsPresent` | Se usar motion |
| Reordenar com desfazer + aria-live | SortableList | `Reorder` + `useDragControls` | Sim |
| Deslizar para revelar ações | SwipeableList | `drag="x"`, `touch-pan-y`, mola calibrada | Sim, com botão visível |
| Seguir a saída em streaming | MessageScroller | `ResizeObserver` + `scrollend` | Sim |
| Gráfico acessível por inspetor invisível | XYInspector | `<input type=range>` opaco 0 + tabela sr-only | Sim |
| Contagem/rolagem de números | AnimatedNumber, NumberTicker | `animate()` / coluna 0–9 | Sim |
| Confetti imperativo | Confetti | canvas efêmero + rAF | Raro |
| Sons sintetizados | lib/sounds | Web Audio | Opcional |
| Efeitos de hover (magnético, tilt, goo, spotlight) | vários | useSpring/SVG filter | Não (toque) |

### 4.2 Páginas/templates
Cinco páginas 404 (`not-found/*`), `SignUpForm`, `WalletCard`, `PredictionMarket`, `Swap`, `FeedbackWidget`, `AvailabilityScheduler`, `ChatApp` — todos "blocos" de demonstração; só `AvailabilityScheduler` e a composição de chat (`previews/agents/chat-preview.tsx`) têm alguma relevância. O site de documentação (`src/routes`, `components/app`, ~180 arquivos) é a vitrine deles e **não** é biblioteca.

### 4.3 Duplicatas e redundâncias
- `sortable-stack.tsx` é só re-export de `sortable-list.tsx` (duplicata exata; mantido por compatibilidade de instalação).
- `image-viewer` = `morphing-lightbox.tsx` (mesmo arquivo, outro slug).
- `action-swap-{cascade,blur,roll}.tsx` são wrappers de ≈33 linhas sobre `action-swap`; `TextMorph`, `TextCascade` e `ActionSwap` cobrem o mesmo problema (trocar rótulo).
- `StatusIcon` ≈ `MessageStatus` ≈ `AnimatedBadge` (estados com ícone animado); `LoadingStates` ≈ `Loader` ≈ `ThinkingShimmer`.
- Seis `RangeSlider` são variações do mesmo hook (`use-slider`); `Select`/`SelectMorph`, `Popover`/`PopoverMorph`, três `Crash`, dois `KnockoutBracket`.
- `message.tsx` re-exporta `message-bubble` e `message-scroller` (por isso o fecho do Message traz o scroller e o Tooltip).
- Páginas-pai do registro (`button`, `number`, `text-animation`, `scroll-animation`, `loading-states`, `range-slider`, `table`, `select`, `popover`, `file-upload`...) são só visões gerais das variantes já avaliadas uma a uma; não contei de novo.

### 4.4 Quebrados / incompletos / estranhos
- `AnimatedToastStack`: o tipo `ToastClassNames.progress` está documentado como "ainda não aplicado; o toast não tem barra de progresso".
- `TextShimmer`, `ReasoningText`, `ThemeToggle`: dependem de `<style>` injetado (quebram sob `style-src 'self'`).
- `ApprovalCard` e outros usam classes de paleta Tailwind e `dark:` (precisam de tokens).
- `MessageScroller`/`Message` carregam Tooltip/floating-ui/PreviewRail por import estático mesmo sem `navigation="rail"`.
- `ToolApproval`, `CodeBlock`, `FileDiff`, `ToolResult` importam `shiki` (pesado).
- Nenhum arquivo de código parece quebrado de forma óbvia (`openui.tsx`/`guide-markdown.ts` mencionam `@openuidev/*`/`zod` só dentro de strings de documentação, não como imports reais). Não rodei typecheck/lint/testes.


## 5. Tabela de notas COMPLETA (uma linha por item)

U utilidade · C compatibilidade · F facilidade · R risco baixo · NOTA = 0,40U+0,25C+0,20F+0,15R. Ordenado por categoria e, dentro dela, por nota.


### Som (49)

| # | Item | U | C | F | R | NOTA | Faixa | Uso no app |
|---:|---|---:|---:|---:|---:|---:|:--:|---|
| 1 | Check Sound | 4 | 6 | 7.5 | 7 | **5.7** | C | Marcar 'Comi' (junto do visual). |
| 2 | Success Sound | 4 | 6 | 7.5 | 7 | **5.7** | C | Confirmar importação/aplicar proposta. |
| 3 | Receive Sound | 3.5 | 6 | 7.5 | 7 | **5.5** | C | Chegada da resposta do agente (opcional). |
| 4 | Send Sound | 3.5 | 6 | 7.5 | 7 | **5.5** | C | Enviar mensagem no chat (opcional). |
| 5 | Copy Sound | 3 | 6 | 7.5 | 7 | **5.3** | C | Copiar resposta do agente. |
| 6 | Sound Kit (49 sons + useSound + SoundProvider) | 3 | 6 | 7 | 7 | **5.2** | C | Configurações: 'Sons' (desligado por padrão). |
| 7 | Bubble Sound | 2.5 | 6 | 7.5 | 7 | **5.1** | C | Mensagem recebida no chat. |
| 8 | Chime Sound | 2.5 | 6 | 7.5 | 7 | **5.1** | C | Meta do dia cumprida (raro). |
| 9 | Delete Sound | 2.5 | 6 | 7.5 | 7 | **5.1** | C | Excluir item (com Desfazer). |
| 10 | Error Sound | 2.5 | 6 | 7.5 | 7 | **5.1** | C | Erro de importação. |
| 11 | Toggle Sound | 2.5 | 6 | 7.5 | 7 | **5.1** | C | Switch em Configurações. |
| 12 | Close Sound | 2 | 6 | 7.5 | 7 | **4.9** | D | Opcional como reforço de feedback; baixa prioridade. |
| 13 | Notify Sound | 2 | 6 | 7.5 | 7 | **4.9** | D | Opcional como reforço de feedback; baixa prioridade. |
| 14 | Open Sound | 2 | 6 | 7.5 | 7 | **4.9** | D | Opcional como reforço de feedback; baixa prioridade. |
| 15 | Pop Sound | 2 | 6 | 7.5 | 7 | **4.9** | D | Opcional como reforço de feedback; baixa prioridade. |
| 16 | Press Sound | 2 | 6 | 7.5 | 7 | **4.9** | D | Opcional como reforço de feedback; baixa prioridade. |
| 17 | Select Sound | 2 | 6 | 7.5 | 7 | **4.9** | D | Opcional como reforço de feedback; baixa prioridade. |
| 18 | Switch Sound | 2 | 6 | 7.5 | 7 | **4.9** | D | Opcional como reforço de feedback; baixa prioridade. |
| 19 | Tap Sound | 2 | 6 | 7.5 | 7 | **4.9** | D | Opcional como reforço de feedback; baixa prioridade. |
| 20 | Tick Sound | 2 | 6 | 7.5 | 7 | **4.9** | D | Opcional como reforço de feedback; baixa prioridade. |
| 21 | Trash Sound | 2 | 6 | 7.5 | 7 | **4.9** | D | Opcional como reforço de feedback; baixa prioridade. |
| 22 | Warning Sound | 2 | 6 | 7.5 | 7 | **4.9** | D | Opcional como reforço de feedback; baixa prioridade. |
| 23 | Bell Sound | 1.5 | 6 | 7.5 | 7 | **4.7** | D | Opcional como reforço de feedback; baixa prioridade. |
| 24 | Burst Sound | 1.5 | 6 | 7.5 | 7 | **4.7** | D | Opcional como reforço de feedback; baixa prioridade. |
| 25 | Buzz Sound | 1.5 | 6 | 7.5 | 7 | **4.7** | D | Opcional como reforço de feedback; baixa prioridade. |
| 26 | Collapse Sound | 1.5 | 6 | 7.5 | 7 | **4.7** | D | Opcional como reforço de feedback; baixa prioridade. |
| 27 | Dismiss Sound | 1.5 | 6 | 7.5 | 7 | **4.7** | D | Opcional como reforço de feedback; baixa prioridade. |
| 28 | Drop Sound | 1.5 | 6 | 7.5 | 7 | **4.7** | D | Opcional como reforço de feedback; baixa prioridade. |
| 29 | Expand Sound | 1.5 | 6 | 7.5 | 7 | **4.7** | D | Opcional como reforço de feedback; baixa prioridade. |
| 30 | Lift Sound | 1.5 | 6 | 7.5 | 7 | **4.7** | D | Opcional como reforço de feedback; baixa prioridade. |
| 31 | Navigate Sound | 1.5 | 6 | 7.5 | 7 | **4.7** | D | Opcional como reforço de feedback; baixa prioridade. |
| 32 | Swipe Sound | 1.5 | 6 | 7.5 | 7 | **4.7** | D | Opcional como reforço de feedback; baixa prioridade. |
| 33 | Type Sound | 1.5 | 6 | 7.5 | 7 | **4.7** | D | Opcional como reforço de feedback; baixa prioridade. |
| 34 | Heart Sound | 1 | 6 | 7.5 | 7 | **4.5** | D | Não usar. |
| 35 | Ping Sound | 1 | 6 | 7.5 | 7 | **4.5** | D | Não usar. |
| 36 | Refresh Sound | 1 | 6 | 7.5 | 7 | **4.5** | D | Não usar. |
| 37 | Snap Sound | 1 | 6 | 7.5 | 7 | **4.5** | D | Não usar. |
| 38 | Star Sound | 1 | 6 | 7.5 | 7 | **4.5** | D | Não usar. |
| 39 | Timer Sound | 1 | 6 | 7.5 | 7 | **4.5** | D | Não usar. |
| 40 | Camera Sound | 0.5 | 6 | 7.5 | 7 | **4.3** | D | Não usar. |
| 41 | Coin Sound | 0.5 | 6 | 7.5 | 7 | **4.3** | D | Não usar. |
| 42 | Connect Sound | 0.5 | 6 | 7.5 | 7 | **4.3** | D | Não usar. |
| 43 | Disconnect Sound | 0.5 | 6 | 7.5 | 7 | **4.3** | D | Não usar. |
| 44 | Dock Sound | 0.5 | 6 | 7.5 | 7 | **4.3** | D | Não usar. |
| 45 | Lock Sound | 0.5 | 6 | 7.5 | 7 | **4.3** | D | Não usar. |
| 46 | Reveal Sound | 0.5 | 6 | 7.5 | 7 | **4.3** | D | Não usar. |
| 47 | Shutter Sound | 0.5 | 6 | 7.5 | 7 | **4.3** | D | Não usar. |
| 48 | Unlock Sound | 0.5 | 6 | 7.5 | 7 | **4.3** | D | Não usar. |
| 49 | Whisper Sound | 0.5 | 6 | 7.5 | 7 | **4.3** | D | Não usar. |

### React Native (referência) (41)

| # | Item | U | C | F | R | NOTA | Faixa | Uso no app |
|---:|---|---:|---:|---:|---:|---:|:--:|---|
| 50 | [RN] Keypad numérico nativo — ideia para entrada de peso/gramas | 2.5 | 1 | 1 | 6 | **2.4** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 51 | [RN] Button nativo (mola, ripple, estados) | 1.5 | 1 | 1 | 6 | **2.0** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 52 | [RN] SlideButton nativo | 1.5 | 1 | 1 | 6 | **2.0** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 53 | [RN] SwipeableList nativo (referência de gesto) | 1.5 | 1 | 1 | 6 | **2.0** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 54 | [RN] Toast nativo (usa expo-haptics: referência de háptico) | 1.5 | 1 | 1 | 6 | **2.0** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 55 | [RN] ToolApproval nativo ('segure para permitir') | 1.5 | 1 | 1 | 6 | **2.0** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 56 | [RN] ApprovalCard nativo | 1 | 1 | 1 | 6 | **1.8** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 57 | [RN] ExpandableControl nativo | 1 | 1 | 1 | 6 | **1.8** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 58 | [RN] Menu pull-down nativo | 1 | 1 | 1 | 6 | **1.8** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 59 | [RN] Message nativo | 1 | 1 | 1 | 6 | **1.8** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 60 | [RN] MessageBubble nativo | 1 | 1 | 1 | 6 | **1.8** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 61 | [RN] MessageScroller nativo | 1 | 1 | 1 | 6 | **1.8** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 62 | [RN] PromptInput nativo | 1 | 1 | 1 | 6 | **1.8** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 63 | [RN] RangeSlider nativo | 1 | 1 | 1 | 6 | **1.8** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 64 | [RN] Acordeão nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 65 | [RN] AgentActivity nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 66 | [RN] Alert nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 67 | [RN] AnimatedBadge nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 68 | [RN] Card nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 69 | [RN] Checkbox nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 70 | [RN] Input nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 71 | [RN] Loader nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 72 | [RN] LoadingStates nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 73 | [RN] MorphingModal nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 74 | [RN] MultiSelect nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 75 | [RN] Number nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 76 | [RN] Radio nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 77 | [RN] Select nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 78 | [RN] StreamingResponse nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 79 | [RN] Switch nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 80 | [RN] Tabs nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 81 | [RN] TodoList nativo | 0.5 | 1 | 1 | 6 | **1.6** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 82 | [RN] Citations nativo | 0 | 1 | 1 | 6 | **1.4** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 83 | [RN] CodeBlock nativo | 0 | 1 | 1 | 6 | **1.4** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 84 | [RN] ColorPicker nativo | 0 | 1 | 1 | 6 | **1.4** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 85 | [RN] FileDiff nativo | 0 | 1 | 1 | 6 | **1.4** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 86 | [RN] ImageGeneration nativo (Skia) | 0 | 1 | 1 | 6 | **1.4** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 87 | [RN] OTP nativo (autofill de SMS) | 0 | 1 | 1 | 6 | **1.4** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 88 | [RN] TextAnimation nativo | 0 | 1 | 1 | 6 | **1.4** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 89 | [RN] ToolResult nativo | 0 | 1 | 1 | 6 | **1.4** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |
| 90 | [RN] VoiceOrb nativo (Skia) | 0 | 1 | 1 | 6 | **1.4** | D | Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. |

### Páginas/blocos (30)

| # | Item | U | C | F | R | NOTA | Faixa | Uso no app |
|---:|---|---:|---:|---:|---:|---:|:--:|---|
| 91 | FileUpload (fila com progresso / anexos) | 5 | 5.5 | 4 | 5 | **4.9** | D | Fase 3: importar plano (JSON/CSV/PDF): escolher arquivo → fila 'lendo… / pronto / erro, tentar de novo'. |
| 92 | ExpandableTabs | 2.5 | 6 | 6 | 6 | **4.6** | D | Referência para a NavBar inferior (rótulo só na aba ativa); não é navegação de rota. |
| 93 | MorphingSearch (chips + recentes) | 4 | 5 | 4 | 5 | **4.4** | D | Adicionar alimento: 'recentes' (porém o app usa IndexedDB, não localStorage). |
| 94 | OverflowActions | 2 | 6 | 6 | 6 | **4.4** | D | Opcional: ações do item da refeição. |
| 95 | AvailabilityScheduler | 3.5 | 5 | 3 | 5 | **4.0** | D | Plano: horários de refeição por dia da semana (se o plano tiver horários). |
| 96 | MorphingSearch (overlay) | 3 | 5 | 4 | 5 | **4.0** | D | Adicionar alimento: busca (ideia do campo que expande). |
| 97 | NotFound (índice dos 5 estilos) | 0.5 | 5.5 | 6 | 6 | **3.7** | D | Opcional. |
| 98 | NotFound – glitch | 0.5 | 5.5 | 6 | 6 | **3.7** | D | Rota desconhecida do HashRouter (opcional, sem efeito). |
| 99 | NotFound – magnetic | 0.5 | 5.5 | 6 | 6 | **3.7** | D | Rota desconhecida do HashRouter (opcional, sem efeito). |
| 100 | NotFound – spotlight | 0.5 | 5.5 | 6 | 6 | **3.7** | D | Rota desconhecida do HashRouter (opcional, sem efeito). |
| 101 | NotFound – stacked | 0.5 | 5.5 | 6 | 6 | **3.7** | D | Rota desconhecida do HashRouter (opcional, sem efeito). |
| 102 | NotFound – terminal | 0.5 | 5.5 | 6 | 6 | **3.7** | D | Rota desconhecida do HashRouter (opcional, sem efeito). |
| 103 | BloomMenu | 1 | 5.5 | 5 | 5 | **3.5** | D | Não usar. |
| 104 | NotificationStack | 1 | 5.5 | 5 | 5 | **3.5** | D | Não usar. |
| 105 | AttachmentUpload | 2 | 5 | 3 | 5 | **3.4** | D | Não usar. |
| 106 | ExpandableActionBar | 1 | 4.5 | 5 | 5 | **3.3** | D | Não usar. |
| 107 | CommandPalette | 1.5 | 5 | 3 | 5 | **3.2** | D | Não usar (sem teclado físico). |
| 108 | MorphingTabs | 1 | 5 | 4 | 5 | **3.2** | D | Não usar. |
| 109 | DynamicIsland | 1 | 5 | 3 | 5 | **3.0** | D | Marginal. |
| 110 | FeedbackWidget | 1 | 5 | 3 | 5 | **3.0** | D | Marginal. |
| 111 | CardFolder | 0.5 | 5 | 3 | 5 | **2.8** | D | Não usar. |
| 112 | ProjectFolder | 0.5 | 5 | 3 | 5 | **2.8** | D | Não usar. |
| 113 | CardDealer | 0 | 5 | 3 | 5 | **2.6** | D | Não usar. |
| 114 | PredictionMarket (ticket) | 0 | 5 | 3 | 5 | **2.6** | D | Não usar. |
| 115 | PredictionMarket cards | 0 | 5 | 3 | 5 | **2.6** | D | Não usar. |
| 116 | Sign Up Form | 0 | 5 | 3 | 5 | **2.6** | D | Não usar: app de 1 usuário sem login. |
| 117 | Swap multi-chain | 0 | 5 | 3 | 5 | **2.6** | D | Não usar. |
| 118 | KnockoutBracket (bandeiras via flagcdn.com) | 0 | 3 | 3 | 5 | **2.1** | D | Não usar. |
| 119 | KnockoutWheel (bandeiras via flagcdn.com) | 0 | 3 | 3 | 5 | **2.1** | D | Não usar. |
| 120 | WalletCard (avatares via api.dicebear.com) | 0 | 3 | 3 | 5 | **2.1** | D | Não usar. |

### Hooks e utilitários (23)

| # | Item | U | C | F | R | NOTA | Faixa | Uso no app |
|---:|---|---:|---:|---:|---:|---:|:--:|---|
| 121 | lib/touch.ts (TOUCH_GESTURE_CLASS, holdSelection, capturePointer…) | 9 | 9 | 8.5 | 9 | **8.9** | A | Base de todo long-press, arrasto e swipe do app (item da refeição, 'Comi', sheet). |
| 122 | components/charts/xy/scale.ts + path.ts (infra de gráfico sem dependências) | 8 | 9 | 9 | 9 | **8.6** | A | Progresso: base para escrever os próprios gráficos de peso/kcal em SVG leve, sem importar o LineChart inteiro. |
| 123 | lib/hooks/use-copy.ts | 8 | 9 | 9 | 9 | **8.6** | A | Chat: botão Copiar. |
| 124 | lib/scroll-lock.ts (useScrollLock) | 8 | 9 | 9 | 9 | **8.6** | A | BottomSheet/Substituição: impedir a página de rolar por baixo. |
| 125 | lib/ease.ts (tokens de movimento) | 8 | 9 | 8 | 9 | **8.4** | A | Arquivo de tokens de movimento do app (150–250 ms, ease-out). |
| 126 | lib/hooks/use-controllable.ts | 6 | 9 | 9 | 9 | **7.8** | B | Componentes novos do DS. |
| 127 | lib/command-search.ts (busca fuzzy sem acento) | 6 | 9 | 8.5 | 9 | **7.7** | B | Adicionar alimento: busca por 'feijao' achar 'Feijão', 'acai' → 'Açaí'. |
| 128 | lib/hooks/use-hover-capable.ts / use-touch-capable.ts | 5 | 9 | 9 | 9 | **7.4** | B | Condicionar efeitos de hover. |
| 129 | components/charts/xy/data-table.tsx + use-inspection + inspector (acessibilidade de gráficos) | 6.5 | 8 | 6.5 | 8 | **7.1** | B | Progresso: leitura por teclado/VoiceOver e toque para ver o valor do dia. |
| 130 | lib/hooks/use-focus-trap.ts | 5 | 8 | 8 | 8 | **6.8** | B | BottomSheet (se o do DS ainda não prender o foco). |
| 131 | lib/presence-gate.tsx | 5 | 8 | 8 | 8 | **6.8** | B | Sheets animados com saída (evita toque fantasma). |
| 132 | lib/hooks/use-listbox.ts / use-row-cursor.ts / use-on-open.ts | 4 | 9 | 7 | 9 | **6.6** | B | Lista de resultados da busca de alimentos. |
| 133 | lib/hooks/use-slider.ts | 5 | 8 | 7 | 8 | **6.6** | B | Sliders de meta. |
| 134 | lib/hooks/use-hover-gesture.ts / use-tap-gesture.ts | 2.5 | 9 | 8 | 9 | **6.2** | C | Só para overlays com hover. |
| 135 | lib/text-shimmer.ts | 5 | 5 | 8 | 8 | **6.1** | C | Chat. |
| 136 | lib/hooks/use-dismiss.ts / use-modal-scope.ts / layers.ts | 4 | 8 | 6 | 8 | **6.0** | C | Se houver sheets empilhados. |
| 137 | lib/utils.ts (cn = clsx + tailwind-merge) | 3 | 8 | 9 | 5 | **5.8** | C | Só se adotar Tailwind. |
| 138 | lib/color.ts | 0.5 | 9 | 9 | 9 | **5.6** | C | Não usar. |
| 139 | lib/i18n.tsx (useMessages / LocaleProvider) | 3 | 8 | 6 | 8 | **5.6** | C | Substituir por constantes pt-BR do app. |
| 140 | lib/theme-css.ts (tokens beUI) | 3 | 7 | 6 | 7 | **5.2** | C | Referência de como organizar tokens em um único arquivo. |
| 141 | lib/audio-context.ts + lib/sound.tsx + lib/sounds/engine.ts | 3 | 6 | 7 | 7 | **5.2** | C | Base de qualquer som (opcional). |
| 142 | lib/hooks/use-status-open.ts / use-favicon.ts | 0.5 | 7 | 8 | 8 | **4.8** | D | Não usar. |
| 143 | lib/tick-sound.ts / game-sounds.ts / book-sounds.ts | 1 | 6 | 6 | 6 | **4.0** | D | Só o tick do WheelPicker. |

### Chat e agente (22)

| # | Item | U | C | F | R | NOTA | Faixa | Uso no app |
|---:|---|---:|---:|---:|---:|---:|:--:|---|
| 144 | Message (linha de mensagem, grupo, avatar, digitando) | 9 | 6.5 | 6 | 8 | **7.6** | B | Chat: cada mensagem entra com pop-up curto saindo do canto; 'digitando' do agente com os três pontos. |
| 145 | MessageBubble (6 superfícies, mostrar mais) | 8 | 7 | 6.5 | 8 | **7.5** | B | Chat: bolhas (agente em card claro, minhas em verde claro); respostas longas com 'Mostrar mais'. |
| 146 | MessageScroller (segue a saída, solta ao rolar) | 9 | 6 | 5 | 7 | **7.2** | B | Chat: lista de mensagens com auto-rolagem durante o streaming e botão 'voltar ao fim'. |
| 147 | ApprovalCard (aprovação humana / perguntas) | 9 | 6 | 4.5 | 7 | **7.1** | B | Chat: proposta do agente → card com antes/depois (children) e botões Aprovar/Rejeitar; resultado vira 'Aprovado/Rejeitado' no próprio card. |
| 148 | ThinkingShimmer | 7 | 5 | 8 | 8 | **6.9** | B | Chat: enquanto o agente processa, antes do primeiro token. |
| 149 | StreamingResponse (resposta + ações ao concluir) | 6 | 6.5 | 5 | 7 | **6.1** | C | Chat: rodapé da resposta do agente (Copiar, Tentar de novo). |
| 150 | TodoList (plano do agente) | 5 | 6.5 | 6 | 7.5 | **6.0** | C | Chat: 'passos do plano' do agente (ler plano → calcular → propor). |
| 151 | PromptInput (composer do agente) | 8 | 4.5 | 3.5 | 6 | **5.9** | C | Chat: campo fixo acima do teclado, botão enviar/parar. |
| 152 | AgentActivity (passos, buscas, ferramentas) | 5 | 6.5 | 5.5 | 7 | **5.8** | C | Chat: transparência do agente ('Lendo seu plano… Calculando macros…'). |
| 153 | AgentProgress | 4 | 6 | 7.5 | 7.5 | **5.7** | C | Chat: 'Pensando… 8 s'. |
| 154 | ToolApproval (permitir uma vez / sempre / negar) | 5.5 | 5.5 | 5 | 4 | **5.2** | C | Chat: quando o agente quer aplicar mudança ao plano (parâmetros = campos antes/depois). |
| 155 | ReasoningText (frases que alternam) | 4 | 5 | 6 | 6 | **5.0** | C | Chat: 'Analisando seu plano…' alternando (opcional). |
| 156 | Citations | 2 | 6 | 6 | 7 | **4.6** | D | Possível para 'fonte do dado nutricional'. |
| 157 | ContextMeter | 2 | 5 | 3.5 | 5 | **3.5** | D | Só se o app expuser limite de contexto ao usuário. |
| 158 | FileDiff | 3 | 4.5 | 2 | 3 | **3.2** | D | Ideia 'antes/depois' (não o componente) para propostas. |
| 159 | VoiceNote | 1.5 | 4.5 | 3.5 | 5 | **3.2** | D | Só se houver ditado/voz (não previsto; exigiria rede). |
| 160 | ChatApp (shell de chat com sidebar) | 1.5 | 5 | 2 | 5 | **3.0** | D | Só os previews de composição (chat-preview.tsx) servem de exemplo. |
| 161 | ImageGeneration | 0 | 5 | 4 | 5 | **2.8** | D | Não usar. |
| 162 | ToolResult | 1.5 | 4.5 | 3 | 3 | **2.8** | D | Não usar. |
| 163 | AISidebar | 0 | 5 | 3 | 5 | **2.6** | D | Não usar. |
| 164 | VoiceOrb (WebGL) | 0.5 | 4 | 5 | 2.5 | **2.6** | D | Não usar. |
| 165 | CodeBlock (shiki) | 0.5 | 4.5 | 3 | 2 | **2.2** | D | Não usar. |

### Formulários (21)

| # | Item | U | C | F | R | NOTA | Faixa | Uso no app |
|---:|---|---:|---:|---:|---:|---:|:--:|---|
| 166 | AdaptiveStepper (stepper numérico com valor rolando) | 8 | 7 | 6 | 7 | **7.2** | B | Adicionar alimento / Substituição: porções (0,5 em 0,5) ou unidades; ao lado do campo de gramas. |
| 167 | Checkbox | 6 | 6 | 8 | 8 | **6.7** | B | Plano/Hoje: checklist de itens da refeição ('comi' por item), lista de substituições. |
| 168 | Switch | 6 | 6 | 8 | 8 | **6.7** | B | Perfil/Configurações: preferências (lembretes, unidade, mostrar kcal). |
| 169 | Input (rótulo, ícones, erro com shake, check de sucesso) | 5 | 7.5 | 7.5 | 8 | **6.6** | B | Campos de formulário do Perfil e importação; já existe Field/NumberInput no DS. |
| 170 | WheelPicker (tambor estilo iOS) | 6 | 6.5 | 6 | 6 | **6.1** | C | Entrada de peso (kg + decimal), gramas e horário de refeição no Perfil/Plano — parece o seletor nativo do iOS. |
| 171 | Radio Group | 4 | 6 | 8 | 8 | **5.9** | C | Perfil: objetivo (perder/manter/ganhar), sexo, nível de atividade. |
| 172 | RangeSlider – stepped (pontos de passo) | 5 | 6 | 6 | 6 | **5.6** | C | Ajuste de porção (0–200 g) e meta de peso/kcal em Perfil. |
| 173 | RangeSlider – ruler (régua) | 4 | 6 | 6 | 6 | **5.2** | C | Entrada de peso corporal (régua rolável) em Progresso/Perfil. |
| 174 | Combobox (busca com painel) | 5 | 5 | 4 | 5 | **4.8** | D | Adicionar alimento: busca de alimento (a lógica de lista ativa/filtragem é o aproveitável). |
| 175 | RangeSlider – bubble | 3 | 6 | 6 | 6 | **4.8** | D | Opcional: balão com valor durante o arrasto (útil no iPhone, onde o dedo cobre o valor). |
| 176 | RangeSlider – inline | 3 | 6 | 6 | 6 | **4.8** | D | Opcional: ajuste rápido de quantidade. |
| 177 | ColorSelector | 1 | 6 | 8 | 7 | **4.6** | D | Não usar. |
| 178 | Select (painel que desdobra do gatilho) | 3 | 5 | 5 | 6 | **4.4** | D | Não usar: o <select> nativo do iOS (roda) é melhor; o DS já tem Select. |
| 179 | RangeSlider – fluid | 2 | 6 | 6 | 5 | **4.3** | D | Não usar (decorativo). |
| 180 | DateRangePicker (intervalo e data única) | 4 | 5 | 3 | 4 | **4.1** | D | Progresso: filtro de período (7/30/90 dias). Chips de preset do DS bastam; o DateInput já existe. |
| 181 | Multi Select (chips removíveis) | 3 | 5 | 4 | 5 | **4.0** | D | Perfil: restrições/alergias (opcional). |
| 182 | OTP Input | 0 | 6 | 7 | 7 | **4.0** | D | Não usar: sem login. |
| 183 | Select Morph | 2 | 5 | 5 | 5 | **3.8** | D | Não usar. |
| 184 | ArcPicker | 1.5 | 5.5 | 5 | 5 | **3.7** | D | Não usar. |
| 185 | RangeSlider – wave | 1 | 5.5 | 6 | 5 | **3.7** | D | Não usar. |
| 186 | ColorPicker | 0.5 | 5 | 4 | 5 | **3.0** | D | Não usar (tema claro único, sem cores customizáveis). |

### Micro-interações (21)

| # | Item | U | C | F | R | NOTA | Faixa | Uso no app |
|---:|---|---:|---:|---:|---:|---:|:--:|---|
| 187 | CopyButton | 8 | 7 | 7 | 7 | **7.4** | B | Chat: botão Copiar nas mensagens do agente (rótulo 'Copiar' → 'Copiado'). |
| 188 | StatusIcon (ícone que morfa entre estados) | 6 | 7 | 8 | 8 | **7.0** | B | Indicador 'salvo / salvando / erro' no Perfil, na importação (fase 3) e no estado da mensagem do chat. |
| 189 | AddToCart (botão que vira stepper) | 7.5 | 6 | 6 | 7 | **6.8** | B | Hoje/Adicionar alimento: tocar em 'Adicionar' vira stepper de porções na própria linha; − no valor 1 vira lixeira. |
| 190 | DeleteButton (confirmar no lugar) | 6 | 6.5 | 6.5 | 7 | **6.4** | C | Excluir item/refeição: confirmação inline como alternativa a modal; combina com Snackbar 'Desfazer'. |
| 191 | MessageStatus | 4.5 | 7 | 7.5 | 7 | **6.1** | C | Chat: estados da minha mensagem (enviando/enviada/falhou) — 'lida' não se aplica. |
| 192 | SendButton | 4.5 | 6.5 | 6.5 | 6 | **5.6** | C | Chat: botão enviar (estado enviando). |
| 193 | Confetti (canvas imperativo) | 3 | 6.5 | 9 | 6 | **5.5** | C | Opcional: dia fechado dentro da meta (uma vez por dia, sem repetir). |
| 194 | BookmarkButton | 3 | 6.5 | 7 | 7 | **5.3** | C | Favoritar alimento (estrela/marcador). |
| 195 | ClickBurst | 2 | 7 | 8.5 | 6 | **5.2** | C | Opcional ao marcar 'Comi' (decorativo). |
| 196 | DownloadButton | 3 | 6.5 | 7 | 6 | **5.1** | C | Configurações: exportar backup (JSON) com progresso. |
| 197 | NotificationBell | 1.5 | 6 | 7 | 6 | **4.4** | D | Se houver lembretes (não previsto). |
| 198 | StarRating | 1.5 | 6 | 7 | 6 | **4.4** | D | Opcional: avaliar a refeição (não previsto). |
| 199 | LikeButton | 1 | 6.5 | 7 | 6 | **4.3** | D | Não usar (sem social). |
| 200 | LockToggle | 1 | 6 | 7 | 6 | **4.2** | D | Não usar. |
| 201 | RefreshButton | 1 | 6 | 7 | 6 | **4.2** | D | Não usar. |
| 202 | FollowButton | 0.5 | 6 | 7 | 6 | **4.0** | D | Não usar. |
| 203 | MuteToggle | 0.5 | 6 | 7 | 6 | **4.0** | D | Possível em Configurações (sons) se adotar sons. |
| 204 | PollVote | 0.5 | 6 | 7 | 6 | **4.0** | D | Não usar. |
| 205 | UpvoteButton | 0 | 6 | 7 | 6 | **3.8** | D | Não usar. |
| 206 | ShareButton | 1 | 5.5 | 6 | 5 | **3.7** | D | Não usar. |
| 207 | ReactionPicker | 1 | 5.5 | 5 | 5 | **3.5** | D | Não usar. |

### Navegação e containers (19)

| # | Item | U | C | F | R | NOTA | Faixa | Uso no app |
|---:|---|---:|---:|---:|---:|---:|:--:|---|
| 208 | Collapsible | 7 | 7 | 7.5 | 8 | **7.3** | B | Hoje: expandir cartão de refeição para ver itens; Plano: opções da refeição; Chat: bolha longa ('Mostrar mais'). |
| 209 | Tabs (pill/segment/underline com indicador deslizante) | 6 | 7 | 5 | 7 | **6.2** | C | Tabs segmentado de Progresso (7d/30d/90d) e do Plano: só ganha o indicador deslizante. |
| 210 | Alert | 4 | 7 | 7 | 8 | **6.0** | C | O DS já tem Notice; copiar a saída animada (altura + opacidade) para dispensar avisos. |
| 211 | Card (partes, selecionável) | 3 | 7 | 8 | 8 | **5.8** | C | O DS já tem Card; só o estado selecionável com pressão pode inspirar as opções de refeição no Plano. |
| 212 | BouncyAccordion | 3 | 6.5 | 7 | 6 | **5.1** | C | Plano: lista de refeições (mas o 'bouncy' é decorativo; use Collapsible). |
| 213 | Dock (pílula ativa deslizante) | 3 | 6 | 7 | 6 | **5.0** | C | NavBar inferior: indicador da aba ativa deslizando. |
| 214 | AspectRatio | 0.5 | 7 | 8 | 8 | **4.8** | D | Não usar. |
| 215 | BounceSidebar | 1.5 | 6 | 6 | 6 | **4.2** | D | Ideia para o marcador da NavBar (decorativo demais). |
| 216 | Pagination | 0.5 | 6 | 7 | 7 | **4.2** | D | Não usar. |
| 217 | SharedLayoutBackground | 1 | 4 | 7 | 6 | **3.7** | D | Não usar. |
| 218 | FileTree | 0 | 6 | 6 | 6 | **3.6** | D | Não usar. |
| 219 | Table (editable) | 2.5 | 5 | 3 | 5 | **3.6** | D | Não usar. |
| 220 | Table virtualizada (data / editable / async) | 2.5 | 5 | 3 | 5 | **3.6** | D | Eventual histórico em tabela (Configurações); a lista de cards basta. |
| 221 | Breadcrumb | 0 | 5 | 6 | 6 | **3.4** | D | Não usar. |
| 222 | Table (async) | 1.5 | 5 | 3 | 5 | **3.2** | D | Não usar (dados locais). |
| 223 | ImageViewer (lightbox morfante) | 1 | 5 | 3 | 5 | **3.0** | D | Não usar (zoom é proibido no app). |
| 224 | InfiniteMasonry | 0.5 | 5 | 4 | 5 | **3.0** | D | Não usar. |
| 225 | PreviewRail | 0.5 | 4 | 5 | 5 | **3.0** | D | Não usar (hover). |
| 226 | AnimatedSidebar | 0 | 6 | 3 | 5 | **2.9** | D | Não usar: app usa NavBar inferior. |

### Gráficos (17)

| # | Item | U | C | F | R | NOTA | Faixa | Uso no app |
|---:|---|---:|---:|---:|---:|---:|:--:|---|
| 227 | LineChart (linha/área, séries, cruzeta) | 9 | 7 | 5 | 7 | **7.4** | B | Progresso: peso diário + média móvel (2 séries; dias sem pesagem viram lacuna). |
| 228 | Sparkline | 7 | 7 | 6.5 | 7.5 | **7.0** | B | Hoje/Progresso: mini-tendência de peso e kcal dentro de cards. |
| 229 | DonutChart (segmentos, centro e legenda ligados) | 7 | 7 | 6 | 7 | **6.8** | B | Progresso/Hoje: distribuição P/C/G em % (com rótulos). |
| 230 | BarChart (agrupado/empilhado/horizontal) | 8 | 6.5 | 4.5 | 6.5 | **6.7** | B | Progresso: kcal por dia da semana (com linha de meta a adicionar) e proteína diária. |
| 231 | CompositionChart (empilhado 100%) | 6 | 6 | 4.5 | 6 | **5.7** | C | Progresso: divisão de macros por dia (P/C/G somando 100%). |
| 232 | HeatCalendar (calendário de intensidade) | 6 | 5.5 | 4 | 6 | **5.5** | C | Progresso: constância (dias que bateu a meta) nas últimas 12 semanas. |
| 233 | StatusBar (histórico de status) | 5 | 6 | 4.5 | 6 | **5.3** | C | Progresso: 'dias dentro/fora da meta' dos últimos 30 dias. |
| 234 | PriceTargetFan | 3 | 6 | 3.5 | 5.5 | **4.2** | D | Progresso: peso real + faixa de trajetória até o objetivo (ideia boa, adaptação grande). |
| 235 | ReturnsCalendar | 2 | 6 | 4 | 6 | **4.0** | D | Adaptável a 'variação de peso mensal'; baixa prioridade. |
| 236 | Treemap | 1.5 | 6 | 4 | 6 | **3.8** | D | Não usar. |
| 237 | FunnelChart | 1 | 6 | 4 | 6 | **3.6** | D | Não usar. |
| 238 | BumpChart | 0.5 | 6 | 4 | 6 | **3.4** | D | Não usar. |
| 239 | CandlestickChart | 0 | 6 | 5 | 6 | **3.4** | D | Não usar. |
| 240 | OrderBook | 0 | 6 | 5 | 6 | **3.4** | D | Não usar. |
| 241 | SankeyChart | 0.5 | 6 | 4 | 6 | **3.4** | D | Não usar. |
| 242 | LiquidityHeatmap | 0 | 6 | 4 | 6 | **3.2** | D | Não usar. |
| 243 | VolumeProfile | 0 | 6 | 4 | 6 | **3.2** | D | Não usar. |

### Decorativo (16)

| # | Item | U | C | F | R | NOTA | Faixa | Uso no app |
|---:|---|---:|---:|---:|---:|---:|:--:|---|
| 244 | ScrollReveal | 1.5 | 6.5 | 7.5 | 6 | **4.6** | D | Possível em Progresso (cards entrando); baixa prioridade. |
| 245 | ScrollProgress | 1 | 6 | 7 | 6 | **4.2** | D | Não usar. |
| 246 | BeforeAfterSlider | 1 | 6.5 | 6 | 6 | **4.1** | D | Só se o app ganhar fotos de progresso (não previsto). |
| 247 | QRCode animado | 0.5 | 6 | 6 | 6 | **3.8** | D | Não usar. |
| 248 | Marquee | 0 | 5 | 7 | 5 | **3.4** | D | Não usar. |
| 249 | TiltCard | 0 | 4 | 8 | 5 | **3.4** | D | Não usar. |
| 250 | Parallax | 0 | 5 | 7 | 4 | **3.3** | D | Não usar. |
| 251 | ScrollTo | 1 | 4 | 6 | 4 | **3.2** | D | Não usar. |
| 252 | Timeline | 1 | 5 | 4 | 5 | **3.2** | D | Não usar. |
| 253 | CylinderCarousel | 0.5 | 5 | 5 | 4 | **3.1** | D | Não usar. |
| 254 | Bookshelf | 0 | 5 | 5 | 5 | **3.0** | D | Não usar. |
| 255 | AvatarGroup | 0 | 4 | 5 | 5 | **2.8** | D | Não usar. |
| 256 | ShaderBackground (WebGL) | 0 | 4 | 6 | 1 | **2.4** | D | Não usar: dependência pesada, WebGL, decorativo. |
| 257 | WaveReveal | 0.5 | 3 | 3 | 3 | **2.0** | D | Não usar. |
| 258 | SmoothScroll (Lenis) | 0 | 2 | 5 | 2 | **1.8** | D | Não usar: briga com a rolagem nativa/momentum do iOS e com overscroll-behavior:none. |
| 259 | ThemeToggle (View Transitions) | 0 | 2 | 4 | 3 | **1.8** | D | Não usar: tema claro único; injeta <style> (bloqueado por style-src 'self'). |

### Texto e números (12)

| # | Item | U | C | F | R | NOTA | Faixa | Uso no app |
|---:|---|---:|---:|---:|---:|---:|:--:|---|
| 260 | AnimatedNumber (count-up) | 7 | 8 | 9 | 8 | **7.8** | B | Hoje: kcal restantes no centro do Ring; Progresso: valores de resumo (média da semana). |
| 261 | NumberTicker (dígitos que rolam) | 6 | 7 | 7 | 6.5 | **6.5** | B | Hoje: kcal e macros ao adicionar um alimento (os dígitos rolam por ≈250 ms). |
| 262 | TextShimmer | 6 | 5 | 7.5 | 8 | **6.4** | C | Chat: indicador 'Pensando…' do agente. |
| 263 | DigitSwap | 5 | 7 | 7 | 7 | **6.2** | C | Contador de porções (usado pelo AdaptiveStepper). |
| 264 | ActionSwap (base) | 3 | 6 | 7 | 6 | **5.0** | C | Troca de rótulos de botões (mas TextMorph cobre). |
| 265 | ActionSwap Blur | 2.5 | 6 | 7.5 | 6 | **4.9** | D | Opcional. |
| 266 | ActionSwap Cascade | 2.5 | 6 | 7.5 | 6 | **4.9** | D | Opcional. |
| 267 | ActionSwap Roll | 2.5 | 6 | 7.5 | 6 | **4.9** | D | Opcional. |
| 268 | TextCascade | 2 | 6.5 | 7 | 6 | **4.7** | D | Opcional em trocas de rótulo. |
| 269 | TextReveal | 2 | 6.5 | 7 | 6 | **4.7** | D | Possível para texto de resposta do agente (mas custo por palavra alto). |
| 270 | TextScramble | 0.5 | 6 | 7 | 6 | **4.0** | D | Não usar. |
| 271 | ChromaticTextReveal | 0.5 | 6 | 7 | 5 | **3.9** | D | Não usar. |

### Overlays (11)

| # | Item | U | C | F | R | NOTA | Faixa | Uso no app |
|---:|---|---:|---:|---:|---:|---:|:--:|---|
| 272 | BottomSheet (arrastável, snap points) | 6 | 5.5 | 6 | 6 | **5.9** | C | Substituição de alimento e Adicionar alimento: já existe BottomSheet no DS — usar como referência de arrasto/snap/scroll lock. |
| 273 | ContextMenu (long-press, 520 ms) | 5 | 6 | 5 | 6 | **5.4** | C | Hoje: segurar um item da refeição → Substituir / Editar quantidade / Excluir (atalho; deve existir também botão '⋯' visível). |
| 274 | AnimatedToastStack (ilha de toasts) | 4 | 5 | 3 | 5 | **4.2** | D | O DS já tem Snackbar com 'Desfazer' — só o hook de timers (pausar com a aba oculta) e o 'loading→sucesso' interessam. |
| 275 | Drawer (lateral) | 1 | 6 | 7 | 6 | **4.2** | D | Não usar (padrão do app é sheet inferior). |
| 276 | DropdownMenu | 3 | 5.5 | 4 | 5 | **4.1** | D | Menu '⋯' do item — melhor como BottomSheet no iPhone. |
| 277 | MorphingModal | 2 | 5.5 | 6 | 5 | **4.1** | D | Fluxo de várias etapas da importação (fase 3) — mas BottomSheet resolve. |
| 278 | Tooltip (hover/foco/toque) | 3 | 5.5 | 4 | 5 | **4.1** | D | Eventual explicação de macros (P/C/G) ao tocar; no mobile prefira texto visível. |
| 279 | Popover Morph | 2 | 5.5 | 5 | 6 | **4.1** | D | Não usar. |
| 280 | PullToRefresh | 2 | 5 | 6 | 5 | **4.0** | D | Nada: app 100% offline; com overscroll-behavior:none a lib não ajuda em sincronizar. |
| 281 | CenterMorphModal | 1 | 5 | 3 | 5 | **3.0** | D | Não usar. |
| 282 | Popover gooey | 0.5 | 4 | 5 | 3 | **2.7** | D | Não usar: filtro SVG gooey é pesado no iOS. |

### Botões e confirmação (8)

| # | Item | U | C | F | R | NOTA | Faixa | Uso no app |
|---:|---|---:|---:|---:|---:|---:|:--:|---|
| 283 | HoldActionButton (apertar e segurar) | 8 | 7.5 | 7 | 7 | **7.5** | B | Hoje, cartão da refeição: 'Comi' com atalho de segurar (≈500–600 ms, não 1600 ms) e, com duração maior (≈800–1000 ms), ações destrutivas (excluir item, zerar dia). Tela Substituição: confirmar troca. |
| 284 | Button (base, spring de pressão) | 5 | 7 | 7 | 8 | **6.4** | C | Polimento do Button do design system (feedback de pressão com mola) em todas as telas. |
| 285 | SlideActionButton (deslizar para confirmar) | 4 | 8 | 7 | 8 | **6.2** | C | Ações raras e destrutivas em Perfil/Configurações: 'Apagar todos os dados', 'Importar e substituir plano' (fase 3). |
| 286 | StatefulButton (idle → loading → sucesso/erro) | 5 | 6.5 | 6.5 | 7 | **6.0** | C | Botão 'Enviar' do chat e 'Salvar' do Perfil com estado de envio/salvo/erro. |
| 287 | ExpandableControl (ExpandableButton / ExpandableChip) | 3 | 6.5 | 7.5 | 7 | **5.4** | C | Plano: chip de opção de refeição que revela 'trocar/remover' ao tocar. |
| 288 | MetallicButton | 0.5 | 5 | 7 | 6 | **3.8** | D | Não usar: estética incompatível com o tema claro minimalista. |
| 289 | ExpandingArrowButton (CTA com seta que expande) | 1 | 4 | 7 | 6 | **3.7** | D | Não usar: efeito decorativo de hover, sem equivalente no toque. |
| 290 | MagneticButton | 0.5 | 3 | 7 | 6 | **3.3** | D | Não usar: puro efeito de cursor. |

### Cassino/jogos (7)

| # | Item | U | C | F | R | NOTA | Faixa | Uso no app |
|---:|---|---:|---:|---:|---:|---:|:--:|---|
| 291 | Crash (avião) | 0 | 4 | 1 | 4 | **1.8** | D | Não usar: jogo de azar, nada a ver com o app. |
| 292 | Crash – balão | 0 | 4 | 1 | 4 | **1.8** | D | Não usar: jogo de azar, nada a ver com o app. |
| 293 | Crash – torre | 0 | 4 | 1 | 4 | **1.8** | D | Não usar: jogo de azar, nada a ver com o app. |
| 294 | Mines | 0 | 4 | 1 | 4 | **1.8** | D | Não usar: jogo de azar, nada a ver com o app. |
| 295 | Plinko | 0 | 4 | 1 | 4 | **1.8** | D | Não usar: jogo de azar, nada a ver com o app. |
| 296 | Slide | 0 | 4 | 1 | 4 | **1.8** | D | Não usar: jogo de azar, nada a ver com o app. |
| 297 | casino/game-parts + crash-parts | 0 | 4 | 1 | 4 | **1.8** | D | Não usar. |

### Internos reutilizáveis (4)

| # | Item | U | C | F | R | NOTA | Faixa | Uso no app |
|---:|---|---:|---:|---:|---:|---:|:--:|---|
| 298 | IconSwap | 5.5 | 7 | 9 | 8 | **7.0** | B | Botão Copiar (copy → check), Comi → check. |
| 299 | ClipResizeFrame | 6 | 6.5 | 6.5 | 7 | **6.4** | C | Cards de proposta que mudam de altura (antes/depois) e itens expansíveis. |
| 300 | AgentDisclosure | 3.5 | 6.5 | 6 | 7 | **5.3** | C | Base interna. |
| 301 | Magnetic / Liquid / TooltipSurface / popover-position / menu-item-highlight / use-menu-navigation | 1 | 5 | 5 | 5 | **3.4** | D | Não usar. |

### Feedback e status (3)

| # | Item | U | C | F | R | NOTA | Faixa | Uso no app |
|---:|---|---:|---:|---:|---:|---:|:--:|---|
| 302 | TextMorph | 5 | 6.5 | 8 | 7 | **6.3** | C | Botão de ação: 'Comi' → 'Registrado'; 'Aprovar' → 'Aprovado'. |
| 303 | Loader (17 variantes) | 4 | 7 | 7 | 7 | **5.8** | C | Chat: indicador de carregamento / importação; só 'spinner' e 'dots'. |
| 304 | AnimatedBadge | 4 | 6 | 7 | 7 | **5.6** | C | Chips de status ('No plano', 'Acima da meta'); sempre com rótulo. |

### Listas e reordenação (3)

| # | Item | U | C | F | R | NOTA | Faixa | Uso no app |
|---:|---|---:|---:|---:|---:|---:|:--:|---|
| 305 | SortableList (reordenar com desfazer) | 8 | 6.5 | 6.5 | 7 | **7.2** | B | Plano: reordenar refeições e opções; Perfil: ordem de favoritos. |
| 306 | SortableStack (alias de SortableList) | 8 | 6.5 | 6.5 | 7 | **7.2** | B | Igual ao SortableList — é DUPLICATA (mesmo código). |
| 307 | SwipeableList (deslizar para revelar ações) | 8 | 6 | 6.5 | 7 | **7.1** | B | Hoje: itens de refeição — deslizar para a esquerda = Substituir/Excluir (com Snackbar 'Desfazer'). |

## 6. Fichas curtas por componente

Itens com U ≤ 1 e sem uso têm ficha mínima. Campos completos (arquivos, dependências com peso, técnica, API, a11y/toque, evidência) estão no `audit.json`.


### Som

**#1 Check Sound** — 5.7 (C) · U4 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (check); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Marcar 'Comi' (junto do visual). Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#2 Success Sound** — 5.7 (C) · U4 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (success); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Confirmar importação/aplicar proposta. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#3 Receive Sound** — 5.5 (C) · U3.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (receive); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Chegada da resposta do agente (opcional). Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#4 Send Sound** — 5.5 (C) · U3.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (send); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Enviar mensagem no chat (opcional). Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#5 Copy Sound** — 5.3 (C) · U3 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (copy); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Copiar resposta do agente. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#6 Sound Kit (49 sons + useSound + SoundProvider)** — 5.2 (C) · U3 C6 F7 R7 · evidência L2
- O que é: Pacote completo dos sons com provider de volume/mute. Uso: Configurações: 'Sons' (desligado por padrão). Riscos: 1,3 mil linhas, sem dependências; sons de iOS dependem do botão de silêncio.

**#7 Bubble Sound** — 5.1 (C) · U2.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (bubble); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Mensagem recebida no chat. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#8 Chime Sound** — 5.1 (C) · U2.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (chime); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Meta do dia cumprida (raro). Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#9 Delete Sound** — 5.1 (C) · U2.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (delete); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Excluir item (com Desfazer). Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#10 Error Sound** — 5.1 (C) · U2.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (error); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Erro de importação. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#11 Toggle Sound** — 5.1 (C) · U2.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (toggle); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Switch em Configurações. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#12 Close Sound** — 4.9 (D) · U2 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (close); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#13 Notify Sound** — 4.9 (D) · U2 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (notify); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#14 Open Sound** — 4.9 (D) · U2 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (open); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#15 Pop Sound** — 4.9 (D) · U2 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (pop); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#16 Press Sound** — 4.9 (D) · U2 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (press); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#17 Select Sound** — 4.9 (D) · U2 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (select); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#18 Switch Sound** — 4.9 (D) · U2 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (switch); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#19 Tap Sound** — 4.9 (D) · U2 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (tap); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#20 Tick Sound** — 4.9 (D) · U2 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (tick); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#21 Trash Sound** — 4.9 (D) · U2 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (trash); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#22 Warning Sound** — 4.9 (D) · U2 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (warning); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#23 Bell Sound** — 4.7 (D) · U1.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (bell); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#24 Burst Sound** — 4.7 (D) · U1.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (burst); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#25 Buzz Sound** — 4.7 (D) · U1.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (buzz); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#26 Collapse Sound** — 4.7 (D) · U1.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (collapse); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#27 Dismiss Sound** — 4.7 (D) · U1.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (dismiss); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#28 Drop Sound** — 4.7 (D) · U1.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (drop); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#29 Expand Sound** — 4.7 (D) · U1.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (expand); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#30 Lift Sound** — 4.7 (D) · U1.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (lift); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#31 Navigate Sound** — 4.7 (D) · U1.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (navigate); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#32 Swipe Sound** — 4.7 (D) · U1.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (swipe); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#33 Type Sound** — 4.7 (D) · U1.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (type); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Opcional como reforço de feedback; baixa prioridade. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#34 Heart Sound** — 4.5 (D) · U1 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (heart); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Não usar. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#35 Ping Sound** — 4.5 (D) · U1 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (ping); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Não usar. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#36 Refresh Sound** — 4.5 (D) · U1 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (refresh); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Não usar. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#37 Snap Sound** — 4.5 (D) · U1 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (snap); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Não usar. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#38 Star Sound** — 4.5 (D) · U1 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (star); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Não usar. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#39 Timer Sound** — 4.5 (D) · U1 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (timer); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Não usar. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#40 Camera Sound** — 4.3 (D) · U0.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (camera); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Não usar. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#41 Coin Sound** — 4.3 (D) · U0.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (coin); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Não usar. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#42 Connect Sound** — 4.3 (D) · U0.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (connect); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Não usar. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#43 Disconnect Sound** — 4.3 (D) · U0.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (disconnect); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Não usar. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#44 Dock Sound** — 4.3 (D) · U0.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (dock); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Não usar. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#45 Lock Sound** — 4.3 (D) · U0.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (lock); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Não usar. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#46 Reveal Sound** — 4.3 (D) · U0.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (reveal); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Não usar. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#47 Shutter Sound** — 4.3 (D) · U0.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (shutter); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Não usar. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#48 Unlock Sound** — 4.3 (D) · U0.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (unlock); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Não usar. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.

**#49 Whisper Sound** — 4.3 (D) · U0.5 C6 F7.5 R7 · evidência L3
- O que é: Som sintetizado por Web Audio (whisper); ~20 linhas de receita sobre o motor compartilhado, sem arquivos de áudio. Uso: Não usar. Riscos: No iPhone o som some com o botão de silêncio (WebKit; não testado) e exige gesto do usuário; feedback tátil real (vibrate) não existe em iOS Safari.


### React Native (referência)

**#50 [RN] Keypad numérico nativo — ideia para entrada de peso/gramas** — 2.4 (D) · U2.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'keypad' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#51 [RN] Button nativo (mola, ripple, estados)** — 2.0 (D) · U1.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'button' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#52 [RN] SlideButton nativo** — 2.0 (D) · U1.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'slide-button' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#53 [RN] SwipeableList nativo (referência de gesto)** — 2.0 (D) · U1.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'swipeable-list' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#54 [RN] Toast nativo (usa expo-haptics: referência de háptico)** — 2.0 (D) · U1.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'toast' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#55 [RN] ToolApproval nativo ('segure para permitir')** — 2.0 (D) · U1.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'tool-approval' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#56 [RN] ApprovalCard nativo** — 1.8 (D) · U1 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'approval-card' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#57 [RN] ExpandableControl nativo** — 1.8 (D) · U1 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'expandable-control' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#58 [RN] Menu pull-down nativo** — 1.8 (D) · U1 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'menu' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#59 [RN] Message nativo** — 1.8 (D) · U1 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'message' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#60 [RN] MessageBubble nativo** — 1.8 (D) · U1 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'message-bubble' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#61 [RN] MessageScroller nativo** — 1.8 (D) · U1 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'message-scroller' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#62 [RN] PromptInput nativo** — 1.8 (D) · U1 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'prompt-input' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#63 [RN] RangeSlider nativo** — 1.8 (D) · U1 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'range-slider' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#64 [RN] Acordeão nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'bouncy-accordion' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#65 [RN] AgentActivity nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'agent-activity' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#66 [RN] Alert nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'alert' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#67 [RN] AnimatedBadge nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'animated-badge' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#68 [RN] Card nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'card' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#69 [RN] Checkbox nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'checkbox' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#70 [RN] Input nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'input' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#71 [RN] Loader nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'loader' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#72 [RN] LoadingStates nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'loading-states' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#73 [RN] MorphingModal nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'morphing-modal' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#74 [RN] MultiSelect nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'multi-select' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#75 [RN] Number nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'number' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#76 [RN] Radio nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'radio' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#77 [RN] Select nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'select' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#78 [RN] StreamingResponse nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'streaming-response' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#79 [RN] Switch nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'switch' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#80 [RN] Tabs nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'tabs' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#81 [RN] TodoList nativo** — 1.6 (D) · U0.5 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'todo-list' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#82 [RN] Citations nativo** — 1.4 (D) · U0 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'citations' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#83 [RN] CodeBlock nativo** — 1.4 (D) · U0 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'code-block' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#84 [RN] ColorPicker nativo** — 1.4 (D) · U0 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'color-picker' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#85 [RN] FileDiff nativo** — 1.4 (D) · U0 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'file-diff' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#86 [RN] ImageGeneration nativo (Skia)** — 1.4 (D) · U0 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'image-generation' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#87 [RN] OTP nativo (autofill de SMS)** — 1.4 (D) · U0 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'otp-input' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#88 [RN] TextAnimation nativo** — 1.4 (D) · U0 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'text-animation' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#89 [RN] ToolResult nativo** — 1.4 (D) · U0 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'tool-result' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.

**#90 [RN] VoiceOrb nativo (Skia)** — 1.4 (D) · U0 C1 F1 R6 · evidência L3
- O que é: Versão React Native/Expo do componente 'voice-orb' (código em lib/native/catalog.json, Reanimated + Gesture Handler + Uniwind). Uso: Não usar o código (não roda em PWA web); só como referência de comportamento/gesto. Riscos: Dependências nativas (Reanimated, Skia, Expo) inexistentes na web.


### Páginas/blocos

**#91 FileUpload (fila com progresso / anexos)** — 4.9 (D) · U5 C5.5 F4 R5 · evidência L2
- O que é: Dropzone com botão 'Browse' e fila com progresso, retry e remoção; variante de anexos (links, áudio, mídia).
- Arquivos: `components/motion/file-upload.tsx`, `components/motion/attachment-upload.tsx` (+26 de apoio; 4218 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion + <input type=file>; arrastar/soltar. · API: value/onValueChange, onFilesAdded, accept, multiple, maxFiles, variant, labels.
- A11y/toque: Input de arquivo real; drag&drop irrelevante no iPhone.
- Usar em: Fase 3: importar plano (JSON/CSV/PDF): escolher arquivo → fila 'lendo… / pronto / erro, tentar de novo'.
- Adaptação: Usar só a fila (progresso/retry) com picker; o parse é local (sem upload).
- Riscos: 4,2 mil linhas no fecho; dropzone inútil no mobile.

**#92 ExpandableTabs** — 4.6 (D) · U2.5 C6 F6 R6 · evidência L2
- O que é: Barra de ícones em que a aba ativa vira pílula com rótulo e abre painel acima.
- Arquivos: `components/motion/expandable-tabs.tsx` (+5 de apoio; 863 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react layout + blur. · API: items, value, onValueChange.
- A11y/toque: Botões h-9 (36 px).
- Usar em: Referência para a NavBar inferior (rótulo só na aba ativa); não é navegação de rota.
- Adaptação: Se usar: alvo 48 px e safe-area-inset-bottom.
- Riscos: Painel acima ≠ navegação.

**#93 MorphingSearch (chips + recentes)** — 4.4 (D) · U4 C5 F4 R5 · evidência L3
- O que é: Busca com chips de sugestão e recentes em localStorage opcional.
- Arquivos: `components/motion/morphing-search-chips.tsx` (+9 de apoio; 1368 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: idem + localStorage (opt-in). · API: persist.
- A11y/toque: —
- Usar em: Adicionar alimento: 'recentes' (porém o app usa IndexedDB, não localStorage).
- Adaptação: Trocar a persistência para Dexie.
- Riscos: localStorage opt-in.

**#94 OverflowActions** — 4.4 (D) · U2 C6 F6 R6 · evidência L3
- O que é: Trilho de ações com extras que se abrem.
- Arquivos: `components/motion/overflow-actions.tsx` (+4 de apoio; 607 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion. · API: —
- A11y/toque: —
- Usar em: Opcional: ações do item da refeição.
- Adaptação: —
- Riscos: —

**#95 AvailabilityScheduler** — 4.0 (D) · U3.5 C5 F3 R5 · evidência L3
- O que é: Editor semanal: cada dia alterna disponível/indisponível, faixas de horário, copiar para outros dias.
- Arquivos: `components/motion/availability-scheduler/index.tsx` (+37 de apoio; 5431 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion + floating-ui. · API: —
- A11y/toque: Teclado.
- Usar em: Plano: horários de refeição por dia da semana (se o plano tiver horários).
- Adaptação: Reusar só o padrão 'copiar horários'.
- Riscos: 5,4 mil linhas no fecho.

**#96 MorphingSearch (overlay)** — 4.0 (D) · U3 C5 F4 R5 · evidência L3
- O que é: Campo/ícone que vira superfície de resultados.
- Arquivos: `components/motion/morphing-search.tsx` (+7 de apoio; 1193 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: layout + backdrop-blur-xl; visualViewport. · API: —
- A11y/toque: Atalho de teclado.
- Usar em: Adicionar alimento: busca (ideia do campo que expande).
- Adaptação: —
- Riscos: Blur pesado.

**#97 NotFound (índice dos 5 estilos)** — 3.7 (D) · U0.5 C5.5 F6 R6 · evidência L3
- O que é: Agrupador das páginas 404. Uso: Opcional. Riscos: —

**#98 NotFound – glitch** — 3.7 (D) · U0.5 C5.5 F6 R6 · evidência L3
- O que é: Página 404 estilo glitch. Uso: Rota desconhecida do HashRouter (opcional, sem efeito). Riscos: Decorativo.

**#99 NotFound – magnetic** — 3.7 (D) · U0.5 C5.5 F6 R6 · evidência L3
- O que é: Página 404 estilo magnetic. Uso: Rota desconhecida do HashRouter (opcional, sem efeito). Riscos: Decorativo.

**#100 NotFound – spotlight** — 3.7 (D) · U0.5 C5.5 F6 R6 · evidência L3
- O que é: Página 404 estilo spotlight. Uso: Rota desconhecida do HashRouter (opcional, sem efeito). Riscos: Decorativo.

**#101 NotFound – stacked** — 3.7 (D) · U0.5 C5.5 F6 R6 · evidência L3
- O que é: Página 404 estilo stacked. Uso: Rota desconhecida do HashRouter (opcional, sem efeito). Riscos: Decorativo.

**#102 NotFound – terminal** — 3.7 (D) · U0.5 C5.5 F6 R6 · evidência L3
- O que é: Página 404 estilo terminal. Uso: Rota desconhecida do HashRouter (opcional, sem efeito). Riscos: Decorativo.

**#103 BloomMenu** — 3.5 (D) · U1 C5.5 F5 R5 · evidência L3
- O que é: Botão que floresce em menu em grade. Uso: Não usar. Riscos: Decorativo.

**#104 NotificationStack** — 3.5 (D) · U1 C5.5 F5 R5 · evidência L3
- O que é: Cartões que se espalham do resumo ao tocar/hover. Uso: Não usar. Riscos: —

**#105 AttachmentUpload** — 3.4 (D) · U2 C5 F3 R5 · evidência L3
- O que é: Área de anexos de vários tipos.
- Arquivos: `components/motion/attachment-upload.tsx` (+26 de apoio; 3537 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion + dialog de preview. · API: —
- A11y/toque: —
- Usar em: Não usar.
- Adaptação: —
- Riscos: —

**#106 ExpandableActionBar** — 3.3 (D) · U1 C4.5 F5 R5 · evidência L3
- O que é: Ações em ícone que expandem em hover/foco. Uso: Não usar. Riscos: Hover.

**#107 CommandPalette** — 3.2 (D) · U1.5 C5 F3 R5 · evidência L3
- O que é: Paleta ⌘K com fuzzy, virtualizada.
- Arquivos: `components/motion/command-palette.tsx` (+12 de apoio; 1345 linhas no fecho) · Deps: @tanstack/react-virtual (~4–5 kB gz); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: react-virtual. · API: —
- A11y/toque: Teclado.
- Usar em: Não usar (sem teclado físico).
- Adaptação: —
- Riscos: —

**#108 MorphingTabs** — 3.2 (D) · U1 C5 F4 R5 · evidência L3
- O que é: Abas reordenáveis cujo item vira superfície. Uso: Não usar. Riscos: —

**#109 DynamicIsland** — 3.0 (D) · U1 C5 F3 R5 · evidência L3
- O que é: Pílula estilo iOS que muda de view. Uso: Marginal. Riscos: Fora de escopo.

**#110 FeedbackWidget** — 3.0 (D) · U1 C5 F3 R5 · evidência L3
- O que é: Canto que abre formulário de feedback. Uso: Marginal. Riscos: Fora de escopo.

**#111 CardFolder** — 2.8 (D) · U0.5 C5 F3 R5 · evidência L3
- O que é: Cartão numa bolsa costurada. Uso: Não usar. Riscos: Fora de escopo.

**#112 ProjectFolder** — 2.8 (D) · U0.5 C5 F3 R5 · evidência L3
- O que é: Pasta que abre em leque de arquivos. Uso: Não usar. Riscos: Fora de escopo.

**#113 CardDealer** — 2.6 (D) · U0 C5 F3 R5 · evidência L3
- O que é: Mesa de cartas. Uso: Não usar. Riscos: Fora de escopo.

**#114 PredictionMarket (ticket)** — 2.6 (D) · U0 C5 F3 R5 · evidência L3
- O que é: Ticket de mercado de previsão. Uso: Não usar. Riscos: Fora de escopo.

**#115 PredictionMarket cards** — 2.6 (D) · U0 C5 F3 R5 · evidência L3
- O que é: Cartões de mercado. Uso: Não usar. Riscos: Fora de escopo.

**#116 Sign Up Form** — 2.6 (D) · U0 C5 F3 R5 · evidência L3
- O que é: Formulário de cadastro com medidor de força. Uso: Não usar: app de 1 usuário sem login. Riscos: —

**#117 Swap multi-chain** — 2.6 (D) · U0 C5 F3 R5 · evidência L3
- O que é: Troca cripto entre redes. Uso: Não usar. Riscos: Fora de escopo.

**#118 KnockoutBracket (bandeiras via flagcdn.com)** — 2.1 (D) · U0 C3 F3 R5 · evidência L3
- O que é: Chaves de torneio; carrega bandeiras de URL remota (flagcdn). Uso: Não usar. Riscos: Fora de escopo; imagens remotas por padrão.

**#119 KnockoutWheel (bandeiras via flagcdn.com)** — 2.1 (D) · U0 C3 F3 R5 · evidência L3
- O que é: Roda de torneio; bandeiras remotas (flagcdn). Uso: Não usar. Riscos: Fora de escopo; imagens remotas por padrão.

**#120 WalletCard (avatares via api.dicebear.com)** — 2.1 (D) · U0 C3 F3 R5 · evidência L3
- O que é: Cartão de carteira cripto; gera avatares por URL remota do dicebear. Uso: Não usar. Riscos: Fora de escopo; imagens remotas por padrão.


### Hooks e utilitários

**#121 lib/touch.ts (TOUCH_GESTURE_CLASS, holdSelection, capturePointer…)** — 8.9 (A) · U9 C9 F8.5 R9 · evidência L1
- O que é: Primitivos de toque: classes que cortam o callout/seleção do long-press do iOS, holdSelection() que trava a seleção só durante o gesto, capturePointer/releasePointer tolerantes a erro do WebKit, isHoveringPointer.
- Arquivos: `lib/touch.ts` · Deps: nenhuma externa
- Técnica: CSS utilitário + DOM (user-select inline, setPointerCapture com try/catch). · API: TOUCH_GESTURE_CLASS, TOUCH_GESTURE_CONTENT_CLASS, holdSelection(el), capturePointer, releasePointer, isHoveringPointer(event).
- A11y/toque: Documenta o que NÃO cobre (menu de imagem/link no Android; arrastar <img>).
- Usar em: Base de todo long-press, arrasto e swipe do app (item da refeição, 'Comi', sheet).
- Adaptação: Traduzir as duas classes para CSS (-webkit-touch-callout:none; user-select:none; @media (pointer:coarse)); copiar as funções como estão (~60 linhas).
- Riscos: Nenhum relevante.

**#122 components/charts/xy/scale.ts + path.ts (infra de gráfico sem dependências)** — 8.6 (A) · U8 C9 F9 R9 · evidência L1
- O que é: niceDomain (limites e ticks 1/2/5×10ⁿ, domínio fixo opcional), labelStride, linePath/areaPath com curva monotônica (Fritsch–Carlson) e lacunas reais para valores nulos.
- Arquivos: `components/charts/xy/scale.ts`, `components/charts/xy/path.ts` · Deps: nenhuma externa
- Técnica: TS puro, gera atributo d de <path> SVG. · API: niceDomain(values,{includeZero,count,fixed}), labelStride(count,length), linePath(points,curve), areaPath(points,baseline,curve).
- A11y/toque: Lacuna = lacuna na linha (nunca interpola dado ausente).
- Usar em: Progresso: base para escrever os próprios gráficos de peso/kcal em SVG leve, sem importar o LineChart inteiro.
- Adaptação: Copiar os dois arquivos (≈140 linhas) e desenhar <svg> com tokens; adicionar linha de meta (<line>) e média móvel como segunda série.
- Riscos: —

**#123 lib/hooks/use-copy.ts** — 8.6 (A) · U8 C9 F9 R9 · evidência L1
- O que é: Ação de copiar + flag 'copiado' por 1,6 s que só liga se a escrita funcionou.
- Arquivos: `lib/hooks/use-copy.ts` · Deps: nenhuma externa
- Técnica: clipboard API. · API: useCopy({text,onCopy}) → {copied, copy}.
- A11y/toque: —
- Usar em: Chat: botão Copiar.
- Adaptação: Copiar tal qual (42 linhas).
- Riscos: Clipboard exige contexto seguro.

**#124 lib/scroll-lock.ts (useScrollLock)** — 8.6 (A) · U8 C9 F9 R9 · evidência L1
- O que é: Trava de rolagem com contagem de referência; modo fixed pina o body (position:fixed) e restaura o scroll — o único que segura no iOS.
- Arquivos: `lib/scroll-lock.ts` · Deps: nenhuma externa
- Técnica: DOM. · API: lockScroll({fixed}), useScrollLock(locked,{fixed}).
- A11y/toque: —
- Usar em: BottomSheet/Substituição: impedir a página de rolar por baixo.
- Adaptação: Copiar tal qual (~80 linhas).
- Riscos: —

**#125 lib/ease.ts (tokens de movimento)** — 8.4 (A) · U8 C9 F8 R9 · evidência L1
- O que é: Curvas e molas nomeadas: EASE_OUT [0.16,1,0.3,1], EASE_DRAWER, SPRING_PRESS/SWAP/PANEL/LAYOUT/MORPH/GLIDE e a versão CSS de EASE_OUT.
- Arquivos: `lib/ease.ts` · Deps: nenhuma externa
- Técnica: constantes. · API: EASE_*, SPRING_*, EASE_OUT_CSS.
- A11y/toque: —
- Usar em: Arquivo de tokens de movimento do app (150–250 ms, ease-out).
- Adaptação: Converter para variáveis CSS (--ease-out, --dur-fast: 150ms, --dur-base: 220ms); molas só se adotar motion.
- Riscos: —

**#126 lib/hooks/use-controllable.ts** — 7.8 (B) · U6 C9 F9 R9 · evidência L1
- O que é: Valor controlado/não controlado com setter estável.
- Arquivos: `lib/hooks/use-controllable.ts` · Deps: nenhuma externa
- Técnica: React. · API: useControllable(value, default, onChange).
- A11y/toque: —
- Usar em: Componentes novos do DS.
- Adaptação: Copiar (30 linhas).
- Riscos: —

**#127 lib/command-search.ts (busca fuzzy sem acento)** — 7.7 (B) · U6 C9 F8.5 R9 · evidência L2
- O que é: Pontua rótulo/grupo/alias com NFKD, remove diacríticos, palavras inteiras e abreviações curtas.
- Arquivos: `lib/command-search.ts` · Deps: nenhuma externa
- Técnica: TS puro. · API: ranking de SearchableCommand (label, group, keywords).
- A11y/toque: —
- Usar em: Adicionar alimento: busca por 'feijao' achar 'Feijão', 'acai' → 'Açaí'.
- Adaptação: Copiar o normalize + labelScore (≈100 linhas) e indexar a tabela de alimentos.
- Riscos: Pontuação pensada para poucos itens: para milhares, indexar antes.

**#128 lib/hooks/use-hover-capable.ts / use-touch-capable.ts** — 7.4 (B) · U5 C9 F9 R9 · evidência L1
- O que é: Detecta hover real e toque (inclui iPad).
- Arquivos: `lib/hooks/use-hover-capable.ts`, `lib/hooks/use-touch-capable.ts` · Deps: nenhuma externa
- Técnica: matchMedia. · API: useHoverCapable, useTouchCapable.
- A11y/toque: —
- Usar em: Condicionar efeitos de hover.
- Adaptação: —
- Riscos: —

**#129 components/charts/xy/data-table.tsx + use-inspection + inspector (acessibilidade de gráficos)** — 7.1 (B) · U6.5 C8 F6.5 R8 · evidência L1
- O que é: Tabela oculta com os dados e inspetor <input type=range> invisível: um tab stop, valuetext, tocar para inspecionar (touch-pan-y).
- Arquivos: `components/charts/xy/data-table.tsx`, `components/charts/xy/use-inspection.ts`, `components/charts/xy/inspector.tsx` · Deps: nenhuma externa
- Técnica: React/DOM. · API: XYDataTable, XYInspector, useInspection.
- A11y/toque: Padrão a11y reaproveitável para qualquer gráfico.
- Usar em: Progresso: leitura por teclado/VoiceOver e toque para ver o valor do dia.
- Adaptação: Reusar o padrão com pt-BR e leitura fixa acima do gráfico em vez de tooltip flutuante.
- Riscos: —

**#130 lib/hooks/use-focus-trap.ts** — 6.8 (B) · U5 C8 F8 R8 · evidência L3
- O que é: Prende o foco em overlays e devolve ao abridor.
- Arquivos: `lib/hooks/use-focus-trap.ts` · Deps: nenhuma externa
- Técnica: DOM. · API: useFocusTrap(active, ref, {onEscape}).
- A11y/toque: —
- Usar em: BottomSheet (se o do DS ainda não prender o foco).
- Adaptação: Copiar.
- Riscos: —

**#131 lib/presence-gate.tsx** — 6.8 (B) · U5 C8 F8 R8 · evidência L1
- O que é: Remove eventos de ponteiro/foco (inert) no mesmo commit em que a saída começa.
- Arquivos: `lib/presence-gate.tsx` · Deps: motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida)
- Técnica: motion useIsPresent. · API: PresenceGate children(gate).
- A11y/toque: —
- Usar em: Sheets animados com saída (evita toque fantasma).
- Adaptação: Só se adotar motion; senão aplicar inert na classe de saída.
- Riscos: Depende de motion.

**#132 lib/hooks/use-listbox.ts / use-row-cursor.ts / use-on-open.ts** — 6.6 (B) · U4 C9 F7 R9 · evidência L2
- O que é: Cursor de lista por identidade; sessão ao abrir.
- Arquivos: `lib/hooks/use-listbox.ts`, `lib/hooks/use-row-cursor.ts`, `lib/hooks/use-on-open.ts` · Deps: nenhuma externa
- Técnica: React. · API: —
- A11y/toque: —
- Usar em: Lista de resultados da busca de alimentos.
- Adaptação: —
- Riscos: —

**#133 lib/hooks/use-slider.ts** — 6.6 (B) · U5 C8 F7 R8 · evidência L2
- O que é: Lógica de slider com pointer capture, teclado e aria.
- Arquivos: `lib/hooks/use-slider.ts` · Deps: nenhuma externa
- Técnica: DOM. · API: useSlider(options).
- A11y/toque: role slider.
- Usar em: Sliders de meta.
- Adaptação: —
- Riscos: —

**#134 lib/hooks/use-hover-gesture.ts / use-tap-gesture.ts** — 6.2 (C) · U2.5 C9 F8 R9 · evidência L1
- O que é: Pareia enter/leave por ponteiro e registra o pointerType do clique.
- Arquivos: `lib/hooks/use-hover-gesture.ts`, `lib/hooks/use-tap-gesture.ts` · Deps: nenhuma externa
- Técnica: refs. · API: useHoverGesture, useTapGesture.
- A11y/toque: —
- Usar em: Só para overlays com hover.
- Adaptação: —
- Riscos: —

**#135 lib/text-shimmer.ts** — 6.1 (C) · U5 C5 F8 R8 · evidência L1
- O que é: Keyframes e classes do shimmer.
- Arquivos: `lib/text-shimmer.ts` · Deps: nenhuma externa
- Técnica: CSS string. · API: TEXT_SHIMMER_*.
- A11y/toque: —
- Usar em: Chat.
- Adaptação: Levar as 2 linhas para o CSS global.
- Riscos: Exporta CSS como string para <style>.

**#136 lib/hooks/use-dismiss.ts / use-modal-scope.ts / layers.ts** — 6.0 (C) · U4 C8 F6 R8 · evidência L3
- O que é: Camada única de overlays: Esc só no mais interno; clique fora.
- Arquivos: `lib/hooks/use-dismiss.ts`, `lib/hooks/use-modal-scope.ts`, `lib/layers.ts` · Deps: nenhuma externa
- Técnica: DOM. · API: —
- A11y/toque: —
- Usar em: Se houver sheets empilhados.
- Adaptação: —
- Riscos: —

**#137 lib/utils.ts (cn = clsx + tailwind-merge)** — 5.8 (C) · U3 C8 F9 R5 · evidência L1
- O que é: Mescla classes.
- Arquivos: `lib/utils.ts` · Deps: clsx (<1 kB gz); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: clsx+twMerge. · API: cn(...).
- A11y/toque: —
- Usar em: Só se adotar Tailwind.
- Adaptação: Trocar por clsx puro (tailwind-merge ≈7 kB gz).
- Riscos: Peso desnecessário sem Tailwind.

**#138 lib/color.ts** — 5.6 (C) · U0.5 C9 F9 R9 · evidência L2
- O que é: Conversões HSV/RGB/HSL.
- Arquivos: `lib/color.ts` · Deps: nenhuma externa
- Técnica: TS. · API: —
- A11y/toque: —
- Usar em: Não usar.
- Adaptação: —
- Riscos: —

**#139 lib/i18n.tsx (useMessages / LocaleProvider)** — 5.6 (C) · U3 C8 F6 R8 · evidência L2
- O que é: Strings com placeholders e prop labels; contexto de locale.
- Arquivos: `lib/i18n.tsx` · Deps: nenhuma externa
- Técnica: React context. · API: useMessages(ns, defaults, labels), LocaleProvider.
- A11y/toque: —
- Usar em: Substituir por constantes pt-BR do app.
- Adaptação: Trocar useMessages por objeto de textos; é o primeiro ponto de acoplamento a remover.
- Riscos: —

**#140 lib/theme-css.ts (tokens beUI)** — 5.2 (C) · U3 C7 F6 R7 · evidência L2
- O que é: Tokens CSS (shadcn-like + beUI) e utilitários (glass, scrollbar-hide, máscaras).
- Arquivos: `lib/theme-css.ts` · Deps: nenhuma externa
- Técnica: CSS em string. · API: THEME_CSS.
- A11y/toque: Tem tema escuro.
- Usar em: Referência de como organizar tokens em um único arquivo.
- Adaptação: Mapear: --background→#F6F8F7, --card→#FFFFFF, --border→#E3E8E5, --foreground→#0F1412, --muted-foreground→#56615B, --primary→#0E7C5F; criar --danger/--success próprios.
- Riscos: Usa oklch/@theme do Tailwind 4.

**#141 lib/audio-context.ts + lib/sound.tsx + lib/sounds/engine.ts** — 5.2 (C) · U3 C6 F7 R7 · evidência L2
- O que é: AudioContext compartilhado, SoundProvider (volume/mute) e motor de síntese com click/strike/ruído.
- Arquivos: `lib/audio-context.ts`, `lib/sound.tsx`, `lib/sounds/engine.ts` · Deps: nenhuma externa
- Técnica: Web Audio. · API: SoundProvider, useSound, defineSound.
- A11y/toque: —
- Usar em: Base de qualquer som (opcional).
- Adaptação: —
- Riscos: Silencioso com o botão de silêncio do iPhone (comportamento conhecido do WebKit, não testado aqui); precisa de gesto para iniciar.

**#142 lib/hooks/use-status-open.ts / use-favicon.ts** — 4.8 (D) · U0.5 C7 F8 R8 · evidência L3
- O que é: Estado de abertura por status; troca de favicon. Uso: Não usar. Riscos: —

**#143 lib/tick-sound.ts / game-sounds.ts / book-sounds.ts** — 4.0 (D) · U1 C6 F6 R6 · evidência L3
- O que é: Sons de wheel/jogos/estante. Uso: Só o tick do WheelPicker. Riscos: —


### Chat e agente

**#144 Message (linha de mensagem, grupo, avatar, digitando)** — 7.6 (B) · U9 C6.5 F6 R8 · evidência L1
- O que é: Primitivos da conversa: linha alinhada por remetente, grupo com cantos que se unem, avatar, cabeçalho/rodapé, marcador, MessageTyping (3 pontinhos) e entrada 'pop-up' do canto (spring) ao montar.
- Arquivos: `components/agents/message.tsx` (+18 de apoio; 3802 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react: translateY(8px)+scale(.95)→1 em mola (stiffness 480, damping 32), transformOrigin no canto do remetente; pontos com opacidade+y em loop 1,05 s. · API: from='user'|'assistant', animateIn, labels; MessageGroup(spacing), MessageAvatar, MessageContent/Header/Footer/Marker, MessageTyping(label).
- A11y/toque: <article aria-label='user/assistant message'>, typing com texto sr-only; reduced-motion vira só fade; cabeçalho/rodapé em 11 px (abaixo de 14 px).
- Usar em: Chat: cada mensagem entra com pop-up curto saindo do canto; 'digitando' do agente com os três pontos.
- Adaptação: Subir meta-texto para 14 px; 'minhas' = tint verde-claro, agente = card branco com borda #E3E8E5; reduzir a mola a ≈200 ms; remover re-exports de MessageScroller (puxam floating-ui).
- Riscos: Importa MessageScroller e MessageBubble por re-export (fecho de 3,8 mil linhas); texto 11 px.

**#145 MessageBubble (6 superfícies, mostrar mais)** — 7.5 (B) · U8 C7 F6.5 R8 · evidência L2
- O que é: Bolha com variantes solid/soft/tint/outline/ghost/danger, alinhamento herdado, grupo de bolhas, entrada pop e MessageBubbleCollapsible ('Mostrar mais', 2–6 linhas).
- Arquivos: `components/agents/message-bubble.tsx` (+5 de apoio; 618 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react: entrada com reveal de conteúdo 120 ms + SPRING_LAYOUT na expansão. · API: variant, align, animateIn, labels; MessageBubbleContent(render), MessageBubbleGroup, MessageBubbleCollapsible(open, collapsedLines, moreLabel/lessLabel).
- A11y/toque: Botões de expandir reais; cantos tightened em sequências.
- Usar em: Chat: bolhas (agente em card claro, minhas em verde claro); respostas longas com 'Mostrar mais'.
- Adaptação: Variants 'tint' (verde claro) e 'outline'/'soft' (card) cobrem o pedido; apenas tokens de cor.
- Riscos: —

**#146 MessageScroller (segue a saída, solta ao rolar)** — 7.2 (B) · U9 C6 F5 R7 · evidência L1
- O que é: Viewport que acompanha texto em streaming enquanto o leitor está perto do fim, solta o controle ao rolar para cima e mostra botão 'Ir para o último'; trilho de navegação opcional.
- Arquivos: `components/agents/message-scroller.tsx` (+15 de apoio; 3068 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: ResizeObserver no conteúdo, scrollTo com 'scrollend' (fallback por timer), flag de scroll programático; rail com MutationObserver. · API: followOutput, followThreshold=56, smooth, onFollowChange, label, busy, navigation='rail', jumpButton, viewportRef, labels.
- A11y/toque: elemento log, aria-busy, botão jump com entrada 200 ms/saída 140 ms; rail usa Tooltip/PreviewRail (hover).
- Usar em: Chat: lista de mensagens com auto-rolagem durante o streaming e botão 'voltar ao fim'.
- Adaptação: Cortar o rail (e com ele floating-ui/Tooltip/PreviewRail); acrescentar padding-bottom com env(safe-area-inset-bottom) e usar 100dvh no container; manter a lógica de follow.
- Riscos: Imports estáticos do rail inflam o fecho; teclado virtual do iOS muda a viewport (tratar com dvh/visualViewport no app).

**#147 ApprovalCard (aprovação humana / perguntas)** — 7.1 (B) · U9 C6 F4.5 R7 · evidência L2
- O que é: Card de decisão: Aprovar/Rejeitar/Pedir mudanças ou perguntas em etapas (rádio/checkbox/resposta livre) com badge de status e transições direcionais.
- Arquivos: `components/agents/approval-card/index.tsx`, `components/agents/approval-card/types.ts` (+33 de apoio; 5321 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react variants (x 10px, 200/120 ms), ClipResizeFrame para altura, ActionSwap para rótulos, Checkbox/Radio/Input/Tooltip. · API: title, description, children, questions, status ('pending'|'submitting'|'approved'|'rejected'|'changes-requested'|'answered'), answers, onApprove, onReject, onRequestChanges, onSubmit, approveLabel, result, labels.
- A11y/toque: Status tem texto + ícone (não só cor); usa paleta Tailwind fixa (emerald/amber/rose/blue) com dark:.
- Usar em: Chat: proposta do agente → card com antes/depois (children) e botões Aprovar/Rejeitar; resultado vira 'Aprovado/Rejeitado' no próprio card.
- Adaptação: Usar o status machine e as transições; pôr o 'antes → depois' em children; botões = Button do DS (48 px); trocar emerald/rose/amber por tokens próprios.
- Riscos: 5,3 mil linhas no fecho, puxa Tooltip/floating-ui; cores fixas; botões pequenos.

**#148 ThinkingShimmer** — 6.9 (B) · U7 C5 F8 R8 · evidência L1
- O que é: Texto 'Pensando…' com brilho passando.
- Arquivos: `components/agents/loading-states/thinking-shimmer.tsx` (+10 de apoio; 1406 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: TextShimmer (CSS). · API: children, duration=1.8, labels.
- A11y/toque: Reduced-motion via @media.
- Usar em: Chat: enquanto o agente processa, antes do primeiro token.
- Adaptação: Mesma correção de CSP do TextShimmer (keyframes no CSS global).
- Riscos: <style> bloqueado pela CSP.

**#149 StreamingResponse (resposta + ações ao concluir)** — 6.1 (C) · U6 C6.5 F5 R7 · evidência L2
- O que é: Superfície estável da resposta: ações (copiar, tentar de novo, 👍/👎) aparecem ao terminar; fontes expansíveis.
- Arquivos: `components/agents/streaming-response.tsx` (+20 de apoio; 2937 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion + Citations (puxa Tooltip/floating-ui). · API: children, status, copyText, onCopy, onRetry, sources, feedback, announce, labels.
- A11y/toque: announce=false quando o log já anuncia; ações só após status≠streaming.
- Usar em: Chat: rodapé da resposta do agente (Copiar, Tentar de novo).
- Adaptação: Usar sem 'sources'; tokens.
- Riscos: 21 arquivos no fecho.

**#150 TodoList (plano do agente)** — 6.0 (C) · U5 C6.5 F6 R7.5 · evidência L2
- O que é: Lista de tarefas colapsável com marcas que se transformam e contagem.
- Arquivos: `components/agents/todo-list.tsx` (+8 de apoio; 1260 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion + AgentDisclosure. · API: items, title, open, collapseOnComplete, maxHeight, labels.
- A11y/toque: Status por texto/ícone.
- Usar em: Chat: 'passos do plano' do agente (ler plano → calcular → propor).
- Adaptação: Tokens; texto ≥14 px.
- Riscos: —

**#151 PromptInput (composer do agente)** — 5.9 (C) · U8 C4.5 F3.5 R6 · evidência L2
- O que é: Compositor com autocrescimento (minRows/maxRows), Enter envia, menus de modelo/ações/comandos '/', botão enviar↔parar animado.
- Arquivos: `components/agents/prompt-input.tsx` (+39 de apoio; 5676 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react, textarea espelho invisível para medir altura, menus floating-ui. · API: value/onValueChange, onSubmit, loading/onStop, models, actions, commands, minRows=2, maxRows=8, placeholder…
- A11y/toque: Textarea text-sm (14 px) — o iOS dá zoom de foco abaixo de 16 px; controles h-8 (32 px); Enter envia (no celular deveria quebrar linha); sem tratamento de teclado virtual.
- Usar em: Chat: campo fixo acima do teclado, botão enviar/parar.
- Adaptação: Aproveitar só o autocrescimento + estados enviar/parar; reescrever com textarea 16 px, enterKeyHint='send', botão 48 px, container fixo com bottom: env(safe-area-inset-bottom) e altura via dvh/visualViewport.
- Riscos: Zoom de foco no iOS; 40 arquivos/5,7 mil linhas no fecho; sem suporte a teclado virtual.

**#152 AgentActivity (passos, buscas, ferramentas)** — 5.8 (C) · U5 C6.5 F5.5 R7 · evidência L2
- O que é: Fluxo único de atividade: raciocínio, buscas, chamadas de ferramenta, passos.
- Arquivos: `components/agents/agent-activity/index.tsx` (+14 de apoio; 1185 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion + disclosure. · API: items, status, duration, collapseOnComplete, labels.
- A11y/toque: Colapsa ao concluir.
- Usar em: Chat: transparência do agente ('Lendo seu plano… Calculando macros…').
- Adaptação: Reduzir a 'steps'.
- Riscos: —

**#153 AgentProgress** — 5.7 (C) · U4 C6 F7.5 R7.5 · evidência L2
- O que é: Rótulo de atividade + cronômetro.
- Arquivos: `components/agents/loading-states/agent-progress.tsx` (+10 de apoio; 1406 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: timer. · API: label, elapsedSeconds.
- A11y/toque: —
- Usar em: Chat: 'Pensando… 8 s'.
- Adaptação: —
- Riscos: —

**#154 ToolApproval (permitir uma vez / sempre / negar)** — 5.2 (C) · U5.5 C5.5 F5 R4 · evidência L2
- O que é: Card de permissão com detalhes de parâmetros expansíveis e três ações.
- Arquivos: `components/agents/tool-approval.tsx` (+8 de apoio; 883 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); shiki (dezenas a centenas de kB gz conforme gramáticas; ruim para PWA); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion + shiki (via ToolApprovalCode). · API: tool, title, description, parameters, status, onApprove, onAlwaysAllow, onDeny.
- A11y/toque: Painel de detalhes aria-expanded.
- Usar em: Chat: quando o agente quer aplicar mudança ao plano (parâmetros = campos antes/depois).
- Adaptação: Remover ToolApprovalCode/shiki.
- Riscos: Importa shiki (pesado) no fecho.

**#155 ReasoningText (frases que alternam)** — 5.0 (C) · U4 C5 F6 R6 · evidência L1
- O que é: Frases de 'raciocínio' em ciclo com brilho e cascata.
- Arquivos: `components/agents/loading-states/reasoning-text.tsx` (+10 de apoio; 1406 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion + <style> inline. · API: phrases, variant, interval, indicator.
- A11y/toque: Reduced-motion cai para brilho estático.
- Usar em: Chat: 'Analisando seu plano…' alternando (opcional).
- Adaptação: Idem CSP.
- Riscos: Decorativo se exagerar; <style> bloqueado.

**#156 Citations** — 4.6 (D) · U2 C6 F6 R7 · evidência L3
- O que é: Marcadores inline + lista de referências.
- Arquivos: `components/agents/citations.tsx` (+6 de apoio; 684 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion. · API: —
- A11y/toque: —
- Usar em: Possível para 'fonte do dado nutricional'.
- Adaptação: —
- Riscos: —

**#157 ContextMeter** — 3.5 (D) · U2 C5 F3.5 R5 · evidência L2
- O que é: Pílula-anel de uso da janela de contexto que vira detalhamento.
- Arquivos: `components/agents/context-meter.tsx` (+16 de apoio; 2676 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion + floating-ui. · API: segments, limit, warnAt, onCompact.
- A11y/toque: Cores de aviso.
- Usar em: Só se o app expuser limite de contexto ao usuário.
- Adaptação: —
- Riscos: —

**#158 FileDiff** — 3.2 (D) · U3 C4.5 F2 R3 · evidência L2
- O que é: Diff de arquivo com contagem ao vivo e dobra.
- Arquivos: `components/agents/file-diff.tsx` (+20 de apoio; 2846 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); shiki (dezenas a centenas de kB gz conforme gramáticas; ruim para PWA); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: shiki + motion. · API: —
- A11y/toque: —
- Usar em: Ideia 'antes/depois' (não o componente) para propostas.
- Adaptação: —
- Riscos: shiki.

**#159 VoiceNote** — 3.2 (D) · U1.5 C4.5 F3.5 R5 · evidência L3
- O que é: Microfone que abre em barra com waveform.
- Arquivos: `components/agents/voice-note.tsx` (+15 de apoio; 2474 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion + Web Audio (app grava). · API: —
- A11y/toque: —
- Usar em: Só se houver ditado/voz (não previsto; exigiria rede).
- Adaptação: —
- Riscos: —

**#160 ChatApp (shell de chat com sidebar)** — 3.0 (D) · U1.5 C5 F2 R5 · evidência L2
- O que é: Shell que compõe sidebar + conversa.
- Arquivos: `components/agents/chat-app.tsx`, `components/agents/agent-activity/index.tsx`, `components/agents/ai-sidebar.tsx`, `components/agents/approval-card/index.tsx` (+82 de apoio; 16771 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); shiki (dezenas a centenas de kB gz conforme gramáticas; ruim para PWA); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: AnimatedSidebar. · API: —
- A11y/toque: ResizeObserver dobra a sidebar.
- Usar em: Só os previews de composição (chat-preview.tsx) servem de exemplo.
- Adaptação: —
- Riscos: Shell de desktop.

**#161 ImageGeneration** — 2.8 (D) · U0 C5 F4 R5 · evidência L3
- O que é: Imagem gerada com refinamento progressivo (canvas). Uso: Não usar. Riscos: —

**#162 ToolResult** — 2.8 (D) · U1.5 C4.5 F3 R3 · evidência L3
- O que é: Saída de terminal/requisição que vira resumo.
- Arquivos: `components/agents/tool-result.tsx` (+22 de apoio; 3274 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); shiki (dezenas a centenas de kB gz conforme gramáticas; ruim para PWA); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: shiki. · API: —
- A11y/toque: —
- Usar em: Não usar.
- Adaptação: —
- Riscos: shiki.

**#163 AISidebar** — 2.6 (D) · U0 C5 F3 R5 · evidência L3
- O que é: Sidebar de workspace com projetos/arquivos. Uso: Não usar. Riscos: —

**#164 VoiceOrb (WebGL)** — 2.6 (D) · U0.5 C4 F5 R2.5 · evidência L2
- O que é: Esfera líquida que reage à voz. Uso: Não usar. Riscos: WebGL, decorativo.

**#165 CodeBlock (shiki)** — 2.2 (D) · U0.5 C4.5 F3 R2 · evidência L2
- O que é: Bloco de código com realce. Uso: Não usar. Riscos: shiki: dezenas a centenas de kB.


### Formulários

**#166 AdaptiveStepper (stepper numérico com valor rolando)** — 7.2 (B) · U8 C7 F6 R7 · evidência L2
- O que é: Stepper − valor + de 48 px de altura; o valor rola entre passos e o rodapé se adapta nos limites min/max.
- Arquivos: `components/motion/adaptive-stepper.tsx` (+5 de apoio; 997 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react, DigitSwap para os dígitos, filtro SVG para o 'gooey' do limite. · API: value/defaultValue, onValueChange, min, max, step, name, formatValueText, aria-label, labels.
- A11y/toque: fieldset + <output>, botões h-12 (≥48 px), valuetext lido, hidden input com name; hover só em bg-muted.
- Usar em: Adicionar alimento / Substituição: porções (0,5 em 0,5) ou unidades; ao lado do campo de gramas.
- Adaptação: Trocar tokens; para gramas (passo 5–10 g) manter step; remover o filtro SVG se não gostar do efeito; texto ≥16 px já ok.
- Riscos: Efeito gooey (SVG filter) pode pesar no iPhone antigo; fecho de 6 arquivos.

**#167 Checkbox** — 6.7 (B) · U6 C6 F8 R8 · evidência L2
- O que é: Caixa com check desenhado (stroke draw) e indeterminate, com label/descrição.
- Arquivos: `components/motion/checkbox.tsx` (+3 de apoio; 333 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react (path draw) + spring press. · API: checked, onCheckedChange, indeterminate, label, description, aria-*, labels.
- A11y/toque: Caixa 20 px; o label inteiro é clicável (rótulo ≥ 40 px). Descrição vira aria-describedby.
- Usar em: Plano/Hoje: checklist de itens da refeição ('comi' por item), lista de substituições.
- Adaptação: Aumentar a área de toque para 48 px; cor de marcado = #0E7C5F.
- Riscos: Caixa pequena; precisa de wrapper de toque.

**#168 Switch** — 6.7 (B) · U6 C6 F8 R8 · evidência L1
- O que é: Interruptor com thumb que deforma ao pressionar e treme se desabilitado.
- Arquivos: `components/motion/switch.tsx` (+5 de apoio; 702 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react layout + scale; som opcional. · API: checked, onCheckedChange, disabled, label, ariaLabel, sound.
- A11y/toque: role=switch, aria-checked; trilho 28×48 px (h-7 w-12): altura abaixo de 48 px, label clicável ajuda. Reduced-motion sem animação.
- Usar em: Perfil/Configurações: preferências (lembretes, unidade, mostrar kcal).
- Adaptação: O DS não lista Switch; copiar e envolver em área de toque de 48 px (padding invisível). Trocar bg-primary/bg-muted-foreground por tokens.
- Riscos: Altura 28 px; shake no desabilitado é decorativo.

**#169 Input (rótulo, ícones, erro com shake, check de sucesso)** — 6.6 (B) · U5 C7.5 F7.5 R8 · evidência L2
- O que é: Campo de texto com label, ícones, linha de erro estável, shake de erro e check desenhado de sucesso.
- Arquivos: `components/motion/input.tsx` (+2 de apoio; 336 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react. · API: label, leftIcon, rightIcon, error, success, labels.
- A11y/toque: Texto base 16 px (evita zoom de foco do iOS); erro em text-xs (12 px, abaixo de 14).
- Usar em: Campos de formulário do Perfil e importação; já existe Field/NumberInput no DS.
- Adaptação: Aproveitar só o padrão 'linha de erro estável' (reserva de altura) e subir o texto de erro para 14 px.
- Riscos: Duplica Field.

**#170 WheelPicker (tambor estilo iOS)** — 6.1 (C) · U6 C6.5 F6 R6 · evidência L2
- O que é: Tambor 3D sobre rolagem nativa com momentum e snap; compõe lado a lado para data/hora.
- Arquivos: `components/motion/wheel-picker.tsx` (+4 de apoio; 1013 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: CSS scroll-snap + transforms 3D imperativos no scroll; tick sonoro opcional. · API: options, value, onValueChange, visibleCount=5, itemHeight=36, disabled, sound, aria-label.
- A11y/toque: Wrapper touch-none, teclado e roda; linhas de 36 px (configurável); reduced-motion.
- Usar em: Entrada de peso (kg + decimal), gramas e horário de refeição no Perfil/Plano — parece o seletor nativo do iOS.
- Adaptação: Passar itemHeight=48; colar com NumberInput como fallback acessível; tokens.
- Riscos: Transforms 3D por frame no JS; touch-none no container; precisa testar no aparelho.

**#171 Radio Group** — 5.9 (C) · U4 C6 F8 R8 · evidência L3
- O que é: Grupo de rádios com indicador que desliza (layoutId).
- Arquivos: `components/motion/radio.tsx` (+2 de apoio; 340 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react layoutId. · API: RadioGroup/RadioGroupItem, value, onValueChange.
- A11y/toque: Rádios nativos-like; teclado por setas.
- Usar em: Perfil: objetivo (perder/manter/ganhar), sexo, nível de atividade.
- Adaptação: Alvo 48 px e cor de token.
- Riscos: —

**#172 RangeSlider – stepped (pontos de passo)** — 5.6 (C) · U5 C6 F6 R6 · evidência L2
- O que é: Slider com pontos por passo; a barra-thumb 'quica' ao pousar em cada passo.
- Arquivos: `components/motion/range-slider.tsx` (+8 de apoio; 1086 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react useSpring + hook use-slider (pointer capture). · API: value, min, max, step, showTicks, sound.
- A11y/toque: role=slider, aria-valuetext, setas/Home/End; trilho h-10 (40 px); touch-none.
- Usar em: Ajuste de porção (0–200 g) e meta de peso/kcal em Perfil.
- Adaptação: Reusar use-slider; trocar cores por token; aumentar altura para 48 px.
- Riscos: Som opcional (silêncio do iOS); decorativo no quique.

**#173 RangeSlider – ruler (régua)** — 5.2 (C) · U4 C6 F6 R6 · evidência L3
- O que é: Slider com régua graduada.
- Arquivos: `components/motion/range-slider-ruler.tsx` (+7 de apoio; 1113 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: idem. · API: idem.
- A11y/toque: idem.
- Usar em: Entrada de peso corporal (régua rolável) em Progresso/Perfil.
- Adaptação: Graduar em 0,1 kg; confirmar leitura com NumberInput como alternativa.
- Riscos: Precisa de alternativa numérica para precisão.

**#174 Combobox (busca com painel)** — 4.8 (D) · U5 C5 F4 R5 · evidência L3
- O que é: Campo pesquisável com lista agrupada, filtro e navegação por teclado, painel em portal.
- Arquivos: `components/motion/combobox.tsx` (+22 de apoio; 2394 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react + floating-ui, hook use-active-option (cursor por identidade). · API: options, value, onValueChange, filtro.
- A11y/toque: Padrão ARIA combobox; teclado completo.
- Usar em: Adicionar alimento: busca de alimento (a lógica de lista ativa/filtragem é o aproveitável).
- Adaptação: Reusar apenas use-active-option/use-listbox + command-search; renderizar a lista dentro do BottomSheet do DS, não em popover.
- Riscos: Popover flutuante com teclado virtual no iPhone é ruim; peso do fecho (floating-ui).

**#175 RangeSlider – bubble** — 4.8 (D) · U3 C6 F6 R6 · evidência L3
- O que é: Slider com balão de valor.
- Arquivos: `components/motion/range-slider-bubble.tsx` (+8 de apoio; 1115 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: idem. · API: idem.
- A11y/toque: idem.
- Usar em: Opcional: balão com valor durante o arrasto (útil no iPhone, onde o dedo cobre o valor).
- Adaptação: Mostrar o valor acima do dedo.
- Riscos: —

**#176 RangeSlider – inline** — 4.8 (D) · U3 C6 F6 R6 · evidência L3
- O que é: Slider embutido na linha.
- Arquivos: `components/motion/range-slider-inline.tsx` (+8 de apoio; 1325 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: idem. · API: idem.
- A11y/toque: idem.
- Usar em: Opcional: ajuste rápido de quantidade.
- Adaptação: Igual ao stepped.
- Riscos: —

**#177 ColorSelector** — 4.6 (D) · U1 C6 F8 R7 · evidência L3
- O que é: Amostras de cor com anel deslizante. Uso: Não usar. Riscos: —

**#178 Select (painel que desdobra do gatilho)** — 4.4 (D) · U3 C5 F5 R6 · evidência L3
- O que é: Select composto com painel que se abre do próprio gatilho.
- Arquivos: `components/motion/select.tsx` (+14 de apoio; 1811 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react + floating positioning. · API: Select*, value, onValueChange.
- A11y/toque: Navegação por teclado completa; popover posicionado.
- Usar em: Não usar: o <select> nativo do iOS (roda) é melhor; o DS já tem Select.
- Adaptação: —
- Riscos: Popover flutuante é frágil em PWA com teclado/safe area.

**#179 RangeSlider – fluid** — 4.3 (D) · U2 C6 F6 R5 · evidência L3
- O que é: Slider com preenchimento fluido.
- Arquivos: `components/motion/range-slider-fluid.tsx` (+8 de apoio; 1080 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: idem. · API: idem.
- A11y/toque: idem.
- Usar em: Não usar (decorativo).
- Adaptação: —
- Riscos: Efeito decorativo.

**#180 DateRangePicker (intervalo e data única)** — 4.1 (D) · U4 C5 F3 R4 · evidência L3
- O que é: Calendário com intervalo, presets e teclado, popover.
- Arquivos: `components/motion/date-range-picker.tsx` (+39 de apoio; 4654 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react + floating-ui, Intl por locale. · API: Root/Trigger/Content/Calendar/Presets, start/end.
- A11y/toque: Navegação por teclado; Intl com timeZone UTC (locale configurável).
- Usar em: Progresso: filtro de período (7/30/90 dias). Chips de preset do DS bastam; o DateInput já existe.
- Adaptação: Reusar só presets + formats.ts (Intl pt-BR).
- Riscos: 4,6 mil linhas no fecho; popover.

**#181 Multi Select (chips removíveis)** — 4.0 (D) · U3 C5 F4 R5 · evidência L3
- O que é: Seleção múltipla pesquisável com tokens removíveis.
- Arquivos: `components/motion/multi-select/index.tsx`, `components/motion/multi-select/context.tsx`, `components/motion/multi-select/trigger.tsx`, `components/motion/multi-select/content.tsx` (+11 de apoio; 1859 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react + floating-ui. · API: options, value, onValueChange.
- A11y/toque: Teclado; tokens com botão remover.
- Usar em: Perfil: restrições/alergias (opcional).
- Adaptação: Reusar só o conceito dos tokens; usar o Chip do DS.
- Riscos: Peso e popover.

**#182 OTP Input** — 4.0 (D) · U0 C6 F7 R7 · evidência L3
- O que é: Código de uma vez com anel de foco deslizante. Uso: Não usar: sem login. Riscos: —

**#183 Select Morph** — 3.8 (D) · U2 C5 F5 R5 · evidência L3
- O que é: Variante em que o gatilho cresce até virar o painel.
- Arquivos: `components/motion/select-morph.tsx` (+15 de apoio; 1792 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: layout compartilhado. · API: idem.
- A11y/toque: idem.
- Usar em: Não usar.
- Adaptação: —
- Riscos: Decorativo e redundante.

**#184 ArcPicker** — 3.7 (D) · U1.5 C5.5 F5 R5 · evidência L3
- O que é: Seletor radial de texto sobre arco.
- Arquivos: `components/motion/arc-picker.tsx` (+4 de apoio; 1174 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react drag + momentum. · API: options, value.
- A11y/toque: Teclado ok.
- Usar em: Não usar.
- Adaptação: —
- Riscos: Decorativo.

**#185 RangeSlider – wave** — 3.7 (D) · U1 C5.5 F6 R5 · evidência L3
- O que é: Slider com onda. Uso: Não usar. Riscos: Decorativo.

**#186 ColorPicker** — 3.0 (D) · U0.5 C5 F4 R5 · evidência L3
- O que é: Seletor de cor com lupa, hue/alpha, eyedropper. Uso: Não usar (tema claro único, sem cores customizáveis). Riscos: 1,8 mil linhas sem uso.


### Micro-interações

**#187 CopyButton** — 7.4 (B) · U8 C7 F7 R7 · evidência L2
- O que é: Copia texto e confirma: a pílula tinge, o ícone vira check desenhado, 'Copy' vira 'Copied' letra a letra.
- Arquivos: `components/motion/copy-button.tsx` (+8 de apoio; 1162 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react + useCopy (clipboard). · API: value (string|fn), onCopy, timeout, showLabel, sound, labels.
- A11y/toque: Só marca 'copiado' se a escrita no clipboard funcionou (try/catch); aria.
- Usar em: Chat: botão Copiar nas mensagens do agente (rótulo 'Copiar' → 'Copiado').
- Adaptação: Trocar textos; ≥48 px; ícones Lucide com strokeWidth 1.75; reaproveitar useCopy sozinho (A).
- Riscos: Precisa de contexto seguro (HTTPS) para clipboard — GitHub Pages ok.

**#188 StatusIcon (ícone que morfa entre estados)** — 7.0 (B) · U6 C7 F8 R8 · evidência L2
- O que é: Um ícone que vai de idle → sincronizando (arco girando) → anel que fecha e vira check/!/✕ colorido.
- Arquivos: `components/motion/status-icon.tsx` (+3 de apoio; 462 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: SVG + motion, tamanho por prop. · API: status, size, decorative, labels.
- A11y/toque: role/aria-label por estado; decorative p/ esconder.
- Usar em: Indicador 'salvo / salvando / erro' no Perfil, na importação (fase 3) e no estado da mensagem do chat.
- Adaptação: Cores por tokens de estado (separados dos macros).
- Riscos: —

**#189 AddToCart (botão que vira stepper)** — 6.8 (B) · U7.5 C6 F6 R7 · evidência L1
- O que é: Botão 'Adicionar' vira pílula com − quantidade +; largura medida e animada, DigitSwap rola o valor, lixeira no último item.
- Arquivos: `components/motion/add-to-cart.tsx`, `components/motion/digit-swap.tsx` (+9 de apoio; 1135 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react: mode='popLayout', blur(3px) nas trocas, largura medida via offsetWidth. · API: quantity/defaultQuantity, onQuantityChange, max, disabled, sound, morphWidth, labels.
- A11y/toque: aria-live no valor, foco acompanha a troca; botões do stepper size-8 (32 px), pílula h-10 (40 px).
- Usar em: Hoje/Adicionar alimento: tocar em 'Adicionar' vira stepper de porções na própria linha; − no valor 1 vira lixeira.
- Adaptação: Subir alvos a 48 px; tirar blur; textos em pt-BR; step configurável (0,5).
- Riscos: Alvos de 32–40 px abaixo do mínimo; blur(3px) em várias camadas.

**#190 DeleteButton (confirmar no lugar)** — 6.4 (C) · U6 C6.5 F6.5 R7 · evidência L2
- O que é: Lixeira abre em ✕/✓; confirmar mostra spinner e depois 'Deleted' com check desenhado.
- Arquivos: `components/motion/delete-button.tsx` (+9 de apoio; 1052 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react, fases idle/confirm/deleting/deleted, sons opcionais. · API: onDelete (promessa), disabled, sound, labels.
- A11y/toque: Foco vai para o ✕ (escolha segura) e volta à lixeira.
- Usar em: Excluir item/refeição: confirmação inline como alternativa a modal; combina com Snackbar 'Desfazer'.
- Adaptação: Preferir 'excluir + desfazer' (sem confirmar) para itens; manter o inline só para dados maiores.
- Riscos: Pílula pequena (<48 px).

**#191 MessageStatus** — 6.1 (C) · U4.5 C7 F7.5 R7 · evidência L2
- O que é: Selos de entrega: anel que fecha em check, segundo selo, azuis ao ler.
- Arquivos: `components/motion/message-status.tsx` (+4 de apoio; 617 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react. · API: status, showLabel.
- A11y/toque: Rótulo opcional.
- Usar em: Chat: estados da minha mensagem (enviando/enviada/falhou) — 'lida' não se aplica.
- Adaptação: Reduzir a 3 estados; sem azul de 'lido'.
- Riscos: —

**#192 SendButton** — 5.6 (C) · U4.5 C6.5 F6.5 R6 · evidência L2
- O que é: Botão enviar: avião arma, decola com rastro, pontos, check, volta.
- Arquivos: `components/motion/send-button.tsx` (+9 de apoio; 1223 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react + sons. · API: onSend, status.
- A11y/toque: Estados.
- Usar em: Chat: botão enviar (estado enviando).
- Adaptação: Cortar rastro/loop; ≥48 px.
- Riscos: Decorativo.

**#193 Confetti (canvas imperativo)** — 5.5 (C) · U3 C6.5 F9 R6 · evidência L1
- O que é: confetti() cria um canvas fixo só enquanto há peças; física de papel, escala por tempo real; não desenha com reduced-motion.
- Arquivos: `components/motion/confetti.tsx` (+0 de apoio; 222 linhas no fecho) · Deps: nenhuma externa
- Técnica: Canvas 2D + rAF, zero dependências. · API: confetti({origin,count,colors,angle,spread,power}) → Promise.
- A11y/toque: Overlay pointer-events:none, aria-hidden; usa 100vw/100vh e z-index 250; cores fixas por padrão.
- Usar em: Opcional: dia fechado dentro da meta (uma vez por dia, sem repetir).
- Adaptação: Passar cores dos tokens (#0E7C5F + macros); count ≤40; trocar vh por innerHeight; usar raramente.
- Riscos: Decorativo (fere 'sem animação decorativa' se for frequente).

**#194 BookmarkButton** — 5.3 (C) · U3 C6.5 F7 R7 · evidência L3
- O que é: Fita cai no marcador e corta um check.
- Arquivos: `components/motion/bookmark-button.tsx` (+9 de apoio; 1146 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: SVG+motion. · API: —
- A11y/toque: —
- Usar em: Favoritar alimento (estrela/marcador).
- Adaptação: Ícone Lucide.
- Riscos: —

**#195 ClickBurst** — 5.2 (C) · U2 C7 F8.5 R6 · evidência L1
- O que é: Estrelinhas e pontos ao clicar.
- Arquivos: `components/motion/click-burst.tsx` (+2 de apoio; 241 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion + SVG. · API: origin, count, spread, colors.
- A11y/toque: aria-hidden; nada com reduced-motion.
- Usar em: Opcional ao marcar 'Comi' (decorativo).
- Adaptação: —
- Riscos: Decorativo.

**#196 DownloadButton** — 5.1 (C) · U3 C6.5 F7 R6 · evidência L3
- O que é: Botão-barra de progresso que vira check.
- Arquivos: `components/motion/download-button.tsx` (+9 de apoio; 1322 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion. · API: progress.
- A11y/toque: —
- Usar em: Configurações: exportar backup (JSON) com progresso.
- Adaptação: —
- Riscos: —

**#197 NotificationBell** — 4.4 (D) · U1.5 C6 F7 R6 · evidência L3
- O que é: Sino que balança com badge.
- Arquivos: `components/motion/notification-bell.tsx`, `components/motion/digit-swap.tsx` (+8 de apoio; 1092 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion. · API: count.
- A11y/toque: —
- Usar em: Se houver lembretes (não previsto).
- Adaptação: —
- Riscos: —

**#198 StarRating** — 4.4 (D) · U1.5 C6 F7 R6 · evidência L3
- O que é: Estrelas com onda e faíscas.
- Arquivos: `components/motion/star-rating.tsx` (+8 de apoio; 1018 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion. · API: value.
- A11y/toque: —
- Usar em: Opcional: avaliar a refeição (não previsto).
- Adaptação: —
- Riscos: —

**#199 LikeButton** — 4.3 (D) · U1 C6.5 F7 R6 · evidência L3
- O que é: Coração com faíscas e contagem rolando. Uso: Não usar (sem social). Riscos: —

**#200 LockToggle** — 4.2 (D) · U1 C6 F7 R6 · evidência L3
- O que é: Cadeado com haste e chave. Uso: Não usar. Riscos: —

**#201 RefreshButton** — 4.2 (D) · U1 C6 F7 R6 · evidência L3
- O que é: Setas giram e viram 'Updated'. Uso: Não usar. Riscos: —

**#202 FollowButton** — 4.0 (D) · U0.5 C6 F7 R6 · evidência L3
- O que é: Seguir em três tempos (fecha, check, abre). Uso: Não usar. Riscos: —

**#203 MuteToggle** — 4.0 (D) · U0.5 C6 F7 R6 · evidência L3
- O que é: Alto-falante com ondas e corte. Uso: Possível em Configurações (sons) se adotar sons. Riscos: —

**#204 PollVote** — 4.0 (D) · U0.5 C6 F7 R6 · evidência L3
- O que é: Votação de um toque com barras. Uso: Não usar. Riscos: —

**#205 UpvoteButton** — 3.8 (D) · U0 C6 F7 R6 · evidência L3
- O que é: Voto com preenchimento e +1 flutuante. Uso: Não usar. Riscos: —

**#206 ShareButton** — 3.7 (D) · U1 C5.5 F6 R5 · evidência L3
- O que é: Leque de ações em arco. Uso: Não usar. Riscos: —

**#207 ReactionPicker** — 3.5 (D) · U1 C5.5 F5 R5 · evidência L3
- O que é: Bandeja de reações. Uso: Não usar. Riscos: —


### Navegação e containers

**#208 Collapsible** — 7.3 (B) · U7 C7 F7.5 R8 · evidência L2
- O que é: Seção recolhível: trigger, conteúdo medido por ResizeObserver, indicador com chevron girando.
- Arquivos: `components/motion/collapsible.tsx` (+2 de apoio; 377 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react com altura medida, layout='position' no trigger. · API: open/defaultOpen, onOpenChange, disabled, Collapsible/Trigger/Content/Indicator.
- A11y/toque: aria-expanded/controls, content inert+aria-hidden quando fechado, foco devolvido ao trigger; trigger min-h-10 (40 px).
- Usar em: Hoje: expandir cartão de refeição para ver itens; Plano: opções da refeição; Chat: bolha longa ('Mostrar mais').
- Adaptação: Subir trigger para 48 px; troca de tokens; se quiser sem motion, usar grid-template-rows 0fr→1fr com transition 200 ms.
- Riscos: Anima a altura medida (propriedade de layout) — aceitável em poucos itens.

**#209 Tabs (pill/segment/underline com indicador deslizante)** — 6.2 (C) · U6 C7 F5 R7 · evidência L2
- O que é: Abas com indicador por useSpring (x/y/largura/altura), rolagem horizontal com setas e ícones opcionais.
- Arquivos: `components/motion/tabs.tsx` (+7 de apoio; 1444 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react useSpring + MotionConfig; som opcional. · API: value, onValueChange, variant, icons, sound, TabsList/Trigger/Panel.
- A11y/toque: Roving tabindex, ids de painel, setas de rolagem 36 px; indicador mede em coordenadas de página (layoutRoot).
- Usar em: Tabs segmentado de Progresso (7d/30d/90d) e do Plano: só ganha o indicador deslizante.
- Adaptação: O DS já tem Tabs: copiar apenas a técnica do indicador (um span com transform: translateX + largura medida, 200 ms ease-out) em CSS.
- Riscos: 8 arquivos no fecho; mola longa (mass 1.2) passa de 250 ms.

**#210 Alert** — 6.0 (C) · U4 C7 F7 R8 · evidência L2
- O que é: Alerta com transições de entrada/fechamento.
- Arquivos: `components/motion/alert.tsx` (+4 de apoio; 474 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react. · API: variant, open, AlertClose.
- A11y/toque: role alert/status.
- Usar em: O DS já tem Notice; copiar a saída animada (altura + opacidade) para dispensar avisos.
- Adaptação: —
- Riscos: —

**#211 Card (partes, selecionável)** — 5.8 (C) · U3 C7 F8 R8 · evidência L3
- O que é: Card composto (header/title/action/content/footer) com estado selecionável e feedback de pressão.
- Arquivos: `components/motion/card.tsx` (+2 de apoio; 287 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion. · API: variant, size, selectable.
- A11y/toque: Selecionável compõe com Checkbox/Radio.
- Usar em: O DS já tem Card; só o estado selecionável com pressão pode inspirar as opções de refeição no Plano.
- Adaptação: Usar CSS :active.
- Riscos: Duplica Card.

**#212 BouncyAccordion** — 5.1 (C) · U3 C6.5 F7 R6 · evidência L2
- O que é: Acordeão de uma abertura com mola pesada.
- Arquivos: `components/motion/bouncy-accordion.tsx` (+2 de apoio; 458 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: layout spring. · API: items, value.
- A11y/toque: Reduced-motion seguro.
- Usar em: Plano: lista de refeições (mas o 'bouncy' é decorativo; use Collapsible).
- Adaptação: —
- Riscos: Quique decorativo.

**#213 Dock (pílula ativa deslizante)** — 5.0 (C) · U3 C6 F7 R6 · evidência L2
- O que é: Dock de ícones com pílula ativa compartilhada (sem a magnificação do macOS).
- Arquivos: `components/motion/dock.tsx` (+2 de apoio; 193 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: layoutId + backdrop-blur-xl. · API: Dock/DockItem/DockSeparator, size, active.
- A11y/toque: Botões; backdrop-blur-xl custa no iOS.
- Usar em: NavBar inferior: indicador da aba ativa deslizando.
- Adaptação: Substituir o blur por fundo sólido #FFFFFF; respeitar safe area.
- Riscos: backdrop-filter pesado.

**#214 AspectRatio** — 4.8 (D) · U0.5 C7 F8 R8 · evidência L3
- O que é: Mídia com transição de proporção. Uso: Não usar. Riscos: —

**#215 BounceSidebar** — 4.2 (D) · U1.5 C6 F6 R6 · evidência L3
- O que é: Ponto ativo salta entre destinos em curva.
- Arquivos: `components/motion/bounce-sidebar.tsx` (+2 de apoio; 380 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: spring. · API: items.
- A11y/toque: —
- Usar em: Ideia para o marcador da NavBar (decorativo demais).
- Adaptação: —
- Riscos: Decorativo.

**#216 Pagination** — 4.2 (D) · U0.5 C6 F7 R7 · evidência L3
- O que é: Paginação com pílula deslizante. Uso: Não usar. Riscos: —

**#217 SharedLayoutBackground** — 3.7 (D) · U1 C4 F7 R6 · evidência L3
- O que é: Pílula que desliza entre itens sob hover. Uso: Não usar. Riscos: Hover.

**#218 FileTree** — 3.6 (D) · U0 C6 F6 R6 · evidência L3
- O que é: Árvore de arquivos/pastas. Uso: Não usar. Riscos: —

**#219 Table (editable)** — 3.6 (D) · U2.5 C5 F3 R5 · evidência L3
- O que é: Variante com células editáveis.
- Arquivos: `components/motion/table/index.tsx` (+19 de apoio; 2250 linhas no fecho) · Deps: @tanstack/react-virtual (~4–5 kB gz); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: idem. · API: idem.
- A11y/toque: idem.
- Usar em: Não usar.
- Adaptação: —
- Riscos: —

**#220 Table virtualizada (data / editable / async)** — 3.6 (D) · U2.5 C5 F3 R5 · evidência L3
- O que é: Tabela com 10 mil+ linhas, ordenação, seleção, redimensionar colunas.
- Arquivos: `components/motion/table/index.tsx` (+19 de apoio; 2250 linhas no fecho) · Deps: @tanstack/react-virtual (~4–5 kB gz); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: @tanstack/react-virtual + motion. · API: columns, rows.
- A11y/toque: Teclado; cabeçalho fixo.
- Usar em: Eventual histórico em tabela (Configurações); a lista de cards basta.
- Adaptação: —
- Riscos: Peso do virtual + 2,2 mil linhas.

**#221 Breadcrumb** — 3.4 (D) · U0 C5 F6 R6 · evidência L3
- O que é: Trilha com overflow em hover. Uso: Não usar. Riscos: Hover.

**#222 Table (async)** — 3.2 (D) · U1.5 C5 F3 R5 · evidência L3
- O que é: Variante com carregamento assíncrono.
- Arquivos: `components/motion/table/index.tsx` (+19 de apoio; 2250 linhas no fecho) · Deps: @tanstack/react-virtual (~4–5 kB gz); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: idem. · API: idem.
- A11y/toque: idem.
- Usar em: Não usar (dados locais).
- Adaptação: —
- Riscos: —

**#223 ImageViewer (lightbox morfante)** — 3.0 (D) · U1 C5 F3 R5 · evidência L3
- O que é: Galeria/anexos com zoom e pan. Uso: Não usar (zoom é proibido no app). Riscos: Conflita com 'sem zoom'.

**#224 InfiniteMasonry** — 3.0 (D) · U0.5 C5 F4 R5 · evidência L3
- O que é: Mosaico virtualizado. Uso: Não usar. Riscos: —

**#225 PreviewRail** — 3.0 (D) · U0.5 C4 F5 R5 · evidência L3
- O que é: Trilho de marcas que forma pirâmide no hover e mostra prévia. Uso: Não usar (hover). Riscos: Hover-only.

**#226 AnimatedSidebar** — 2.9 (D) · U0 C6 F3 R5 · evidência L3
- O que é: Barra lateral que vira trilho de ícones e sheet no mobile. Uso: Não usar: app usa NavBar inferior. Riscos: 1,8 mil linhas.


### Gráficos

**#227 LineChart (linha/área, séries, cruzeta)** — 7.4 (B) · U9 C7 F5 R7 · evidência L2
- O que é: SVG com séries múltiplas, valores nulos como lacuna, domínio automático ('nice'), cruzeta que gruda no ponto, tooltip, legenda que esconde séries e tabela de dados para leitor de tela.
- Arquivos: `components/charts/line-chart.tsx` (+25 de apoio; 2413 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: SVG + motion springs por ponto (useAnimatedPoints); inspetor = <input type=range> invisível (um tab stop, touch-pan-y, toque-para-inspecionar). · API: series, categories, variant, curve, domain, activeId, hiddenSeries, formatValue, formatTick, label, status ('loading' com placeholder), labels.
- A11y/toque: Tabela oculta com os dados, aria-valuetext, seta/Home/End; Intl 'en' como padrão (precisa pt-BR).
- Usar em: Progresso: peso diário + média móvel (2 séries; dias sem pesagem viram lacuna).
- Adaptação: Passar formatValue/formatTick em pt-BR; cor das séries com tokens; adicionar linha de meta (não existe); limitar animação a 220 ms.
- Riscos: Falta linha de referência/meta; 26 arquivos; anima cada ponto por mola (testar com 90+ pontos no iPhone).

**#228 Sparkline** — 7.0 (B) · U7 C7 F6.5 R7.5 · evidência L2
- O que é: Tendência compacta com badge de variação e leitura opcional.
- Arquivos: `components/charts/sparkline.tsx` (+10 de apoio; 1064 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: SVG + motion. · API: data (null = lacuna), labels, label, variant, curve, color, height, showDelta, invertDelta, interactive, formatValue, messages.
- A11y/toque: interactive adiciona um tab stop; resumo acessível.
- Usar em: Hoje/Progresso: mini-tendência de peso e kcal dentro de cards.
- Adaptação: invertDelta=true para peso quando perder é bom; tokens.
- Riscos: Cor só por variação → acompanhar texto (+0,4 kg).

**#229 DonutChart (segmentos, centro e legenda ligados)** — 6.8 (B) · U7 C7 F6 R7 · evidência L2
- O que é: Anel de segmentos arredondados, leitura central e legenda sincronizados.
- Arquivos: `components/charts/donut-chart.tsx` (+10 de apoio; 861 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: SVG + motion. · API: segments, thickness, gap, activeId, onSelect, selectedId, formatValue, label, labels.
- A11y/toque: Legenda é texto (cor nunca sozinha); ativo por foco/hover; sem touch-action especial.
- Usar em: Progresso/Hoje: distribuição P/C/G em % (com rótulos).
- Adaptação: Cores = #2F5FD0/#C8780A/#8A4FD6 e rótulo 'Proteína/Carboidrato/Gordura' sempre na legenda; o Ring do DS cobre kcal.
- Riscos: —

**#230 BarChart (agrupado/empilhado/horizontal)** — 6.7 (B) · U8 C6.5 F4.5 R6.5 · evidência L2
- O que é: Barras que crescem, reordenam e reescalam por mola, com tooltip, legenda e tabela de dados.
- Arquivos: `components/charts/bar-chart.tsx` (+31 de apoio; 3709 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: SVG + motion + floating-ui no tooltip. · API: series, categories, layout, orientation, sort, max, formatValue, labels.
- A11y/toque: Inspetor de teclado; barras sem rótulo de cor sozinho se legenda.
- Usar em: Progresso: kcal por dia da semana (com linha de meta a adicionar) e proteína diária.
- Adaptação: max fixo = meta; pt-BR; tokens; sem floating-ui se trocar o tooltip por texto fixo.
- Riscos: 3,7 mil linhas (floating-ui via tooltip).

**#231 CompositionChart (empilhado 100%)** — 5.7 (C) · U6 C6 F4.5 R6 · evidência L2
- O que é: Barras/áreas que somam 100% por período com legenda interativa.
- Arquivos: `components/charts/composition-chart.tsx` (+22 de apoio; 2829 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: SVG + motion + floating-ui. · API: series, periods, view, period, formatValue.
- A11y/toque: Tooltip por período; legenda interativa.
- Usar em: Progresso: divisão de macros por dia (P/C/G somando 100%).
- Adaptação: Cores dos macros com rótulos.
- Riscos: 2,8 mil linhas.

**#232 HeatCalendar (calendário de intensidade)** — 5.5 (C) · U6 C5.5 F4 R6 · evidência L2
- O que é: Grade semanal tipo contribuições, seleção de intervalo, legenda e tooltip; semana começa na segunda.
- Arquivos: `components/charts/heat-calendar.tsx` (+24 de apoio; 2926 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: SVG/DOM + motion (onda diagonal). · API: values[semana][dia] 0..1, weeks, unit, maxCount, endDate, color, selection.
- A11y/toque: Células pequenas (<48 px) com área de acerto até metade do gap; tooltip por hover/foco.
- Usar em: Progresso: constância (dias que bateu a meta) nas últimas 12 semanas.
- Adaptação: Mono-cor #0E7C5F com 4 níveis + legenda textual; tocar mostra o dia num texto fixo (sem tooltip).
- Riscos: Células pequenas; onda de entrada decorativa.

**#233 StatusBar (histórico de status)** — 5.3 (C) · U5 C6 F4.5 R6 · evidência L3
- O que é: Barras arredondadas que mostram o status por período (como status page).
- Arquivos: `components/charts/status-bar.tsx` (+22 de apoio; 2681 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: SVG + motion + floating-ui. · API: periods, status.
- A11y/toque: Tooltip por período.
- Usar em: Progresso: 'dias dentro/fora da meta' dos últimos 30 dias.
- Adaptação: Estados com texto.
- Riscos: —

**#234 PriceTargetFan** — 4.2 (D) · U3 C6 F3.5 R5.5 · evidência L3
- O que é: Histórico de preço com leque de metas e cursor.
- Arquivos: `components/charts/price-target-fan.tsx` (+25 de apoio; 3200 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: SVG. · API: history, targets.
- A11y/toque: Cursor por teclado.
- Usar em: Progresso: peso real + faixa de trajetória até o objetivo (ideia boa, adaptação grande).
- Adaptação: —
- Riscos: Semântica financeira.

**#235 ReturnsCalendar** — 4.0 (D) · U2 C6 F4 R6 · evidência L3
- O que é: Calendário mensal de retornos compostos.
- Arquivos: `components/charts/returns-calendar.tsx` (+23 de apoio; 2983 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: SVG. · API: years, months.
- A11y/toque: Tooltip.
- Usar em: Adaptável a 'variação de peso mensal'; baixa prioridade.
- Adaptação: —
- Riscos: Semântica financeira.

**#236 Treemap** — 3.8 (D) · U1.5 C6 F4 R6 · evidência L3
- O que é: Blocos proporcionais.
- Arquivos: `components/charts/treemap.tsx` (+27 de apoio; 3258 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: SVG. · API: —
- A11y/toque: —
- Usar em: Não usar.
- Adaptação: —
- Riscos: —

**#237 FunnelChart** — 3.6 (D) · U1 C6 F4 R6 · evidência L3
- O que é: Funil. Uso: Não usar. Riscos: —

**#238 BumpChart** — 3.4 (D) · U0.5 C6 F4 R6 · evidência L3
- O que é: Ranking ao longo do tempo. Uso: Não usar. Riscos: —

**#239 CandlestickChart** — 3.4 (D) · U0 C6 F5 R6 · evidência L3
- O que é: Velas OHLC. Uso: Não usar. Riscos: —

**#240 OrderBook** — 3.4 (D) · U0 C6 F5 R6 · evidência L3
- O que é: Livro de ofertas. Uso: Não usar. Riscos: —

**#241 SankeyChart** — 3.4 (D) · U0.5 C6 F4 R6 · evidência L3
- O que é: Fluxos ponderados. Uso: Não usar. Riscos: —

**#242 LiquidityHeatmap** — 3.2 (D) · U0 C6 F4 R6 · evidência L3
- O que é: Faixas de liquidez. Uso: Não usar. Riscos: —

**#243 VolumeProfile** — 3.2 (D) · U0 C6 F4 R6 · evidência L3
- O que é: Volume por preço. Uso: Não usar. Riscos: —


### Decorativo

**#244 ScrollReveal** — 4.6 (D) · U1.5 C6.5 F7.5 R6 · evidência L3
- O que é: Aparecer ao entrar na viewport.
- Arquivos: `components/motion/scroll-reveal.tsx` (+6 de apoio; 655 linhas no fecho) · Deps: clsx (<1 kB gz); lenis (~4–5 kB gz); lenis/react; motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: useInView. · API: —
- A11y/toque: —
- Usar em: Possível em Progresso (cards entrando); baixa prioridade.
- Adaptação: —
- Riscos: Decorativo.

**#245 ScrollProgress** — 4.2 (D) · U1 C6 F7 R6 · evidência L3
- O que é: Barra de progresso de leitura. Uso: Não usar. Riscos: —

**#246 BeforeAfterSlider** — 4.1 (D) · U1 C6.5 F6 R6 · evidência L3
- O que é: Comparador de duas imagens com divisor arrastável. Uso: Só se o app ganhar fotos de progresso (não previsto). Riscos: —

**#247 QRCode animado** — 3.8 (D) · U0.5 C6 F6 R6 · evidência L3
- O que é: QR em canvas que se constrói em partículas. Uso: Não usar. Riscos: —

**#248 Marquee** — 3.4 (D) · U0 C5 F7 R5 · evidência L3
- O que é: Rolagem infinita com pausa no hover. Uso: Não usar. Riscos: Animação contínua.

**#249 TiltCard** — 3.4 (D) · U0 C4 F8 R5 · evidência L3
- O que é: Inclinação 3D com brilho que segue o cursor. Uso: Não usar. Riscos: Decorativo.

**#250 Parallax** — 3.3 (D) · U0 C5 F7 R4 · evidência L3
- O que é: Parallax por scroll. Uso: Não usar. Riscos: Decorativo.

**#251 ScrollTo** — 3.2 (D) · U1 C4 F6 R4 · evidência L3
- O que é: Botão de rolar até âncora. Uso: Não usar. Riscos: —

**#252 Timeline** — 3.2 (D) · U1 C5 F4 R5 · evidência L3
- O que é: Linha do tempo arrastável. Uso: Não usar. Riscos: —

**#253 CylinderCarousel** — 3.1 (D) · U0.5 C5 F5 R4 · evidência L3
- O que é: Carrossel 3D em cilindro. Uso: Não usar. Riscos: Decorativo.

**#254 Bookshelf** — 3.0 (D) · U0 C5 F5 R5 · evidência L3
- O que é: Estante de lombadas que gira em 3D. Uso: Não usar. Riscos: Decorativo.

**#255 AvatarGroup** — 2.8 (D) · U0 C4 F5 R5 · evidência L3
- O que é: Avatares sobrepostos que abrem em hover. Uso: Não usar. Riscos: —

**#256 ShaderBackground (WebGL)** — 2.4 (D) · U0 C4 F6 R1 · evidência L2
- O que é: Fundos por shaders (@paper-design). Uso: Não usar: dependência pesada, WebGL, decorativo. Riscos: Peso e bateria.

**#257 WaveReveal** — 2.0 (D) · U0.5 C3 F3 R3 · evidência L3
- O que é: Transição entre telas com onda colorida em canvas. Uso: Não usar. Riscos: Decorativo, pesado.

**#258 SmoothScroll (Lenis)** — 1.8 (D) · U0 C2 F5 R2 · evidência L3
- O que é: Provider de rolagem suave Lenis. Uso: Não usar: briga com a rolagem nativa/momentum do iOS e com overscroll-behavior:none. Riscos: Dependência extra; sequestra scroll.

**#259 ThemeToggle (View Transitions)** — 1.8 (D) · U0 C2 F4 R3 · evidência L2
- O que é: Alterna tema repintando a página por clip-path. Uso: Não usar: tema claro único; injeta <style> (bloqueado por style-src 'self'). Riscos: Quebra a CSP e é inútil.


### Texto e números

**#260 AnimatedNumber (count-up)** — 7.8 (B) · U7 C8 F9 R8 · evidência L1
- O que é: Número que conta até o novo valor (EASE_OUT, 1,2 s) e só inicia ao entrar na viewport.
- Arquivos: `components/motion/animated-number.tsx` (+5 de apoio; 580 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion animate() + useState por frame; tabular-nums. · API: value, duration=1.2, format, startOnView, className.
- A11y/toque: Reduced-motion: valor direto. Fora de leitores de tela: o texto muda a cada frame (sem aria-live).
- Usar em: Hoje: kcal restantes no centro do Ring; Progresso: valores de resumo (média da semana).
- Adaptação: Reduzir duration para 0,35–0,6 s; formato pt-BR (toLocaleString('pt-BR')); desligar startOnView para valores já na tela.
- Riscos: setState por frame (re-render de um span: barato, mas mensurável em listas).

**#261 NumberTicker (dígitos que rolam)** — 6.5 (B) · U6 C7 F7 R6.5 · evidência L2
- O que é: Cada dígito rola numa coluna 0–9; chaves por casa decimal; texto sr-only com o valor.
- Arquivos: `components/motion/number-ticker.tsx` (+4 de apoio; 524 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react (y em em), blur opcional, clip-path. · API: value, pad, decimals, duration, stagger, prefix, suffix, blur, locale, format.
- A11y/toque: sr-only com valor completo, dígitos aria-hidden; reduced-motion sem animação.
- Usar em: Hoje: kcal e macros ao adicionar um alimento (os dígitos rolam por ≈250 ms).
- Adaptação: stagger 0; blur desligado; tabular-nums; duração ≤250 ms.
- Riscos: Um motion.span por dígito; com blur=true há filtro de até 10 px por dígito (deixar desligado).

**#262 TextShimmer** — 6.4 (C) · U6 C5 F7.5 R8 · evidência L1
- O que é: Texto com faixa de brilho varrendo via background-clip:text e @keyframes.
- Arquivos: `components/motion/text-shimmer.tsx` (+7 de apoio; 853 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: CSS (gradiente + keyframes). Injeta o @keyframes por um <style> no JSX. · API: children, as, duration=2.5.
- A11y/toque: Reduced-motion: regra @media dentro do <style>.
- Usar em: Chat: indicador 'Pensando…' do agente.
- Adaptação: OBRIGATÓRIO: mover as duas linhas de @keyframes para o CSS global (o <style> do JSX é bloqueado por style-src 'self'); cores via tokens (#56615B → #0F1412).
- Riscos: CSP: sem o ajuste a animação simplesmente não roda.

**#263 DigitSwap** — 6.2 (C) · U5 C7 F7 R7 · evidência L2
- O que é: Glifos em slots fixos que trocam de direção definida.
- Arquivos: `components/motion/digit-swap.tsx` (+4 de apoio; 524 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: AnimatePresence por glifo. · API: value, direction, stagger.
- A11y/toque: Slots fixos evitam salto de layout.
- Usar em: Contador de porções (usado pelo AdaptiveStepper).
- Adaptação: —
- Riscos: —

**#264 ActionSwap (base)** — 5.0 (C) · U3 C6 F7 R6 · evidência L3
- O que é: Slot de botão que troca texto/ícone com blur.
- Arquivos: `components/motion/action-swap.tsx` (+2 de apoio; 470 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion. · API: —
- A11y/toque: —
- Usar em: Troca de rótulos de botões (mas TextMorph cobre).
- Adaptação: —
- Riscos: —

**#265 ActionSwap Blur** — 4.9 (D) · U2.5 C6 F7.5 R6 · evidência L3
- O que é: Variante blur da troca de rótulo (wrapper de ~33 linhas sobre action-swap).
- Arquivos: `components/motion/action-swap-blur.tsx` (+3 de apoio; 503 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion. · API: —
- A11y/toque: —
- Usar em: Opcional.
- Adaptação: —
- Riscos: Redundante entre si.

**#266 ActionSwap Cascade** — 4.9 (D) · U2.5 C6 F7.5 R6 · evidência L3
- O que é: Variante cascade da troca de rótulo (wrapper de ~33 linhas sobre action-swap).
- Arquivos: `components/motion/action-swap-cascade.tsx` (+3 de apoio; 503 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion. · API: —
- A11y/toque: —
- Usar em: Opcional.
- Adaptação: —
- Riscos: Redundante entre si.

**#267 ActionSwap Roll** — 4.9 (D) · U2.5 C6 F7.5 R6 · evidência L3
- O que é: Variante roll da troca de rótulo (wrapper de ~33 linhas sobre action-swap).
- Arquivos: `components/motion/action-swap-roll.tsx` (+3 de apoio; 503 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion. · API: —
- A11y/toque: —
- Usar em: Opcional.
- Adaptação: —
- Riscos: Redundante entre si.

**#268 TextCascade** — 4.7 (D) · U2 C6.5 F7 R6 · evidência L3
- O que é: Troca de texto letra a letra em cascata.
- Arquivos: `components/motion/text-cascade.tsx` (+7 de apoio; 853 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: AnimatePresence. · API: —
- A11y/toque: —
- Usar em: Opcional em trocas de rótulo.
- Adaptação: —
- Riscos: —

**#269 TextReveal** — 4.7 (D) · U2 C6.5 F7 R6 · evidência L3
- O que é: Revelação de texto por mola.
- Arquivos: `components/motion/text-reveal.tsx` (+8 de apoio; 1010 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion variants por palavra/letra. · API: children, mode.
- A11y/toque: Reduced-motion ok.
- Usar em: Possível para texto de resposta do agente (mas custo por palavra alto).
- Adaptação: —
- Riscos: Um elemento por unidade de texto.

**#270 TextScramble** — 4.0 (D) · U0.5 C6 F7 R6 · evidência L3
- O que é: Decodificação aleatória de caracteres. Uso: Não usar. Riscos: Decorativo.

**#271 ChromaticTextReveal** — 3.9 (D) · U0.5 C6 F7 R5 · evidência L3
- O que é: Varredura cromática no texto. Uso: Não usar. Riscos: Decorativo.


### Overlays

**#272 BottomSheet (arrastável, snap points)** — 5.9 (C) · U6 C5.5 F6 R6 · evidência L1
- O que é: Sheet inferior com pontos de encaixe, arrasto só pela alça, fling para fechar, focus trap, scroll lock fixo e portal.
- Arquivos: `components/motion/bottom-sheet.tsx` (+10 de apoio; 881 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react drag='y' + useDragControls, tween 500 ms EASE_DRAWER, PresenceGate (inert na saída), useScrollLock({fixed}). · API: open, onOpenChange, snapPoints=[0.5,0.92], defaultSnap, title, description, dismissThreshold, labels.
- A11y/toque: role=dialog aria-modal, foco preso, Esc fecha, alça com touch-none e TOUCH_GESTURE_CONTENT_CLASS; usa 'vh' (não dvh) e não aplica safe-area-inset-bottom; backdrop-blur-sm.
- Usar em: Substituição de alimento e Adicionar alimento: já existe BottomSheet no DS — usar como referência de arrasto/snap/scroll lock.
- Adaptação: Trazer para o BottomSheet existente: arrasto pela alça + limiares de fling, scroll lock com position:fixed (iOS), foco preso; trocar 500 ms por ≈220 ms ease-out, vh por dvh, adicionar padding-bottom: env(safe-area-inset-bottom), tirar o blur.
- Riscos: Animação de 500 ms contraria a régua (150–250 ms); vh quebra com barras do Safari/teclado; sem safe-area.

**#273 ContextMenu (long-press, 520 ms)** — 5.4 (C) · U5 C6 F5 R6 · evidência L1
- O que é: Menu contextual: botão direito, tecla ContextMenu e long-press de toque/caneta que abre na posição do dedo.
- Arquivos: `components/motion/context-menu.tsx` (+10 de apoio; 1530 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react; timer de 520 ms, tolerância de 10 px, holdSelection() trava seleção durante o gesto, cancela em pointercancel. · API: ContextMenu/Trigger/Content/Item/Checkbox/Radio, openAt.
- A11y/toque: Teclado (Shift+F10), typeahead; TOUCH_GESTURE_CONTENT_CLASS; não usa touch-none (a página ainda rola).
- Usar em: Hoje: segurar um item da refeição → Substituir / Editar quantidade / Excluir (atalho; deve existir também botão '⋯' visível).
- Adaptação: Aproveitar só o hook de long-press (520 ms, 10 px, holdSelection); reutilizar BottomSheet do DS como o 'menu' no iPhone.
- Riscos: Long-press sem alternativa visível não é descobrível; 1,5 mil linhas no fecho.

**#274 AnimatedToastStack (ilha de toasts)** — 4.2 (D) · U4 C5 F3 R5 · evidência L2
- O que é: Toasts numa 'ilha' que mola de ponto→pílula→card e abre em lista no hover; hook com timers que pausam em hover/aba oculta.
- Arquivos: `components/motion/animated-toast-stack.tsx` (+25 de apoio; 3720 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react + sons opcionais + portal. · API: toasts, onDismiss, position, maxVisible, sound, onPause/onResume; hook useAnimatedToastStack (show/update/dismiss).
- A11y/toque: Região 'Notificações'; swipe para dispensar; 'progress' declarado mas não implementado.
- Usar em: O DS já tem Snackbar com 'Desfazer' — só o hook de timers (pausar com a aba oculta) e o 'loading→sucesso' interessam.
- Adaptação: Copiar a lógica de timers do hook para o Snackbar.
- Riscos: Ilha com hover é decorativa; 3,7 mil linhas no fecho.

**#275 Drawer (lateral)** — 4.2 (D) · U1 C6 F7 R6 · evidência L3
- O que é: Painel lateral com mola, backdrop e scroll lock. Uso: Não usar (padrão do app é sheet inferior). Riscos: —

**#276 DropdownMenu** — 4.1 (D) · U3 C5.5 F4 R5 · evidência L3
- O que é: Menu suspenso com realce deslizante e submenus.
- Arquivos: `components/motion/dropdown-menu.tsx`, `components/motion/popover-position.ts` (+18 de apoio; 2383 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion + portal. · API: —
- A11y/toque: Teclado completo.
- Usar em: Menu '⋯' do item — melhor como BottomSheet no iPhone.
- Adaptação: —
- Riscos: Popover.

**#277 MorphingModal** — 4.1 (D) · U2 C5.5 F6 R5 · evidência L3
- O que é: Modal que muda de altura entre views internas com blur.
- Arquivos: `components/motion/morphing-modal.tsx` (+8 de apoio; 739 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: layout + blur crossfade. · API: —
- A11y/toque: Foco.
- Usar em: Fluxo de várias etapas da importação (fase 3) — mas BottomSheet resolve.
- Adaptação: —
- Riscos: Blur forte em sobreposição.

**#278 Tooltip (hover/foco/toque)** — 4.1 (D) · U3 C5.5 F4 R5 · evidência L2
- O que é: Tooltip composto com corredor de ponteiro, colisão e suporte a toque.
- Arquivos: `components/motion/tooltip.tsx` (+12 de apoio; 1958 linhas no fecho) · Deps: @floating-ui/dom (~6–9 kB gz, via Tooltip/Popover); clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: floating-ui + motion. · API: content, side, align.
- A11y/toque: Aparece também por foco e toque; um por vez.
- Usar em: Eventual explicação de macros (P/C/G) ao tocar; no mobile prefira texto visível.
- Adaptação: Texto sempre visível (regra: rótulo nunca só por cor).
- Riscos: Peso do floating-ui, que também é puxado por vários outros componentes.

**#279 Popover Morph** — 4.1 (D) · U2 C5.5 F5 R6 · evidência L3
- O que é: Painel revelado do canto mais próximo ao gatilho.
- Arquivos: `components/motion/popover-morph.tsx` (+7 de apoio; 1005 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); react-dom (já no app; createPortal); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: clip em mola única. · API: —
- A11y/toque: —
- Usar em: Não usar.
- Adaptação: —
- Riscos: —

**#280 PullToRefresh** — 4.0 (D) · U2 C5 F6 R5 · evidência L2
- O que é: Container com puxar-para-atualizar: resistência, limiar, indicador e refresh assíncrono.
- Arquivos: `components/motion/pull-to-refresh.tsx` (+4 de apoio; 832 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: touchstart/move (passive:false) + pointer; overscroll-contain. · API: onRefresh, refreshing, threshold, maxPull, labels.
- A11y/toque: Sem touch-none (o elemento é o scroller).
- Usar em: Nada: app 100% offline; com overscroll-behavior:none a lib não ajuda em sincronizar.
- Adaptação: —
- Riscos: Conflito com overscroll none.

**#281 CenterMorphModal** — 3.0 (D) · U1 C5 F3 R5 · evidência L3
- O que é: Modal que se desdobra do centro. Uso: Não usar. Riscos: —

**#282 Popover gooey** — 2.7 (D) · U0.5 C4 F5 R3 · evidência L3
- O que é: Painel que 'escorre' do gatilho via filtro SVG goo. Uso: Não usar: filtro SVG gooey é pesado no iOS. Riscos: Jank no iPhone; decorativo.


### Botões e confirmação

**#283 HoldActionButton (apertar e segurar)** — 7.5 (B) · U8 C7.5 F7 R7 · evidência L1
- O que é: Botão que só dispara depois de segurar: um líquido sobe (vertical) ou varre (horizontal) enquanto o dedo está pressionado; solta antes e volta.
- Arquivos: `components/motion/hold-action-button.tsx` (+5 de apoio; 812 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react: transform+opacity no preenchimento, clip-path estático no wrapper (correção de Safari), onAnimationComplete dispara o callback; pointer capture best-effort; ondas SVG animadas (decorativas). · API: children, type='vertical'|'horizontal', holdDuration (padrão 1600 ms), onHoldComplete, holdingLabel, completeLabel, fillClassName, labels.
- A11y/toque: Teclado: segurar Espaço/Enter preenche, soltar cancela (não há alternativa de 'um toque'). touch-none + select-none + -webkit-touch-callout:none + onContextMenu preventDefault (lida com callout do iOS). Cancela se o dedo sai do botão (mede getBoundingClientRect no pointermove), no blur e no pointercancel. Altura h-16 (64 px) ok. Reduced-motion troca movimento por fade de opacidade.
- Usar em: Hoje, cartão da refeição: 'Comi' com atalho de segurar (≈500–600 ms, não 1600 ms) e, com duração maior (≈800–1000 ms), ações destrutivas (excluir item, zerar dia). Tela Substituição: confirmar troca.
- Adaptação: Reescrever o preenchimento com var(--accent) (#0E7C5F) e texto branco; trocar 'bg-sky-400' fixo por token; remover as ondas SVG (decorativas) e deixar só o preenchimento linear; reduzir holdDuration; adicionar caminho de toque simples (toque curto marca + Snackbar 'Desfazer') porque segurar sozinho não é acessível a leitor de tela. Portar classes Tailwind para CSS.
- Riscos: Hold de 1,6 s é lento demais para ação diária; touch-none bloqueia rolagem se o dedo começar no botão (aceitável em botão pequeno, ruim em linha inteira); onda animada fere 'sem animação decorativa'; sem alternativa acessível embutida.

**#284 Button (base, spring de pressão)** — 6.4 (C) · U5 C7 F7 R8 · evidência L2
- O que é: Botão com whileTap scale 0.97, variantes primary/secondary/ghost/outline, tamanhos sm/md/lg/icon, ripple opcional e som opcional.
- Arquivos: `components/motion/button/base.tsx` (+12 de apoio; 1412 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react whileTap com SPRING_PRESS; hover só muda cor. · API: variant, size, pressScale, ripple, sound, ButtonLink.
- A11y/toque: Alturas h-8/h-10/h-12 (32/40/48 px): só 'lg' atinge 48 px; icon é 32×32. Reduced-motion remove o scale.
- Usar em: Polimento do Button do design system (feedback de pressão com mola) em todas as telas.
- Adaptação: Não substituir o Button existente; copiar só a ideia (transform scale(.97) em :active, 100–160 ms) em CSS puro, sem motion. Se adotar a lib, ajustar size 'md' para min-h 48 px.
- Riscos: Duplica o Button que o app já tem; adotar só por isso custa a dependência inteira do motion.

**#285 SlideActionButton (deslizar para confirmar)** — 6.2 (C) · U4 C8 F7 R8 · evidência L1
- O que é: Trilho com 'thumb' arrastável; passando de 82% confirma, senão volta com mola; ícone vira check durante o arrasto.
- Arquivos: `components/motion/slide-action-button.tsx` (+5 de apoio; 812 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react drag='x' + useMotionValue/useTransform (escala do preenchimento, caminho SVG do ícone), animate() com SPRING_LAYOUT. · API: children, completeLabel, threshold=0.82, resetDelay=1200, onComplete, thumbClassName, fillClassName, labels.
- A11y/toque: Thumb 56 px (size-14), touch-none só no thumb, trilho com TOUCH_GESTURE_CONTENT_CLASS; Enter/Espaço no thumb confirma (alternativa de teclado); aria-live no estado concluído; reduced-motion sem mola. Largura fixa w-72.
- Usar em: Ações raras e destrutivas em Perfil/Configurações: 'Apagar todos os dados', 'Importar e substituir plano' (fase 3).
- Adaptação: Trocar bg-muted/bg-primary por tokens; largura 100% do container; texto ≥14 px (já é text-sm); manter dragConstraints. Substitui confirmação modal em ações raras.
- Riscos: Gesto de arrastar na horizontal perto da borda esquerda pode disparar o gesto de 'voltar' do iOS em PWA; não serve para ações frequentes.

**#286 StatefulButton (idle → loading → sucesso/erro)** — 6.0 (C) · U5 C6.5 F6.5 R7 · evidência L2
- O que é: Botão que troca rótulo/ícone entre estados idle, loading, success e error com roll de texto.
- Arquivos: `components/motion/button/stateful.tsx` (+12 de apoio; 1412 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react AnimatePresence, ícones Lucide. · API: state, loadingText, successText, errorText, icon, labels.
- A11y/toque: Desabilita no loading; cores por estado (usa paleta Tailwind fixa).
- Usar em: Botão 'Enviar' do chat e 'Salvar' do Perfil com estado de envio/salvo/erro.
- Adaptação: Mapear cores de sucesso/erro para tokens próprios (não reutilizar âmbar/roxo/azul dos macros).
- Riscos: Mais uma variante de botão a manter; cores fixas.

**#287 ExpandableControl (ExpandableButton / ExpandableChip)** — 5.4 (C) · U3 C6.5 F7.5 R7 · evidência L2
- O que é: Botão/chip que, ao tocar, expande para mostrar rótulo ou ação à direita por continuidade de layout.
- Arquivos: `components/motion/expandable-control.tsx` (+1 de apoio; 276 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react layout + blur crossfade. · API: icon, label, actionIcon, actionLabel, onAction, collapseOnAction.
- A11y/toque: Botões reais; foco devolvido ao chip; hover mínimo.
- Usar em: Plano: chip de opção de refeição que revela 'trocar/remover' ao tocar.
- Adaptação: Garantir alvo ≥48 px; aqui chips têm ~36 px.
- Riscos: Layout animado em lista longa pode custar frames.

**#288 MetallicButton** — 3.8 (D) · U0.5 C5 F7 R6 · evidência L3
- O que é: Botão com acabamento metálico. Uso: Não usar: estética incompatível com o tema claro minimalista. Riscos: Decorativo.

**#289 ExpandingArrowButton (CTA com seta que expande)** — 3.7 (D) · U1 C4 F7 R6 · evidência L3
- O que é: CTA cujo tile de destaque cresce e vira uma trilha de setas pontilhadas ao passar o mouse/focar. Uso: Não usar: efeito decorativo de hover, sem equivalente no toque. Riscos: Hover como única forma de revelar o efeito; decorativo.

**#290 MagneticButton** — 3.3 (D) · U0.5 C3 F7 R6 · evidência L2
- O que é: Botão atraído pelo cursor. Uso: Não usar: puro efeito de cursor. Riscos: Decorativo; inútil no iPhone.


### Cassino/jogos

**#291 Crash (avião)** — 1.8 (D) · U0 C4 F1 R4 · evidência L3
- O que é: Jogo crash com avião de papel. Uso: Não usar: jogo de azar, nada a ver com o app. Riscos: Milhares de linhas sem uso.

**#292 Crash – balão** — 1.8 (D) · U0 C4 F1 R4 · evidência L3
- O que é: Variante balão. Uso: Não usar: jogo de azar, nada a ver com o app. Riscos: Milhares de linhas sem uso.

**#293 Crash – torre** — 1.8 (D) · U0 C4 F1 R4 · evidência L3
- O que é: Variante torre. Uso: Não usar: jogo de azar, nada a ver com o app. Riscos: Milhares de linhas sem uso.

**#294 Mines** — 1.8 (D) · U0 C4 F1 R4 · evidência L3
- O que é: Tabuleiro de minas. Uso: Não usar: jogo de azar, nada a ver com o app. Riscos: Milhares de linhas sem uso.

**#295 Plinko** — 1.8 (D) · U0 C4 F1 R4 · evidência L3
- O que é: Bolas por pinos. Uso: Não usar: jogo de azar, nada a ver com o app. Riscos: Milhares de linhas sem uso.

**#296 Slide** — 1.8 (D) · U0 C4 F1 R4 · evidência L3
- O que é: Roleta de cartas multiplicadoras. Uso: Não usar: jogo de azar, nada a ver com o app. Riscos: Milhares de linhas sem uso.

**#297 casino/game-parts + crash-parts** — 1.8 (D) · U0 C4 F1 R4 · evidência L3
- O que é: Peças compartilhadas dos jogos. Uso: Não usar. Riscos: —


### Internos reutilizáveis

**#298 IconSwap** — 7.0 (B) · U5.5 C7 F9 R8 · evidência L1
- O que é: Crossfade de ícone com escala/blur 2 px.
- Arquivos: `components/agents/icon-swap.tsx` · Deps: motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida)
- Técnica: AnimatePresence popLayout. · API: id.
- A11y/toque: —
- Usar em: Botão Copiar (copy → check), Comi → check.
- Adaptação: Copiar o arquivo (≈50 linhas); blur de 2 px opcional (pode zerar); duração ≤200 ms.
- Riscos: Depende de motion/AnimatePresence.

**#299 ClipResizeFrame** — 6.4 (C) · U6 C6.5 F6.5 R7 · evidência L2
- O que é: Card cuja borda inferior desliza quando o conteúdo cresce/encolhe sem animar height (clip).
- Arquivos: `components/agents/clip-resize-frame.tsx` · Deps: motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida)
- Técnica: motion animate + clip. · API: axis, edge, radius.
- A11y/toque: —
- Usar em: Cards de proposta que mudam de altura (antes/depois) e itens expansíveis.
- Adaptação: Tokens de borda; funciona sem motion se reescrito com clip-path.
- Riscos: —

**#300 AgentDisclosure** — 5.3 (C) · U3.5 C6.5 F6 R7 · evidência L3
- O que é: Disclosure colapsável usado por todo-list/tool-result.
- Arquivos: `components/agents/agent-disclosure.tsx` · Deps: motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida)
- Técnica: motion. · API: —
- A11y/toque: —
- Usar em: Base interna.
- Adaptação: —
- Riscos: —

**#301 Magnetic / Liquid / TooltipSurface / popover-position / menu-item-highlight / use-menu-navigation** — 3.4 (D) · U1 C5 F5 R5 · evidência L3
- O que é: Peças internas de efeito de cursor, filtro goo e posicionamento flutuante. Uso: Não usar. Riscos: Decorativo/dependem de hover.


### Feedback e status

**#302 TextMorph** — 6.3 (C) · U5 C6.5 F8 R7 · evidência L2
- O que é: Texto que se transforma: letras comuns deslizam, novas sobem, antigas caem.
- Arquivos: `components/motion/text-morph.tsx` (+2 de apoio; 334 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion layout + AnimatePresence. · API: children: string.
- A11y/toque: sr-only com o texto; reduced-motion.
- Usar em: Botão de ação: 'Comi' → 'Registrado'; 'Aprovar' → 'Aprovado'.
- Adaptação: Duração ≤200 ms; tokens.
- Riscos: —

**#303 Loader (17 variantes)** — 5.8 (C) · U4 C7 F7 R7 · evidência L2
- O que é: Indicadores: spinner, dots, bars, matriz, metaballs, ascii etc. por um prop size.
- Arquivos: `components/motion/loader.tsx` (+3 de apoio; 809 linhas no fecho) · Deps: clsx (<1 kB gz); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: CSS/SVG + motion; filtro SVG nas metaballs. · API: variant, size.
- A11y/toque: currentColor; reduced-motion vira pulso de opacidade.
- Usar em: Chat: indicador de carregamento / importação; só 'spinner' e 'dots'.
- Adaptação: Extrair 2 variantes; descartar o resto.
- Riscos: 644 linhas para usar 2 variantes.

**#304 AnimatedBadge** — 5.6 (C) · U4 C6 F7 R7 · evidência L2
- O que é: Selo de status com ícone e rótulo que rolam.
- Arquivos: `components/motion/animated-badge.tsx` (+2 de apoio; 312 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: layout + blur. · API: status, size, pulse.
- A11y/toque: text 10–12 px nos tamanhos pequenos.
- Usar em: Chips de status ('No plano', 'Acima da meta'); sempre com rótulo.
- Adaptação: Subir fonte p/ 14 px.
- Riscos: —


### Listas e reordenação

**#305 SortableList (reordenar com desfazer)** — 7.2 (B) · U8 C6.5 F6.5 R7 · evidência L1
- O que é: Lista reordenável por alça: Reorder.Group do motion, layout='position', teclas ↑/↓/Home/End movem a linha, botão Desfazer e região aria-live com a posição.
- Arquivos: `components/motion/sortable-list.tsx`, `components/motion/sortable-stack.tsx` (+3 de apoio; 661 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react Reorder + useDragControls; SPRING_LAYOUT. · API: items/defaultItems, onItemsChange, renderItem, getItemLabel, label, disabled, showUndo, itemClassName, labels; useSortableList.
- A11y/toque: Alça é <button> com aria-label e instruções; anúncios 'movido para posição X de N'; alça size-9 (36 px) com touch-none; reduced-motion zera mola.
- Usar em: Plano: reordenar refeições e opções; Perfil: ordem de favoritos.
- Adaptação: Aumentar a alça para 48 px; tokens; manter o desfazer (casa com o Snackbar 'Desfazer'); aria-live em pt-BR.
- Riscos: Reorder do motion é por eixo Y e re-renderiza a lista inteira durante o arrasto; testar em lista longa no iPhone.

**#306 SortableStack (alias de SortableList)** — 7.2 (B) · U8 C6.5 F6.5 R7 · evidência L1
- O que é: Re-exporta SortableList para compatibilidade com instalações antigas.
- Arquivos: `components/motion/sortable-stack.tsx` · Deps: nenhuma externa
- Técnica: idem. · API: idem.
- A11y/toque: idem.
- Usar em: Igual ao SortableList — é DUPLICATA (mesmo código).
- Adaptação: Usar só um.
- Riscos: Duplicata.

**#307 SwipeableList (deslizar para revelar ações)** — 7.1 (B) · U8 C6 F6.5 R7 · evidência L1
- O que é: Linhas que deslizam para esquerda/direita e revelam botões; mola de assentamento por distância/velocidade; só uma linha aberta por vez.
- Arquivos: `components/motion/swipeable-list.tsx` (+3 de apoio; 865 linhas no fecho) · Deps: clsx (<1 kB gz); lucide-react (~0,3–0,5 kB gz por ícone; o app já usa Lucide); motion/react (framer-motion v12; ~35–45 kB gz o bundle completo, estimativa não medida); tailwind-merge (~7 kB gz, substituível por clsx)
- Técnica: motion/react drag='x', animate() com mola calibrada, touch-pan-y (rolagem vertical preservada). · API: items (leftActions/rightActions), value/defaultValue, onAction, actionWidth=56, revealThreshold, closeOnAction, renderItem, classNames, labels.
- A11y/toque: Botões de ação 56 px; botão '⋯' só visível ao focar por teclado (sr-only) — no toque só existe o gesto; rail inert quando fechado.
- Usar em: Hoje: itens de refeição — deslizar para a esquerda = Substituir/Excluir (com Snackbar 'Desfazer').
- Adaptação: Adicionar um botão '⋯' sempre visível (descobribilidade); trocar tokens e cores de ação (excluir = vermelho próprio, não os macros); texto ≥14 px.
- Riscos: Gesto horizontal perto da borda esquerda compete com 'voltar' do iOS; ações escondidas; classes Tailwind.


## 7. IDEIAS (com ou sem componente pronto)

Convenção: **Esforço** = P (≤½ dia), M (1–3 dias), G (>3 dias). **Prioridade** alta/média/baixa. "Inspira" = componente/arquivo do zip que dá o ponto de partida.

### (a) Animações do chat
| # | Ideia | Como | Inspira | Esforço | Prior. |
|---|---|---|---|---|---|
| a1 | **Entrada de mensagem** | Só para mensagens novas (não no carregamento do histórico): `opacity 0→1` + `translateY(8px) scale(.95)→1`, 180–220 ms ease-out, `transform-origin` no canto de quem fala (inferior-direito para "minhas", inferior-esquerdo para o agente). Reduced-motion: só opacidade, 120 ms. | `Message animateIn` (mola 480/32/.62, origin por remetente) | P | alta |
| a2 | **"Digitando"** | 3 pontos de 4–5 px, `opacity .3↔.85` + `translateY 0↔-2px`, ciclo ≈1 s com 140 ms entre pontos; aparece depois de ≈400 ms de espera (evita piscar); texto `sr-only` "Agente digitando" + região `aria-live="polite"` anunciando uma vez. Reduced-motion: pontos estáticos com opacidade .45. | `MessageTyping` | P | alta |
| a3 | **Texto em streaming** | Não animar token a token (nenhum componente do zip faz isso; TextReveal/TextCascade são por mola e caros por letra). Acumular em um nó de texto; opcional: `@keyframes` de fade 120 ms só no último trecho (3–5 palavras). Manter o scroll com *follow output*; `aria-busy` na região até terminar; markdown renderizado ao final (ou incremental só de blocos completos). O demo do zip só fatia a string por cursor em `requestAnimationFrame`. | `MessageScroller`, `StreamingResponse`, `previews/chat-preview.tsx` | M | alta |
| a4 | **Indicador "pensando"** | Texto "Pensando…" com brilho passando (`background-clip:text`, 1,8 s) antes do 1º token; trocar para os pontos quando o texto começa. **Levar os `@keyframes` ao CSS global** (a CSP bloqueia o `<style>` do componente). | `ThinkingShimmer`/`TextShimmer` | P | média |
| a5 | **Aparecer o card de proposta** | `opacity+translateY(8px)`, 200 ms; o "Antes → Depois" em duas colunas (antes em #56615B riscado, depois com fundo verde claro e rótulo "Depois"); se o card cresce/encolhe, animar por *clip* (não por `height`). | `ApprovalCard`, `ClipResizeFrame` | M | alta |
| a6 | **Aprovar / Rejeitar** | Botões de 48 px lado a lado. Aprovar: spinner 150 ms → o card colapsa para "Aprovado ✓" (ícone desenha o check em 200 ms, `IconSwap`) → Snackbar "Mudança aplicada · Desfazer" (6 s). Rejeitar: card esmaece para "Rejeitado" em cinza (sem vermelho de alarme) com opção "Pedir outra". Estado sempre em texto, não só cor. | `ApprovalCard` (máquina de status), `StatusIcon`, `IconSwap`, `TextMorph` | M | alta |
| a7 | **Rolagem** | Auto-rolar enquanto o leitor está a <56 px do fim; soltar o controle ao rolar para cima; botão "Ir para o último" (entra 200 ms, sai 140 ms). Container com `100dvh` e `padding-bottom: env(safe-area-inset-bottom)`; campo fixo acima do teclado via `visualViewport` (nenhum componente do zip resolve isso). | `MessageScroller` | M | alta |
| a8 | **Estado da minha mensagem** | enviando (anel) → enviada (check) → falhou (ícone + "Tentar de novo"); sem "lida". | `MessageStatus`, `StatusIcon` | P | média |
| a9 | **Copiar** | `IconSwap` copiar→check por 1,6 s; `aria-live` "Copiado". | `CopyButton`, `useCopy` | P | alta |
| a10 | **Mostrar mais** em respostas longas | `collapsedLines=4` + botão 48 px. | `MessageBubbleCollapsible` | P | média |

### (b) Apertar e segurar (long-press) para "Comi" e adicionar rápido
**Recomendação principal:** o toque curto continua sendo o caminho normal e acessível (marca/abre) com Snackbar "Desfazer"; o *segurar* é um **atalho**, nunca a única via. O zip usa `holdDuration` padrão de 1600 ms, longo demais para uso diário.
- **Tempo:** 500–600 ms para ações reversíveis ("Comi", adicionar o alimento recente com a porção padrão) — mesmo patamar do long-press do `ContextMenu` do zip (520 ms) e da percepção nativa do iOS; 800–1000 ms para destrutivas/irreversíveis (excluir refeição, zerar dia). Mais que 1 s cansa.
- **Feedback visual:** (1) pressão imediata: `scale(.97)` em 100–150 ms; (2) depois de ≈120 ms de contato começa o anel — `<circle>` SVG com `stroke-dashoffset` de 100%→0 linear durante `holdDuration`, 3 px, #0E7C5F (ou preenchimento linear no botão, como `HoldActionButton`); toques curtos (<120 ms) nunca mostram nada; (3) ao completar: check desenhado em 200 ms (`stroke-dashoffset`), pulso `1→1.04→1` em 150 ms, número de kcal rolando no Ring (AnimatedNumber ≤400 ms) e Snackbar "Comi · Desfazer"; (4) soltar antes: anel recua em 150 ms ease-out.
- **Cancelamento:** `pointerup`/`pointercancel`, sair do botão (o zip mede o retângulo no `pointermove`; o ContextMenu usa tolerância de 10 px), `blur`, aba oculta. Preferir `touch-action: manipulation` (não `none`) para a rolagem seguir viva; se o dedo andar >10 px, cancelar e deixar rolar. O `HoldActionButton` do zip usa `touch-none`, que bloqueia rolagem iniciada no botão.
- **Háptico/som:** iOS Safari não tem `navigator.vibrate`; o zip web não traz nenhum háptico (só o toast React Native usa `expo-haptics`). Existe um truque conhecido (`<input type="checkbox" switch>` alternado por `label`, Safari 17.4+/iOS 18) que dá um tique tátil — **não verificado aqui** e pode não valer em PWA instalado; tratar como bônus. Som é opcional (`check-sound`), desligado por padrão, e some com o botão de silêncio.
- **Alternativa acessível:** botão normal sempre ativável por toque simples/VoiceOver (duplo toque) e teclado; o segurar acrescenta "Segure para ..." em `aria-describedby`; ações do segurar duplicadas no menu "⋯"/BottomSheet. O zip só oferece "segurar Espaço/Enter" (não é uma alternativa para quem não consegue segurar).
- **Convivência com seleção/menu de contexto do iOS (o app já trava seleção fora de campos):** no botão aplicar `-webkit-touch-callout: none; -webkit-user-select: none; user-select: none` (é o que `TOUCH_GESTURE_CLASS` do zip faz), `contextmenu` com `preventDefault`, `draggable=false` em imagens/links internos, Pointer Events com `setPointerCapture` dentro de `try/catch` (o WebKit lança `NotFoundError` quando o sistema já tomou o toque — `lib/touch.ts` resolve) e, se for usar `holdSelection()`, só durante o gesto. O callout do iOS tende a surgir perto de 500 ms: o timer do app deve ser ≤ isso e as propriedades acima o neutralizam (**testar em aparelho**).
- **Implementação sugerida (sem `motion`):** `<button data-hold>` → `pointerdown` adiciona `.is-holding`; `::after` com `animation: fill 550ms linear forwards` (ou o `<circle>`), `animationend` dispara `onHoldComplete`; `pointerup/leave/cancel` removem a classe. ≈60 linhas de TS + 20 de CSS. Esforço P–M, prioridade **alta** (fase 2/3). Inspira: `HoldActionButton`, `lib/touch.ts`, `ContextMenu`.
- **Adicionar alimento rápido:** na linha de "alimentos recentes", segurar (550 ms) adiciona com a última porção; toque abre o stepper (`AddToCart`/`AdaptiveStepper`). Esforço M, prioridade média.

### (c) Transições de lista
| # | Ideia | Como | Inspira | Esforço | Prior. |
|---|---|---|---|---|---|
| c1 | Adicionar item à refeição | entrada 200 ms: `opacity 0→1` + `translateY(6px)→0`; altura via `grid-template-rows 0fr→1fr` (200 ms) ou clip, nunca `height` em lista longa | `Collapsible`, `ClipResizeFrame` | P | alta |
| c2 | Remover item | saída 150 ms (`opacity` + `translateX(-16px)`), depois colapsar altura 200 ms; Snackbar "Desfazer" reinsere na mesma posição | `SwipeableList`, `AnimatedToastStack` (timer) | M | alta |
| c3 | Deslizar para ações (Substituir/Excluir) | ações de 56 px, só uma linha aberta, `touch-pan-y`; **adicionar botão "⋯" sempre visível** (no zip só aparece com foco de teclado) | `SwipeableList` | M | alta |
| c4 | Reordenar refeições/opções | alça de 48 px, `aria-live` "movido para posição X de N", botão Desfazer | `SortableList` | M | média |
| c5 | Expandir cartão da refeição | `Collapsible` com chevron girando 180° (200 ms) | `Collapsible`/`BouncyAccordion` (sem o quique) | P | alta |
| c6 | Itens do Plano em chips | chip que revela "trocar/remover" ao tocar | `ExpandableChip` | P | baixa |

### (d) Confirmações e desfazer
- **Padrão geral:** ação imediata + Snackbar "Desfazer" (5–6 s; pausar o contador quando a aba fica oculta, como o hook do toast do zip) em vez de modal. Confirmação inline (lixeira→✓/✕) só para exclusões maiores (`DeleteButton`); deslizar/segurar para ações raras e destrutivas.
- **Estados de salvar/enviar:** `StatusIcon` (sincronizando→check/!/✕) e `TextMorph` no rótulo ("Salvar"→"Salvo"), 200 ms.
- **Números:** `AnimatedNumber` (≤400 ms) no centro do Ring e nas barras de macro quando o total muda; sempre com valor final legível por leitor de tela.
- **Marcos:** `Confetti` apenas em meta do dia/semana, uma vez, com `count` ≤40 e cores dos tokens; nada com reduced-motion.
- Esforço P–M, prioridade alta.

### (e) Gráficos (tela Progresso)
- **Peso com média móvel:** `LineChart` com 2 séries; `null` vira lacuna; precisa de **linha de meta** (não existe: desenhar um `<line>` no SVG) e `formatValue` pt-BR. Alternativa mais leve: copiar `xy/scale.ts` + `xy/path.ts` (≈140 linhas, sem dependências) e desenhar o `<svg>` próprio com os tokens. Esforço M, alta.
- **kcal da semana / proteína:** `BarChart` com `max` = meta; barras com valor em texto (nunca só cor). M, alta.
- **Macros do dia:** `DonutChart` ou `CompositionChart`, cores azul/âmbar/roxo **com rótulo na legenda**. M, média.
- **Mini-tendências em cards:** `Sparkline` (`invertDelta` para peso). P, média.
- **Constância:** `HeatCalendar` (semana começa na segunda; mono-cor) ou `StatusBar` (dias dentro da meta). M, baixa.
- **Boas práticas do zip a manter:** tabela de dados oculta para leitor de tela, inspetor único por `<input type=range>` com *toque para inspecionar* e `touch-pan-y`, animação só na entrada. **Evitar:** tooltip só por hover (usar leitura fixa acima do gráfico) e animação por mola em cada ponto com séries longas (testar no iPhone).

### (f) O que mais o zip sugere
| # | Ideia | Inspira | Esforço | Prior. |
|---|---|---|---|---|
| f1 | **Arquivo único de tokens de movimento** (`--ease-out`, `--dur-fast: 150ms`, `--dur-base: 220ms`) | `lib/ease.ts` | P | alta |
| f2 | **Módulo `touch`** (callout/seleção/pointer capture seguros no WebKit) | `lib/touch.ts` | P | alta |
| f3 | **Busca de alimento sem acento** ("acai" → "Açaí") | `lib/command-search.ts` | P | alta |
| f4 | **Scroll lock que segura no iOS** para as sheets | `lib/scroll-lock.ts` | P | alta |
| f5 | **Entrada de peso/gramas estilo roda do iOS** com alternativa numérica | `WheelPicker`, keypad RN (referência) | M | média |
| f6 | **Interruptor de "Sons" em Configurações** (desligado por padrão) com 3–5 sons | `Sound Kit` | M | baixa |
| f7 | **Padrão "linha de erro com altura reservada"** nos campos | `Input` | P | baixa |
| f8 | **Switch** para preferências (o DS não tem) | `Switch` | P | média |
| f9 | **Importação de plano com fila de progresso/erro** | `FileUpload`, `StatusIcon` | M | média |
| f10 | **Exportar backup com barra de progresso** | `DownloadButton` | P | baixa |


## 8. Ranking final (todos os itens, maior → menor nota)

| Pos. | Item | NOTA | Faixa | Categoria |
|---:|---|---:|:--:|---|
| 1 | lib/touch.ts (TOUCH_GESTURE_CLASS, holdSelection, capturePointer…) | 8.9 | A | Hooks e utilitários |
| 2 | components/charts/xy/scale.ts + path.ts (infra de gráfico sem dependências) | 8.6 | A | Hooks e utilitários |
| 3 | lib/hooks/use-copy.ts | 8.6 | A | Hooks e utilitários |
| 4 | lib/scroll-lock.ts (useScrollLock) | 8.6 | A | Hooks e utilitários |
| 5 | lib/ease.ts (tokens de movimento) | 8.4 | A | Hooks e utilitários |
| 6 | AnimatedNumber (count-up) | 7.8 | B | Texto e números |
| 7 | lib/hooks/use-controllable.ts | 7.8 | B | Hooks e utilitários |
| 8 | lib/command-search.ts (busca fuzzy sem acento) | 7.7 | B | Hooks e utilitários |
| 9 | Message (linha de mensagem, grupo, avatar, digitando) | 7.6 | B | Chat e agente |
| 10 | HoldActionButton (apertar e segurar) | 7.5 | B | Botões e confirmação |
| 11 | MessageBubble (6 superfícies, mostrar mais) | 7.5 | B | Chat e agente |
| 12 | CopyButton | 7.4 | B | Micro-interações |
| 13 | LineChart (linha/área, séries, cruzeta) | 7.4 | B | Gráficos |
| 14 | lib/hooks/use-hover-capable.ts / use-touch-capable.ts | 7.4 | B | Hooks e utilitários |
| 15 | Collapsible | 7.3 | B | Navegação e containers |
| 16 | AdaptiveStepper (stepper numérico com valor rolando) | 7.2 | B | Formulários |
| 17 | SortableList (reordenar com desfazer) | 7.2 | B | Listas e reordenação |
| 18 | SortableStack (alias de SortableList) | 7.2 | B | Listas e reordenação |
| 19 | MessageScroller (segue a saída, solta ao rolar) | 7.2 | B | Chat e agente |
| 20 | components/charts/xy/data-table.tsx + use-inspection + inspector (acessibilidade de gráficos) | 7.1 | B | Hooks e utilitários |
| 21 | ApprovalCard (aprovação humana / perguntas) | 7.1 | B | Chat e agente |
| 22 | SwipeableList (deslizar para revelar ações) | 7.1 | B | Listas e reordenação |
| 23 | Sparkline | 7.0 | B | Gráficos |
| 24 | IconSwap | 7.0 | B | Internos reutilizáveis |
| 25 | StatusIcon (ícone que morfa entre estados) | 7.0 | B | Micro-interações |
| 26 | ThinkingShimmer | 6.9 | B | Chat e agente |
| 27 | DonutChart (segmentos, centro e legenda ligados) | 6.8 | B | Gráficos |
| 28 | lib/hooks/use-focus-trap.ts | 6.8 | B | Hooks e utilitários |
| 29 | lib/presence-gate.tsx | 6.8 | B | Hooks e utilitários |
| 30 | AddToCart (botão que vira stepper) | 6.8 | B | Micro-interações |
| 31 | BarChart (agrupado/empilhado/horizontal) | 6.7 | B | Gráficos |
| 32 | Checkbox | 6.7 | B | Formulários |
| 33 | Switch | 6.7 | B | Formulários |
| 34 | lib/hooks/use-listbox.ts / use-row-cursor.ts / use-on-open.ts | 6.6 | B | Hooks e utilitários |
| 35 | lib/hooks/use-slider.ts | 6.6 | B | Hooks e utilitários |
| 36 | Input (rótulo, ícones, erro com shake, check de sucesso) | 6.6 | B | Formulários |
| 37 | NumberTicker (dígitos que rolam) | 6.5 | B | Texto e números |
| 38 | ClipResizeFrame | 6.4 | C | Internos reutilizáveis |
| 39 | DeleteButton (confirmar no lugar) | 6.4 | C | Micro-interações |
| 40 | Button (base, spring de pressão) | 6.4 | C | Botões e confirmação |
| 41 | TextShimmer | 6.4 | C | Texto e números |
| 42 | TextMorph | 6.3 | C | Feedback e status |
| 43 | DigitSwap | 6.2 | C | Texto e números |
| 44 | SlideActionButton (deslizar para confirmar) | 6.2 | C | Botões e confirmação |
| 45 | Tabs (pill/segment/underline com indicador deslizante) | 6.2 | C | Navegação e containers |
| 46 | lib/hooks/use-hover-gesture.ts / use-tap-gesture.ts | 6.2 | C | Hooks e utilitários |
| 47 | WheelPicker (tambor estilo iOS) | 6.1 | C | Formulários |
| 48 | MessageStatus | 6.1 | C | Micro-interações |
| 49 | StreamingResponse (resposta + ações ao concluir) | 6.1 | C | Chat e agente |
| 50 | lib/text-shimmer.ts | 6.1 | C | Hooks e utilitários |
| 51 | lib/hooks/use-dismiss.ts / use-modal-scope.ts / layers.ts | 6.0 | C | Hooks e utilitários |
| 52 | StatefulButton (idle → loading → sucesso/erro) | 6.0 | C | Botões e confirmação |
| 53 | Alert | 6.0 | C | Navegação e containers |
| 54 | TodoList (plano do agente) | 6.0 | C | Chat e agente |
| 55 | PromptInput (composer do agente) | 5.9 | C | Chat e agente |
| 56 | Radio Group | 5.9 | C | Formulários |
| 57 | BottomSheet (arrastável, snap points) | 5.9 | C | Overlays |
| 58 | Loader (17 variantes) | 5.8 | C | Feedback e status |
| 59 | AgentActivity (passos, buscas, ferramentas) | 5.8 | C | Chat e agente |
| 60 | Card (partes, selecionável) | 5.8 | C | Navegação e containers |
| 61 | lib/utils.ts (cn = clsx + tailwind-merge) | 5.8 | C | Hooks e utilitários |
| 62 | AgentProgress | 5.7 | C | Chat e agente |
| 63 | CompositionChart (empilhado 100%) | 5.7 | C | Gráficos |
| 64 | Check Sound | 5.7 | C | Som |
| 65 | Success Sound | 5.7 | C | Som |
| 66 | SendButton | 5.6 | C | Micro-interações |
| 67 | RangeSlider – stepped (pontos de passo) | 5.6 | C | Formulários |
| 68 | lib/color.ts | 5.6 | C | Hooks e utilitários |
| 69 | lib/i18n.tsx (useMessages / LocaleProvider) | 5.6 | C | Hooks e utilitários |
| 70 | AnimatedBadge | 5.6 | C | Feedback e status |
| 71 | Confetti (canvas imperativo) | 5.5 | C | Micro-interações |
| 72 | HeatCalendar (calendário de intensidade) | 5.5 | C | Gráficos |
| 73 | Receive Sound | 5.5 | C | Som |
| 74 | Send Sound | 5.5 | C | Som |
| 75 | ContextMenu (long-press, 520 ms) | 5.4 | C | Overlays |
| 76 | ExpandableControl (ExpandableButton / ExpandableChip) | 5.4 | C | Botões e confirmação |
| 77 | StatusBar (histórico de status) | 5.3 | C | Gráficos |
| 78 | AgentDisclosure | 5.3 | C | Internos reutilizáveis |
| 79 | BookmarkButton | 5.3 | C | Micro-interações |
| 80 | Copy Sound | 5.3 | C | Som |
| 81 | RangeSlider – ruler (régua) | 5.2 | C | Formulários |
| 82 | lib/theme-css.ts (tokens beUI) | 5.2 | C | Hooks e utilitários |
| 83 | ToolApproval (permitir uma vez / sempre / negar) | 5.2 | C | Chat e agente |
| 84 | ClickBurst | 5.2 | C | Micro-interações |
| 85 | Sound Kit (49 sons + useSound + SoundProvider) | 5.2 | C | Som |
| 86 | lib/audio-context.ts + lib/sound.tsx + lib/sounds/engine.ts | 5.2 | C | Hooks e utilitários |
| 87 | BouncyAccordion | 5.1 | C | Navegação e containers |
| 88 | DownloadButton | 5.1 | C | Micro-interações |
| 89 | Bubble Sound | 5.1 | C | Som |
| 90 | Chime Sound | 5.1 | C | Som |
| 91 | Delete Sound | 5.1 | C | Som |
| 92 | Error Sound | 5.1 | C | Som |
| 93 | Toggle Sound | 5.1 | C | Som |
| 94 | ActionSwap (base) | 5.0 | C | Texto e números |
| 95 | Dock (pílula ativa deslizante) | 5.0 | C | Navegação e containers |
| 96 | ReasoningText (frases que alternam) | 5.0 | C | Chat e agente |
| 97 | FileUpload (fila com progresso / anexos) | 4.9 | D | Páginas/blocos |
| 98 | ActionSwap Blur | 4.9 | D | Texto e números |
| 99 | ActionSwap Cascade | 4.9 | D | Texto e números |
| 100 | ActionSwap Roll | 4.9 | D | Texto e números |
| 101 | Close Sound | 4.9 | D | Som |
| 102 | Notify Sound | 4.9 | D | Som |
| 103 | Open Sound | 4.9 | D | Som |
| 104 | Pop Sound | 4.9 | D | Som |
| 105 | Press Sound | 4.9 | D | Som |
| 106 | Select Sound | 4.9 | D | Som |
| 107 | Switch Sound | 4.9 | D | Som |
| 108 | Tap Sound | 4.9 | D | Som |
| 109 | Tick Sound | 4.9 | D | Som |
| 110 | Trash Sound | 4.9 | D | Som |
| 111 | Warning Sound | 4.9 | D | Som |
| 112 | Combobox (busca com painel) | 4.8 | D | Formulários |
| 113 | RangeSlider – bubble | 4.8 | D | Formulários |
| 114 | RangeSlider – inline | 4.8 | D | Formulários |
| 115 | AspectRatio | 4.8 | D | Navegação e containers |
| 116 | lib/hooks/use-status-open.ts / use-favicon.ts | 4.8 | D | Hooks e utilitários |
| 117 | TextCascade | 4.7 | D | Texto e números |
| 118 | TextReveal | 4.7 | D | Texto e números |
| 119 | Bell Sound | 4.7 | D | Som |
| 120 | Burst Sound | 4.7 | D | Som |
| 121 | Buzz Sound | 4.7 | D | Som |
| 122 | Collapse Sound | 4.7 | D | Som |
| 123 | Dismiss Sound | 4.7 | D | Som |
| 124 | Drop Sound | 4.7 | D | Som |
| 125 | Expand Sound | 4.7 | D | Som |
| 126 | Lift Sound | 4.7 | D | Som |
| 127 | Navigate Sound | 4.7 | D | Som |
| 128 | Swipe Sound | 4.7 | D | Som |
| 129 | Type Sound | 4.7 | D | Som |
| 130 | ScrollReveal | 4.6 | D | Decorativo |
| 131 | ExpandableTabs | 4.6 | D | Páginas/blocos |
| 132 | Citations | 4.6 | D | Chat e agente |
| 133 | ColorSelector | 4.6 | D | Formulários |
| 134 | Heart Sound | 4.5 | D | Som |
| 135 | Ping Sound | 4.5 | D | Som |
| 136 | Refresh Sound | 4.5 | D | Som |
| 137 | Snap Sound | 4.5 | D | Som |
| 138 | Star Sound | 4.5 | D | Som |
| 139 | Timer Sound | 4.5 | D | Som |
| 140 | MorphingSearch (chips + recentes) | 4.4 | D | Páginas/blocos |
| 141 | NotificationBell | 4.4 | D | Micro-interações |
| 142 | OverflowActions | 4.4 | D | Páginas/blocos |
| 143 | StarRating | 4.4 | D | Micro-interações |
| 144 | Select (painel que desdobra do gatilho) | 4.4 | D | Formulários |
| 145 | LikeButton | 4.3 | D | Micro-interações |
| 146 | Camera Sound | 4.3 | D | Som |
| 147 | Coin Sound | 4.3 | D | Som |
| 148 | Connect Sound | 4.3 | D | Som |
| 149 | Disconnect Sound | 4.3 | D | Som |
| 150 | Dock Sound | 4.3 | D | Som |
| 151 | Lock Sound | 4.3 | D | Som |
| 152 | RangeSlider – fluid | 4.3 | D | Formulários |
| 153 | Reveal Sound | 4.3 | D | Som |
| 154 | Shutter Sound | 4.3 | D | Som |
| 155 | Unlock Sound | 4.3 | D | Som |
| 156 | Whisper Sound | 4.3 | D | Som |
| 157 | PriceTargetFan | 4.2 | D | Gráficos |
| 158 | AnimatedToastStack (ilha de toasts) | 4.2 | D | Overlays |
| 159 | BounceSidebar | 4.2 | D | Navegação e containers |
| 160 | Drawer (lateral) | 4.2 | D | Overlays |
| 161 | LockToggle | 4.2 | D | Micro-interações |
| 162 | RefreshButton | 4.2 | D | Micro-interações |
| 163 | ScrollProgress | 4.2 | D | Decorativo |
| 164 | Pagination | 4.2 | D | Navegação e containers |
| 165 | BeforeAfterSlider | 4.1 | D | Decorativo |
| 166 | DropdownMenu | 4.1 | D | Overlays |
| 167 | MorphingModal | 4.1 | D | Overlays |
| 168 | Tooltip (hover/foco/toque) | 4.1 | D | Overlays |
| 169 | Popover Morph | 4.1 | D | Overlays |
| 170 | DateRangePicker (intervalo e data única) | 4.1 | D | Formulários |
| 171 | AvailabilityScheduler | 4.0 | D | Páginas/blocos |
| 172 | FollowButton | 4.0 | D | Micro-interações |
| 173 | MorphingSearch (overlay) | 4.0 | D | Páginas/blocos |
| 174 | Multi Select (chips removíveis) | 4.0 | D | Formulários |
| 175 | MuteToggle | 4.0 | D | Micro-interações |
| 176 | PollVote | 4.0 | D | Micro-interações |
| 177 | PullToRefresh | 4.0 | D | Overlays |
| 178 | ReturnsCalendar | 4.0 | D | Gráficos |
| 179 | TextScramble | 4.0 | D | Texto e números |
| 180 | lib/tick-sound.ts / game-sounds.ts / book-sounds.ts | 4.0 | D | Hooks e utilitários |
| 181 | OTP Input | 4.0 | D | Formulários |
| 182 | ChromaticTextReveal | 3.9 | D | Texto e números |
| 183 | QRCode animado | 3.8 | D | Decorativo |
| 184 | Select Morph | 3.8 | D | Formulários |
| 185 | Treemap | 3.8 | D | Gráficos |
| 186 | UpvoteButton | 3.8 | D | Micro-interações |
| 187 | MetallicButton | 3.8 | D | Botões e confirmação |
| 188 | ArcPicker | 3.7 | D | Formulários |
| 189 | RangeSlider – wave | 3.7 | D | Formulários |
| 190 | ShareButton | 3.7 | D | Micro-interações |
| 191 | ExpandingArrowButton (CTA com seta que expande) | 3.7 | D | Botões e confirmação |
| 192 | SharedLayoutBackground | 3.7 | D | Navegação e containers |
| 193 | NotFound (índice dos 5 estilos) | 3.7 | D | Páginas/blocos |
| 194 | NotFound – glitch | 3.7 | D | Páginas/blocos |
| 195 | NotFound – magnetic | 3.7 | D | Páginas/blocos |
| 196 | NotFound – spotlight | 3.7 | D | Páginas/blocos |
| 197 | NotFound – stacked | 3.7 | D | Páginas/blocos |
| 198 | NotFound – terminal | 3.7 | D | Páginas/blocos |
| 199 | FileTree | 3.6 | D | Navegação e containers |
| 200 | FunnelChart | 3.6 | D | Gráficos |
| 201 | Table (editable) | 3.6 | D | Navegação e containers |
| 202 | Table virtualizada (data / editable / async) | 3.6 | D | Navegação e containers |
| 203 | BloomMenu | 3.5 | D | Páginas/blocos |
| 204 | NotificationStack | 3.5 | D | Páginas/blocos |
| 205 | ReactionPicker | 3.5 | D | Micro-interações |
| 206 | ContextMeter | 3.5 | D | Chat e agente |
| 207 | AttachmentUpload | 3.4 | D | Páginas/blocos |
| 208 | BumpChart | 3.4 | D | Gráficos |
| 209 | CandlestickChart | 3.4 | D | Gráficos |
| 210 | Magnetic / Liquid / TooltipSurface / popover-position / menu-item-highlight / use-menu-navigation | 3.4 | D | Internos reutilizáveis |
| 211 | Marquee | 3.4 | D | Decorativo |
| 212 | OrderBook | 3.4 | D | Gráficos |
| 213 | SankeyChart | 3.4 | D | Gráficos |
| 214 | Breadcrumb | 3.4 | D | Navegação e containers |
| 215 | TiltCard | 3.4 | D | Decorativo |
| 216 | ExpandableActionBar | 3.3 | D | Páginas/blocos |
| 217 | MagneticButton | 3.3 | D | Botões e confirmação |
| 218 | Parallax | 3.3 | D | Decorativo |
| 219 | CommandPalette | 3.2 | D | Páginas/blocos |
| 220 | LiquidityHeatmap | 3.2 | D | Gráficos |
| 221 | MorphingTabs | 3.2 | D | Páginas/blocos |
| 222 | ScrollTo | 3.2 | D | Decorativo |
| 223 | Table (async) | 3.2 | D | Navegação e containers |
| 224 | Timeline | 3.2 | D | Decorativo |
| 225 | VolumeProfile | 3.2 | D | Gráficos |
| 226 | FileDiff | 3.2 | D | Chat e agente |
| 227 | VoiceNote | 3.2 | D | Chat e agente |
| 228 | CylinderCarousel | 3.1 | D | Decorativo |
| 229 | Bookshelf | 3.0 | D | Decorativo |
| 230 | CenterMorphModal | 3.0 | D | Overlays |
| 231 | ChatApp (shell de chat com sidebar) | 3.0 | D | Chat e agente |
| 232 | ColorPicker | 3.0 | D | Formulários |
| 233 | DynamicIsland | 3.0 | D | Páginas/blocos |
| 234 | FeedbackWidget | 3.0 | D | Páginas/blocos |
| 235 | ImageViewer (lightbox morfante) | 3.0 | D | Navegação e containers |
| 236 | InfiniteMasonry | 3.0 | D | Navegação e containers |
| 237 | PreviewRail | 3.0 | D | Navegação e containers |
| 238 | AnimatedSidebar | 2.9 | D | Navegação e containers |
| 239 | CardFolder | 2.8 | D | Páginas/blocos |
| 240 | ImageGeneration | 2.8 | D | Chat e agente |
| 241 | ProjectFolder | 2.8 | D | Páginas/blocos |
| 242 | ToolResult | 2.8 | D | Chat e agente |
| 243 | AvatarGroup | 2.8 | D | Decorativo |
| 244 | Popover gooey | 2.7 | D | Overlays |
| 245 | AISidebar | 2.6 | D | Chat e agente |
| 246 | CardDealer | 2.6 | D | Páginas/blocos |
| 247 | PredictionMarket (ticket) | 2.6 | D | Páginas/blocos |
| 248 | PredictionMarket cards | 2.6 | D | Páginas/blocos |
| 249 | Sign Up Form | 2.6 | D | Páginas/blocos |
| 250 | Swap multi-chain | 2.6 | D | Páginas/blocos |
| 251 | VoiceOrb (WebGL) | 2.6 | D | Chat e agente |
| 252 | ShaderBackground (WebGL) | 2.4 | D | Decorativo |
| 253 | [RN] Keypad numérico nativo — ideia para entrada de peso/gramas | 2.4 | D | React Native (referência) |
| 254 | CodeBlock (shiki) | 2.2 | D | Chat e agente |
| 255 | KnockoutBracket (bandeiras via flagcdn.com) | 2.1 | D | Páginas/blocos |
| 256 | KnockoutWheel (bandeiras via flagcdn.com) | 2.1 | D | Páginas/blocos |
| 257 | WalletCard (avatares via api.dicebear.com) | 2.1 | D | Páginas/blocos |
| 258 | WaveReveal | 2.0 | D | Decorativo |
| 259 | [RN] Button nativo (mola, ripple, estados) | 2.0 | D | React Native (referência) |
| 260 | [RN] SlideButton nativo | 2.0 | D | React Native (referência) |
| 261 | [RN] SwipeableList nativo (referência de gesto) | 2.0 | D | React Native (referência) |
| 262 | [RN] Toast nativo (usa expo-haptics: referência de háptico) | 2.0 | D | React Native (referência) |
| 263 | [RN] ToolApproval nativo ('segure para permitir') | 2.0 | D | React Native (referência) |
| 264 | Crash (avião) | 1.8 | D | Cassino/jogos |
| 265 | Crash – balão | 1.8 | D | Cassino/jogos |
| 266 | Crash – torre | 1.8 | D | Cassino/jogos |
| 267 | Mines | 1.8 | D | Cassino/jogos |
| 268 | Plinko | 1.8 | D | Cassino/jogos |
| 269 | Slide | 1.8 | D | Cassino/jogos |
| 270 | SmoothScroll (Lenis) | 1.8 | D | Decorativo |
| 271 | casino/game-parts + crash-parts | 1.8 | D | Cassino/jogos |
| 272 | ThemeToggle (View Transitions) | 1.8 | D | Decorativo |
| 273 | [RN] ApprovalCard nativo | 1.8 | D | React Native (referência) |
| 274 | [RN] ExpandableControl nativo | 1.8 | D | React Native (referência) |
| 275 | [RN] Menu pull-down nativo | 1.8 | D | React Native (referência) |
| 276 | [RN] Message nativo | 1.8 | D | React Native (referência) |
| 277 | [RN] MessageBubble nativo | 1.8 | D | React Native (referência) |
| 278 | [RN] MessageScroller nativo | 1.8 | D | React Native (referência) |
| 279 | [RN] PromptInput nativo | 1.8 | D | React Native (referência) |
| 280 | [RN] RangeSlider nativo | 1.8 | D | React Native (referência) |
| 281 | [RN] Acordeão nativo | 1.6 | D | React Native (referência) |
| 282 | [RN] AgentActivity nativo | 1.6 | D | React Native (referência) |
| 283 | [RN] Alert nativo | 1.6 | D | React Native (referência) |
| 284 | [RN] AnimatedBadge nativo | 1.6 | D | React Native (referência) |
| 285 | [RN] Card nativo | 1.6 | D | React Native (referência) |
| 286 | [RN] Checkbox nativo | 1.6 | D | React Native (referência) |
| 287 | [RN] Input nativo | 1.6 | D | React Native (referência) |
| 288 | [RN] Loader nativo | 1.6 | D | React Native (referência) |
| 289 | [RN] LoadingStates nativo | 1.6 | D | React Native (referência) |
| 290 | [RN] MorphingModal nativo | 1.6 | D | React Native (referência) |
| 291 | [RN] MultiSelect nativo | 1.6 | D | React Native (referência) |
| 292 | [RN] Number nativo | 1.6 | D | React Native (referência) |
| 293 | [RN] Radio nativo | 1.6 | D | React Native (referência) |
| 294 | [RN] Select nativo | 1.6 | D | React Native (referência) |
| 295 | [RN] StreamingResponse nativo | 1.6 | D | React Native (referência) |
| 296 | [RN] Switch nativo | 1.6 | D | React Native (referência) |
| 297 | [RN] Tabs nativo | 1.6 | D | React Native (referência) |
| 298 | [RN] TodoList nativo | 1.6 | D | React Native (referência) |
| 299 | [RN] Citations nativo | 1.4 | D | React Native (referência) |
| 300 | [RN] CodeBlock nativo | 1.4 | D | React Native (referência) |
| 301 | [RN] ColorPicker nativo | 1.4 | D | React Native (referência) |
| 302 | [RN] FileDiff nativo | 1.4 | D | React Native (referência) |
| 303 | [RN] ImageGeneration nativo (Skia) | 1.4 | D | React Native (referência) |
| 304 | [RN] OTP nativo (autofill de SMS) | 1.4 | D | React Native (referência) |
| 305 | [RN] TextAnimation nativo | 1.4 | D | React Native (referência) |
| 306 | [RN] ToolResult nativo | 1.4 | D | React Native (referência) |
| 307 | [RN] VoiceOrb nativo (Skia) | 1.4 | D | React Native (referência) |

## 9. Top 15 recomendados para implantar, por fase

Critério: 15 maiores notas entre itens com fase definida (exclui a duplicata `SortableStack`). A app está na fase 2 de 6.


### Fase 2 (agora: tela Hoje e fundação)

| Item | NOTA | Onde/como |
|---|---:|---|
| lib/touch.ts (TOUCH_GESTURE_CLASS, holdSelection, capturePointer…) | 8.9 | Base de todo long-press, arrasto e swipe do app (item da refeição, 'Comi', sheet). |
| lib/ease.ts (tokens de movimento) | 8.4 | Arquivo de tokens de movimento do app (150–250 ms, ease-out). |
| AnimatedNumber (count-up) | 7.8 | Hoje: kcal restantes no centro do Ring; Progresso: valores de resumo (média da semana). |
| HoldActionButton (apertar e segurar) | 7.5 | Hoje, cartão da refeição: 'Comi' com atalho de segurar (≈500–600 ms, não 1600 ms) e, com duração maior (≈800–1000 ms), ações destrutivas (excluir item, zerar dia). Tela Substituição: confirmar troca. |

### Fase 3 (plano e importação)

| Item | NOTA | Onde/como |
|---|---:|---|
| lib/command-search.ts (busca fuzzy sem acento) | 7.7 | Adicionar alimento: busca por 'feijao' achar 'Feijão', 'acai' → 'Açaí'. |
| Collapsible | 7.3 | Hoje: expandir cartão de refeição para ver itens; Plano: opções da refeição; Chat: bolha longa ('Mostrar mais'). |
| AdaptiveStepper (stepper numérico com valor rolando) | 7.2 | Adicionar alimento / Substituição: porções (0,5 em 0,5) ou unidades; ao lado do campo de gramas. |
| SortableList (reordenar com desfazer) | 7.2 | Plano: reordenar refeições e opções; Perfil: ordem de favoritos. |

### Fase 4 (substituições)

| Item | NOTA | Onde/como |
|---|---:|---|
| lib/scroll-lock.ts (useScrollLock) | 8.6 | BottomSheet/Substituição: impedir a página de rolar por baixo. |

### Fase 5 (chat do agente)

| Item | NOTA | Onde/como |
|---|---:|---|
| lib/hooks/use-copy.ts | 8.6 | Chat: botão Copiar. |
| Message (linha de mensagem, grupo, avatar, digitando) | 7.6 | Chat: cada mensagem entra com pop-up curto saindo do canto; 'digitando' do agente com os três pontos. |
| MessageBubble (6 superfícies, mostrar mais) | 7.5 | Chat: bolhas (agente em card claro, minhas em verde claro); respostas longas com 'Mostrar mais'. |
| CopyButton | 7.4 | Chat: botão Copiar nas mensagens do agente (rótulo 'Copiar' → 'Copiado'). |

### Fase 6 (progresso, polimento, extras)

| Item | NOTA | Onde/como |
|---|---:|---|
| components/charts/xy/scale.ts + path.ts (infra de gráfico sem dependências) | 8.6 | Progresso: base para escrever os próprios gráficos de peso/kcal em SVG leve, sem importar o LineChart inteiro. |
| LineChart (linha/área, séries, cruzeta) | 7.4 | Progresso: peso diário + média móvel (2 séries; dias sem pesagem viram lacuna). |

### Fila 16–25 (também recomendados, em ordem de nota)

| Item | NOTA | Fase | Observação |
|---|---:|:--:|---|
| MessageScroller (segue a saída, solta ao rolar) | 7.2 | 5 | Cortar o rail (e com ele floating-ui/Tooltip/PreviewRail); acrescentar padding-bottom com env(safe-area-inset-bottom) e usar 100dvh no container; manter a lógica de follow. |
| components/charts/xy/data-table.tsx + use-inspection + inspector (acessibilidade de gráficos) | 7.1 | 6 | Reusar o padrão com pt-BR e leitura fixa acima do gráfico em vez de tooltip flutuante. |
| ApprovalCard (aprovação humana / perguntas) | 7.1 | 5 | Usar o status machine e as transições; pôr o 'antes → depois' em children; botões = Button do DS (48 px); trocar emerald/rose/amber por tokens próprios. |
| SwipeableList (deslizar para revelar ações) | 7.1 | 3 | Adicionar um botão '⋯' sempre visível (descobribilidade); trocar tokens e cores de ação (excluir = vermelho próprio, não os macros); texto ≥14 px. |
| Sparkline | 7.0 | 6 | invertDelta=true para peso quando perder é bom; tokens. |
| IconSwap | 7.0 | 3 | Copiar o arquivo (≈50 linhas); blur de 2 px opcional (pode zerar); duração ≤200 ms. |
| StatusIcon (ícone que morfa entre estados) | 7.0 | 3 | Cores por tokens de estado (separados dos macros). |
| ThinkingShimmer | 6.9 | 5 | Mesma correção de CSP do TextShimmer (keyframes no CSS global). |
| DonutChart (segmentos, centro e legenda ligados) | 6.8 | 6 | Cores = #2F5FD0/#C8780A/#8A4FD6 e rótulo 'Proteína/Carboidrato/Gordura' sempre na legenda; o Ring do DS cobre kcal. |
| lib/hooks/use-focus-trap.ts | 6.8 | 4 | Copiar. |

Observação: para a fase 4 (substituições) o Top 15 só tem `scroll-lock`; o que realmente serve é a técnica do BottomSheet (arrasto pela alça, fling, foco preso) aplicada ao BottomSheet que o app já tem, o stepper do `AddToCart`/`AdaptiveStepper` e o `SwipeableList` — todos na fila ou no Top 15.

## 10. Achados de segurança, licença e estranhezas

**Licença.** `LICENSE` = MIT, "Copyright (c) 2026 Saurabh Chauhan"; `package.json` e README confirmam MIT ("use and adapt in personal and commercial projects"). Condição prática: manter o aviso de copyright ao copiar trechos. Fontes em `public/og/fonts` têm `Inter-OFL.txt` e `PlusJakartaSans-OFL.txt` (SIL OFL), usadas só para cartões sociais do site. O README cita "beUI Pro" (produto pago, repositório privado): **nada do Pro está no zip**. A pasta `lib/native` contém o código dos 41 componentes React Native (copiado do repositório `starc007/beui-native`; a licença desse outro repositório **não foi verificada** — o README do zip só diz MIT para este repositório). Há créditos de contribuidores no registro (Avinit, Savva), apenas no site.

**Scripts de instalação / execução automática.** Nenhum `postinstall`/`preinstall` em `package.json` ou `mcp/package.json`; nenhum `.sh`, `.exe`, `.wasm`, `.node`, `.dll`; sem symlinks. Os scripts em `scripts/` (build-static, check-registry, sync-native, blog-*) são ferramentas de build do site; `sync-native.ts` busca mídia em `https://media.beui.dev` (só se rodado). `bunfig.toml` só pré-carrega `tests/setup.ts` nos testes.

**Requisições de rede / telemetria.**
- **Componentes da biblioteca (`components/motion|agents|charts`, `lib` exceto `github.ts`/`webmcp.ts`/`seo-pages`): nenhuma** chamada `fetch`/XHR/WebSocket/beacon/EventSource (mas há imagens remotas padrão em 2 blocos, abaixo); apenas `navigator.clipboard` (copiar), `localStorage` opcional (`MorphingSearchChips persist`, `CommandPalette` recentes), Web Audio e canvas. Sem `eval`/`new Function`.
- **Site (não é biblioteca): telemetria presente.** `src/routes/__root.tsx` carrega em produção `https://collect.tracwell.app/script.js` com uma `data-project-key` (`tw_live_…`) hardcoded e `data-consent="granted"`; `components/app/analytics/google-analytics.tsx` carrega `googletagmanager.com/gtag/js` na primeira interação se `NEXT_PUBLIC_GOOGLE_ANALYTICS_ID` existir; `worker/index.ts` chama `tracwell/server` (rastreia crawlers de IA) e `lib/github.ts` consulta a API do GitHub (estrelas). **Nada disso pode ser copiado** para o app (violaria a CSP e a regra de 100% offline).
- `mcp/` implementa um servidor MCP (Cloudflare) com OAuth do beUI Pro (`api.beui.dev`, `pro.beui.dev`): não relevante.
- URLs externas em arquivos de componentes: `flagcdn.com` (KnockoutBracket/KnockoutWheel) e `api.dicebear.com` (WalletCard) como fonte padrão de imagens (ambos fora de escopo para o app); `http://www.w3.org/2000/svg` em `liquid.tsx` é só namespace SVG; imagens Unsplash aparecem só nos previews do site (`components/previews`, 15 arquivos com URLs).
- Chave `tw_live_…` no repositório: é uma chave pública de projeto de analytics embutida no HTML do site, não um segredo; mencionei só por transparência.

**Dependências do zip que NÃO devem entrar no app:** `shiki`, `@paper-design/shaders-react`, `lenis`, `next-themes`, `@tanstack/react-start/router`, `tracwell`, `border-beam`, `marked`. Dependências aceitáveis só sob justificativa: `motion` (grande), `@floating-ui/dom` (puxado por Tooltip/Popover), `@tanstack/react-virtual` (tabelas/listas gigantes), `uqr`.

**Binários:** `public/demo.gif` (3,3 MB), `readme-preview*.png`, `og/component-gallery.png` (1,2 MB), 3 TTF (≈325 kB cada), `beui-mark.png`, `pulse-icon.png`, SVGs de patrocinadores — só materiais do site; não tocar.

**Arquivo estranho porém inofensivo:** `public/faebad475fe47d19d2926bfe4c69d4aa.txt` contém só a própria chave (padrão de verificação IndexNow).

**Instruções para agentes dentro do zip.** `AGENTS.md`, `CLAUDE.md` (`@AGENTS.md`), `skills/beui*/SKILL.md` e `context7.json` são instruções para quem contribui ou usa o registro deles. Não contêm pedidos dirigidos a esta auditoria e foram tratadas só como dados; nada foi executado a partir delas.
