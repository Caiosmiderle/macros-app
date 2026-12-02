# Auditoria v2 — zip `ui-components-main` (beUI) para o app de macros

Segunda passada em funil: (1) todos os nomes, (2) filtros numerados só por nome/descrição/tamanho, (3) leitura aprofundada dos sobreviventes. Mesmas regras de segurança da v1 (nada executado; só leitura). A v1 (`audit.md`/`audit.json`) não foi alterada. Dados completos em `audit-v2.json`.

## 1. Resumo executivo

- **Nomes:** 355 itens nomeados (componentes+variantes 186, sons 49, React Native 41, hooks/utilitários/internos 59, padrões 20) + 196 arquivos-parte (subcomponentes). Na v1 faltavam 12 nomes sem entrada própria e 45 itens só existiam agrupados em outra entrada.
- **Funil:** F1 355→122 → F2 122→122 → F3 122→121 → F4 121→111 → F5 111→111 → F6 111→111. **111 sobreviventes** (94 componentes/hooks/internos + 17 padrões).
- **Leitura:** 38 sobreviventes subiram de L2/L3 (ou nova entrada) para **L1** (lidos inteiros); 29 sobreviventes ainda NÃO foram lidos por inteiro (lista na seção 4.3: gráficos grandes, prompt-input, approval-card, message-scroller, tabs, wheel-picker, loader, context-menu etc. — evidência L2/L3 honesta).
- **Maiores quedas:** Send Button -1.7; Adaptive Stepper -1.6; Text Morph -1.6; Expandable Control -1.3; Button – Stateful Button -1.1. **Maiores altas:** Morphing Modal +2.2; agent-disclosure.tsx +1.5; Number Animation – Digit Swap +0.8; data-table.tsx +0.3; Checkbox +0.2.
- **Achados novos que mudam decisões:** AdaptiveStepper depende do filtro SVG ‘goo’ animado por JS (600 ms elástico) e esconde − no mínimo; SendButton bloqueia reenvio por ≈2,8 s (timeline de demo); MessageBubble `tint` = `soft` (verde claro exige classe própria); TodoList é só exibição; StatusIcon mantém loop de frame permanente; AgentProgress re-renderiza 10×/s; MorphingModal é um wizard pronto (view por id) mas usa scroll lock sem `fixed`.
- **Estados vazios/esqueletos/wizard:** não existe componente de EmptyState nem Skeleton genérico; o que há: `LineChart status=loading` (placeholder pulsante) + estado vazio embutido (`noData`), `TodoList` (vazio com texto), `table/skeleton-rows` (barras `animate-pulse`) e wizard por `ApprovalCard questions` e `MorphingModal viewId`.
- **Segurança/licença (novo):** nada novo de rede; confirmei imagens remotas por padrão só em Knockout (flagcdn) e WalletCard (dicebear); `use-slider` e `Button` importam o motor de som mesmo desligado; `inert` (modal-scope/Collapsible) exige Safari ≥15.5; catálogo RN referencia `qr.expo.dev`/`media.beui.dev` (só dados).
- **Limite honesto:** o viewer de leitura suprimiu strings de classe Tailwind longas (conferi tamanhos/touch/hover por grep); L1 = arquivo principal lido inteiro, não todas as dependências transitivas.

## 2. Etapa 1 — tabela única de nomes

Frase = descrição do registro (ou do rótulo do arquivo); nenhuma frase foi tirada de leitura de código. `linhas` = linhas do arquivo principal. Itens-parte (subcomponentes) vêm no fim.

| # | Nome | Categoria | Tipo | Arquivo | Linhas | O que faz (frase) |
|---:|---|---|---|---|---:|---|
| 1 | Bookshelf | motion | componente | `components/motion/bookshelf.tsx` | 794 | A shelf of book spines. |
| 2 | Dropdown Menu | motion | componente | `components/motion/dropdown-menu.tsx` | 614 | Composable dropdown menu that opens from its trigger, with a gliding highlight, submenus that stay open on a diagonal path, checkbox and radio items, shortcuts and full keyboard support. |
| 3 | Before After Slider | motion | componente | `components/motion/before-after-slider.tsx` | 435 | Compare two images with a draggable divider. |
| 4 | Timeline | motion | componente | `components/motion/timeline.tsx` | 783 | A draggable timeline of dated events around a focused card. |
| 5 | Animated Alert | motion | componente | `components/motion/alert.tsx` | 256 | Composable feedback with smooth transitions. |
| 6 | Animated Collapsible | motion | componente | `components/motion/collapsible.tsx` | 302 | Expandable content with a smooth reveal. |
| 7 | Aspect Ratio | motion | componente | `components/motion/aspect-ratio.tsx` | 100 | Responsive media with smooth aspect ratio transitions. |
| 8 | Arc Picker | motion | componente | `components/motion/arc-picker.tsx` | 891 | Radial text picker with top, bottom, left or right curves, smooth wheel movement and live selection on each scroll step. |
| 9 | Sortable List | motion | componente | `components/motion/sortable-list.tsx` | 472 | Composable sortable list with group, item, drag handle, content and undo parts, plus a shared state hook. |
| 10 | Image Viewer – Morphing | motion | variante | `components/motion/morphing-lightbox.tsx` | 793 | A thumbnail-connected image viewer with composable gallery, thumbnail, content, caption and navigation parts, plus a shared state hook. |
| 11 | Date Range Picker | motion | componente | `components/motion/date-range-picker.tsx` | 89 | Composable date range picker with opt-in single-date selection, root, trigger, popover content, calendar, header, grid, summary, footer, clear and preset parts, plus a shared state hook. |
| 12 | Card | motion | componente | `components/motion/card.tsx` | 212 | Composable card with header, title, description, action, content and footer parts. |
| 13 | Color Picker | motion | componente | `components/motion/color-picker.tsx` | 1231 | Composable color picker whose trigger chip morphs into the saturation and brightness area. |
| 14 | Animated Color Selector | motion | componente | `components/motion/color-selector.tsx` | 152 | Composable color swatches with a spring-gliding selection ring, press feedback, native radio keyboard navigation, and controlled or uncontrolled state. |
| 15 | Animated Pagination | motion | componente | `components/motion/pagination.tsx` | 289 | Page navigation with a gliding current-page pill, page numbers that slide as the window moves, and ellipses that jump several pages. |
| 16 | Animated Avatar Group | motion | componente | `components/motion/avatar-group.tsx` | 246 | Overlapping avatars that fan apart on hover, lift with a name tooltip, and expand from a +N count to show everyone. |
| 17 | Animated Breadcrumb | motion | componente | `components/motion/breadcrumb.tsx` | 338 | Composable breadcrumb navigation with soft path transitions, a hoverable overflow dropdown for long trails, custom separators, and router-link support. |
| 18 | Tilt Card | motion | componente | `components/motion/tilt-card.tsx` | 72 | 3D perspective tilt on hover with cursor-tracked glare. |
| 19 | Button – Metallic Button | motion | variante | `components/motion/button/metallic.tsx` | 104 | A neutral button surface framed by a pronounced chrome rim with a straight traveling reflection. |
| 20 | Button – Button | motion | variante | `components/motion/button/base.tsx` | 212 | Subtle press scale, ripple, variants and sizes. |
| 21 | Button – Stateful Button | motion | variante | `components/motion/button/stateful.tsx` | 262 | Idle → loading → success / error with blur-swap slots and morphing width. |
| 22 | Button – Magnetic Button | motion | variante | `components/motion/button/magnetic.tsx` | 26 | Button composed with the Magnetic wrapper for cursor-attracted pull. |
| 23 | Animated CTA Buttons – Expanding Arrow Button | motion | variante | `components/motion/expanding-arrow-button.tsx` | 174 | An accent tile that expands into a dotted-arrow trail on hover or focus. |
| 24 | Animated CTA Buttons – Hold Action Button | motion | variante | `components/motion/hold-action-button.tsx` | 307 | Hold to complete with a vertical or horizontal liquid fill; release early to cancel. |
| 25 | Animated CTA Buttons – Slide Action Button | motion | variante | `components/motion/slide-action-button.tsx` | 222 | Drag the thumb to the end to confirm an action; release early to spring back. |
| 26 | Expandable Control | motion | componente | `components/motion/expandable-control.tsx` | 269 | Click-to-expand button and chip controls that reveal a label or trailing action through spring layout continuity. |
| 27 | Adaptive Stepper | motion | componente | `components/motion/adaptive-stepper.tsx` | 465 | Composable numeric stepper whose fixed footprint adapts at its minimum and maximum while the value rolls between steps. |
| 28 | Marquee | motion | componente | `components/motion/marquee.tsx` | 73 | Infinite horizontal or vertical scroll with pause-on-hover. |
| 29 | Tabs | motion | componente | `components/motion/tabs.tsx` | 713 | Pill, segment or underline tabs with a spring layoutId indicator and optional icons. |
| 30 | Switch | motion | componente | `components/motion/switch.tsx` | 111 | Toggle with a spring-driven thumb and press feedback. |
| 31 | Input | motion | componente | `components/motion/input.tsx` | 261 | Text input with label, left/right icons, optional stable error row, error shake and success check draw. |
| 32 | Select – Select | motion | variante | `components/motion/select.tsx` | 642 | Composable primitives (Select, SelectTrigger, SelectValue, SelectContent, SelectItem); the panel pinches off the trigger and separates, with a short, shared row reveal. |
| 33 | Select – Morph Select | motion | variante | `components/motion/select-morph.tsx` | 570 | Composable primitives (MorphSelect, MorphSelectTrigger, MorphSelectValue, MorphSelectContent, MorphSelectItem) where the trigger morphs into the panel via a shared layoutId: one continuous surface that grows open and shrinks back, |
| 34 | Combobox | motion | componente | `components/motion/combobox.tsx` | 38 | Searchable combobox with a morphing portal, grouped filtering, keyboard navigation, and controlled or uncontrolled state. |
| 35 | Multi Select | motion | componente | `components/motion/multi-select/index.tsx` | 38 | Composable multi-select primitives with searchable options, removable animated tokens, and a morphing collision-aware panel. |
| 36 | Checkbox | motion | componente | `components/motion/checkbox.tsx` | 168 | Form choice control with a draw-on checkmark, spring press feedback and indeterminate state support. |
| 37 | Radio Group | motion | componente | `components/motion/radio.tsx` | 265 | Single-select choice control with a gliding layoutId indicator dot and spring press feedback. |
| 38 | Bottom Sheet | motion | componente | `components/motion/bottom-sheet.tsx` | 241 | Vaul-inspired draggable bottom sheet with snap points, inertia and glass surface. |
| 39 | Pull to Refresh | motion | componente | `components/motion/pull-to-refresh.tsx` | 549 | Native-feeling pull-to-refresh container with drag resistance, threshold feedback and async refresh handling. |
| 40 | Shared Layout Background | motion | componente | `components/motion/shared-layout-bg.tsx` | 181 | A pill that glides between hovered items via motion's shared layout, with blur enter/exit. |
| 41 | Bounce Sidebar | motion | componente | `components/motion/bounce-sidebar.tsx` | 283 | A vertical sidebar whose active dot jumps between destinations on a curved, spring-loaded path. |
| 42 | Animated Sidebar | motion | componente | `components/motion/animated-sidebar.tsx` | 623 | A composable application sidebar with morphing nested navigation that folds into an animated icon rail on desktop and becomes a focus-managed sheet on mobile. |
| 43 | File Tree | motion | componente | `components/motion/file-tree.tsx` | 465 | Composable file and folder primitives with springing branches, a gliding selection, and complete keyboard navigation. |
| 44 | Preview Rail | motion | componente | `components/motion/preview-rail.tsx` | 427 | Codex app-inspired navigation rail with compact ticks that form a hover pyramid and reveal a floating destination preview. |
| 45 | Dock | motion | componente | `components/motion/dock.tsx` | 118 | macOS-style dock with grouped actions and a gliding active pill. |
| 46 | Tooltip | motion | componente | `components/motion/tooltip.tsx` | 766 | Composable hover, focus and tap tooltip with a subtle scale and fade, collision-aware side and alignment, an optional arrow, a pointer corridor onto hoverable content, one label at a time, keyboard-only focus reveal and optional c |
| 47 | Animated Context Menu | motion | componente | `components/motion/context-menu.tsx` | 819 | Composable context-menu primitives with a pointer-origin clip morph, a gliding active row, checkbox and radio choices, keyboard navigation, typeahead, and long-press support. |
| 48 | Popover – Gooey Popover | motion | variante | `components/motion/popover.tsx` | 758 | Composable Popover, PopoverTrigger, PopoverContent; the panel oozes out of the trigger through an SVG goo filter with a liquid neck, crisp content fading in on top. |
| 49 | Popover – Morph Popover | motion | variante | `components/motion/popover-morph.tsx` | 541 | Composable MorphPopover, MorphPopoverTrigger, MorphPopoverContent. |
| 50 | Morphing Modal | motion | componente | `components/motion/morphing-modal.tsx` | 242 | Family-app-style modal. |
| 51 | Center Morph Modal | motion | componente | `components/motion/center-morph-modal.tsx` | 358 | A composable modal whose full-size surface unfolds from its exact center toward every edge, then folds back the same way with an inset close control. |
| 52 | Text Animation – Text Scramble | motion | variante | `components/motion/text-scramble.tsx` | 87 | A controlled character scramble that resolves changed text while keeping its final value accessible. |
| 53 | Text Animation – Dia Text Animation | motion | variante | `components/motion/chromatic-text-reveal.tsx` | 204 | A Dia-inspired text effect with a fixed sentence prefix and a cycling final word revealed by a colorful sweep. |
| 54 | Text Animation – Text Reveal | motion | variante | `components/motion/text-reveal.tsx` | 157 | Word or character reveal with spring slide-up and blur. |
| 55 | Text Animation – Text Shimmer | motion | variante | `components/motion/text-shimmer.tsx` | 38 | Gradient sweep across text for loading or emphasis. |
| 56 | Text Animation – Text Cascade | motion | variante | `components/motion/text-cascade.tsx` | 24 | Letter-by-letter slot roll for standalone text: old letters drop away as new ones land, left to right. |
| 57 | Number Animation – Digit Swap | motion | variante | `components/motion/digit-swap.tsx` | 141 | Fixed-slot digits and mask glyphs that roll on change with controllable direction, stagger, replay, and suffix emphasis. |
| 58 | Number Animation – Number Ticker | motion | variante | `components/motion/number-ticker.tsx` | 218 | Slot-machine rolling digits with staggered entry. |
| 59 | Number Animation – Animated Number | motion | variante | `components/motion/animated-number.tsx` | 56 | Spring-driven count-up triggered when in view. |
| 60 | Animated Badge | motion | componente | `components/motion/animated-badge.tsx` | 237 | Status badge with animated state icons, pulse feedback and compact size variants. |
| 61 | Action Swap – Cascade | motion | variante | `components/motion/action-swap-cascade.tsx` | 33 | Letter-by-letter slot roll: the old label's letters drop away as the new ones land, left to right. |
| 62 | Action Swap – Blur | motion | variante | `components/motion/action-swap-blur.tsx` | 33 | Copy-button style swap with blur, opacity and scale. |
| 63 | Action Swap – Roll | motion | variante | `components/motion/action-swap-roll.tsx` | 33 | The next text or icon rolls in from below with blur. |
| 64 | Animated Toast Stack | motion | componente | `components/motion/animated-toast-stack.tsx` | 546 | Toasts in one morphing island: a pill that springs into a card, opens into a list on hover, and swipes away. |
| 65 | Theme Toggle | motion | componente | `components/motion/theme-toggle.tsx` | 231 | Theme toggle button that repaints the whole page through the View Transition API: a rectangle or circle clip-path reveal, or slats that open across the screen like a shutter. |
| 66 | Wave Reveal | motion | componente | `components/motion/wave-reveal.tsx` | 733 | Carries one screen into the next with a colourful wave: the card pulls toward the pressed button, a wave leaves from it and bends the screen as it passes, and its colour lingers on the edges. |
| 67 | QR Code | motion | componente | `components/motion/qr-code.tsx` | 533 | A rounded-dot QR code on canvas that builds itself piece by piece. |
| 68 | Bouncy Accordion | motion | componente | `components/motion/bouncy-accordion.tsx` | 383 | Single-open accordion with weighted spring layout, icon rows and reduced-motion-safe content reveals. |
| 69 | Drawer | motion | componente | `components/motion/drawer.tsx` | 182 | Side panel that slides in from the left or right with a spring, backdrop blur, body scroll lock and esc-to-close. |
| 70 | Scroll Animation – Smooth Scroll | motion | variante | `components/motion/smooth-scroll.tsx` | 268 | Smooth-scroll provider over Lenis with a useSmoothScroll hook exposing scroll offset, progress and velocity. |
| 71 | Scroll Animation – Scroll Progress | motion | variante | `components/motion/scroll-progress.tsx` | 130 | Reading-progress indicator (fixed bar or circular ring) driven by scroll position via useSmoothScroll, with spring smoothing. |
| 72 | Scroll Animation – Parallax | motion | variante | `components/motion/parallax.tsx` | 69 | Wrapper that drifts its children at a speed factor as they cross the viewport, on either axis. |
| 73 | Scroll Animation – Scroll To | motion | variante | `components/motion/scroll-to.tsx` | 50 | Button that smooth-scrolls to a target (offset, selector or element) via the active SmoothScroll provider; reduced-motion jumps instantly. |
| 74 | Scroll Animation – Scroll Reveal | motion | variante | `components/motion/scroll-reveal.tsx` | 63 | Reveals its children with a spring slide and blur as they enter the viewport, once or every time. |
| 75 | Range Slider – Inline Slider | motion | variante | `components/motion/range-slider-inline.tsx` | 349 | An inset fill and inline label and value. |
| 76 | Range Slider – Range Slider | motion | variante | `components/motion/range-slider.tsx` | 110 | Tick dots, and a vertical-bar thumb that bounces as it lands on each step. |
| 77 | Range Slider – Fluid Slider | motion | variante | `components/motion/range-slider-fluid.tsx` | 104 | No thumb. |
| 78 | Range Slider – Wave Slider | motion | variante | `components/motion/range-slider-wave.tsx` | 88 | Equalizer bars peak around the handle and drop back once it passes, so the value moves down the track as a wave. |
| 79 | Range Slider – Bubble Slider | motion | variante | `components/motion/range-slider-bubble.tsx` | 139 | Grab the thumb and a value bubble pops out of it. |
| 80 | Range Slider – Ruler Slider | motion | variante | `components/motion/range-slider-ruler.tsx` | 205 | The needle stays put and the scale scrolls under it. |
| 81 | Wheel Picker | motion | componente | `components/motion/wheel-picker.tsx` | 633 | iOS-style picker wheel: a 3D drum on native momentum scroll that snaps to the nearest notch, with wheel, drag and keyboard control. |
| 82 | Table – Data Table | motion | variante | `components/motion/table/index.tsx` | 451 | 10k virtualized rows with sortable headers, row selection, column resize and reorder. |
| 83 | Table – Editable Table | motion | variante | `components/motion/table/index.tsx` | 451 | Edit cells inline and insert or delete rows and columns via border handles; the table re-renders from the updated data and column defs. |
| 84 | Table – Async Table | motion | variante | `components/motion/table/index.tsx` | 451 | Loads pages on demand: skeleton rows on first load, then infinite scroll via onEndReached as the virtualized list nears the bottom. |
| 85 | Shader Background | motion | componente | `components/motion/shader-background.tsx` | 143 | Canvas shader backgrounds (mesh gradient, grain, warp, waves, voronoi, dot orbit and more) with a single typed variant prop. |
| 86 | Cylinder Carousel | motion | componente | `components/motion/cylinder-carousel.tsx` | 481 | A carousel whose items line the inside of a cylinder, receding into the center and growing toward the edges. |
| 87 | Loader | motion | componente | `components/motion/loader.tsx` | 644 | Loading indicator with seventeen variants: spinner, dots, bars, dot-matrix, dither, morph, comet, scramble, metaballs, newton, helix, percent, and five terminal-style ascii spinners. |
| 88 | Line Chart | charts | componente | `components/charts/line-chart.tsx` | 97 | Line and area charts that morph with your data, with a snapping crosshair and value tooltips. |
| 89 | Bar Chart | charts | componente | `components/charts/bar-chart.tsx` | 90 | Grouped, stacked and horizontal bars that grow in, rescale and reorder with springs. |
| 90 | Sparkline | charts | componente | `components/charts/sparkline.tsx` | 283 | A compact inline trend for stat cards and tables, with a change badge and optional readout. |
| 91 | Sankey Chart | charts | componente | `components/charts/sankey-chart.tsx` | 107 | Weighted flows between stages that draw in and morph with your data. |
| 92 | Treemap | charts | componente | `components/charts/treemap.tsx` | 97 | Proportional tiles that morph with your data, with value and share tooltips. |
| 93 | Candlestick Chart | charts | componente | `components/charts/candlestick-chart.tsx` | 57 | Live OHLC candles with volume, a last-price line, and a crosshair readout. |
| 94 | Donut Chart | charts | componente | `components/charts/donut-chart.tsx` | 49 | Rounded share segments with a linked center readout and legend. |
| 95 | Volume Profile | charts | componente | `components/charts/volume-profile.tsx` | 112 | Animated volume by price, with point of control and value area highlights. |
| 96 | Status Bar | charts | componente | `components/charts/status-bar.tsx` | 86 | Animated status history with rounded bars and period tooltips. |
| 97 | Composition Chart | charts | componente | `components/charts/composition-chart.tsx` | 40 | Stacked bar and area shares with period tooltips and a compact interactive legend. |
| 98 | Funnel Chart | charts | componente | `components/charts/funnel-chart.tsx` | 228 | Vertical and horizontal funnels with curved stages and animated number tooltips. |
| 99 | Liquidity Heatmap | charts | componente | `components/charts/liquidity-heatmap.tsx` | 384 | Animated liquidity bands across price and time, with a price trace and depth tooltips. |
| 100 | Bump Chart | charts | componente | `components/charts/bump-chart.tsx` | 33 | Animated rankings with curved paths, interactive rank dots, and tooltips. |
| 101 | Order Book | charts | componente | `components/charts/order-book.tsx` | 401 | Animated order book with bid and ask depth, spread, and volume balance. |
| 102 | Heat Calendar | charts | componente | `components/charts/heat-calendar.tsx` | 37 | Composable activity calendar with Grid, Legend, and Tooltip parts, controlled range selection, and UTC calendar dates. |
| 103 | Returns Calendar | charts | componente | `components/charts/returns-calendar.tsx` | 42 | Composable monthly returns calendar with Grid and Tooltip parts, controlled month or year selections, and compounded totals. |
| 104 | Price Target Fan | charts | componente | `components/charts/price-target-fan.tsx` | 48 | Composable price target chart with Header, Plot, SVG, Axes, History, Targets, Now, Cursor, and Tooltip parts. |
| 105 | Crash – Plane | casino | variante | `components/motion/crash.tsx` | 502 | A paper plane flies the multiplier up a curve through a speed field; a parachute opens where you cash out, and a crash tumbles the plane out of the sky. |
| 106 | Crash – Balloon | casino | variante | `components/motion/crash/crash-balloon.tsx` | 552 | A hot-air balloon climbs an altimeter: the tape and clouds scroll past as the multiplier rises, a parachutist bails at your cash out, and a crash pops the envelope. |
| 107 | Crash – Tower | casino | variante | `components/motion/crash/crash-tower.tsx` | 398 | Blocks stack higher with the multiplier and the tower sways more the taller it grows; your cash-out block keeps a pennant, and a crash topples the top of the stack. |
| 108 | Mines | casino | componente | `components/motion/mines.tsx` | 810 | A mines board: pick tiles to find gems, each one raising the multiplier, and cash out before you hit a mine. |
| 109 | Plinko | casino | componente | `components/motion/plinko.tsx` | 472 | A Plinko board where balls drop through rows of pegs, bounce left or right off each one and land in a slot. |
| 110 | Slide | casino | componente | `components/motion/slide-game.tsx` | 776 | A slide game: set a bet and a target, then a reel of colour-coded multiplier cards races past two tabs at the center of the stage, turning in 3D as they pass, slows through the last few and clicks the round's result into place bet |
| 111 | Like Button | micro-interactions | componente | `components/motion/like-button.tsx` | 149 | A heart toggle that pops, throws a ring of sparks and rolls its count up when liked, and drains back quietly when unliked. |
| 112 | Bookmark Button | micro-interactions | componente | `components/motion/bookmark-button.tsx` | 139 | A save toggle that drops a filled ribbon into the bookmark from above, cuts a check into it and morphs the label to Saved. |
| 113 | Upvote Button | micro-interactions | componente | `components/motion/upvote-button.tsx` | 167 | A vote toggle that fills with colour from the bottom as the arrow shoots out the top, a +1 floats away and the count rolls up. |
| 114 | Copy Button | micro-interactions | componente | `components/motion/copy-button.tsx` | 171 | Copies text and confirms it: the pill tints, the icon blurs into a check that draws its stroke, and Copy morphs letter by letter into Copied. |
| 115 | Text Morph | micro-interactions | componente | `components/motion/text-morph.tsx` | 259 | Text that morphs between strings: shared letters glide into place while new ones spring up one by one and old ones drop away. |
| 116 | Follow Button | micro-interactions | componente | `components/motion/follow-button.tsx` | 238 | Follow in three beats: the pill closes into a circle with a spinner, a check draws itself in, then it opens into Following. |
| 117 | Star Rating | micro-interactions | componente | `components/motion/star-rating.tsx` | 263 | A star rating where a new score waves down the row: stars hop and fill in turn, the chosen one pops with sparks, and lowering it drains back. |
| 118 | Add to Cart | micro-interactions | componente | `components/motion/add-to-cart.tsx` | 227 | An add to cart button that morphs into a quantity stepper: the pill resizes, minus and plus open out from the centre, and the count rolls. |
| 119 | Delete Button | micro-interactions | componente | `components/motion/delete-button.tsx` | 287 | A bin button that opens into a cross and a tick to confirm, then a spinner while it deletes, then a drawn check with Deleted. |
| 120 | Download Button | micro-interactions | componente | `components/motion/download-button.tsx` | 316 | A download where the whole button is the progress bar: colour sweeps across with drifting stripes, the label turns white as the fill passes, then it folds into a round check badge. |
| 121 | Send Button | micro-interactions | componente | `components/motion/send-button.tsx` | 217 | A send you can watch go: the paper plane winds up and takes off with a contrail, dots bounce while it sends, a check pops in, and the plane loops back. |
| 122 | Refresh Button | micro-interactions | componente | `components/motion/refresh-button.tsx` | 235 | Arrows that wind back, spin up into a breathing spinner arc, then coast to land upright and hand over to a check as Refresh morphs to Updated. |
| 123 | Message Status | micro-interactions | componente | `components/motion/message-status.tsx` | 193 | Delivery badges for chat: a progress ring closes into a check badge, a second badge slides out from behind it, and both fill blue when read. |
| 124 | Notification Bell | micro-interactions | componente | `components/motion/notification-bell.tsx` | 204 | A bell that swings from its top with ring waves and a lagging clapper; the badge pops from its shoulder, bumps on each new count, and tucks back in when read. |
| 125 | Reaction Picker | micro-interactions | componente | `components/motion/reaction-picker.tsx` | 480 | A reaction button whose tray grows out of it in colour; the one you pick arcs onto the button, which catches it with a burst as the count rolls. |
| 126 | Share Button | micro-interactions | componente | `components/motion/share-button.tsx` | 313 | A round share button that fans its actions out on an arc, names each on hover, and turns the chosen one into a check. |
| 127 | Mute Toggle | micro-interactions | componente | `components/motion/mute-toggle.tsx` | 168 | A speaker that recoils as its waves fold back in and a slash cuts through it, then pumps the waves back out with a ripple on unmute. |
| 128 | Lock Toggle | micro-interactions | componente | `components/motion/lock-toggle.tsx` | 202 | A padlock whose shackle drops home with a knock as the body fills solid and the key turns, then pops up and swings open on unlock. |
| 129 | Poll Vote | micro-interactions | componente | `components/motion/poll-vote.tsx` | 216 | A one-tap poll: your ring fills with a check, your bar leads a wave of bars to their shares, and the percentages and vote total count up. |
| 130 | Status Icon | micro-interactions | componente | `components/motion/status-icon.tsx` | 297 | One status icon that morphs instead of swapping: a breathing arc spins while syncing, then sweeps on to close the ring, which fills green, amber or red as a white check, exclamation or cross draws in. |
| 131 | Confetti | micro-interactions | componente | `components/motion/confetti.tsx` | 222 | Confetti for success moments, called like a toast: confetti() from any handler throws a burst from a button or a point, on one canvas that exists only while pieces fall. |
| 132 | Click Burst | micro-interactions | componente | `components/motion/click-burst.tsx` | 166 | Wrap any clickable element and each click throws a small burst of stars and dots from the point you click: a moment of delight on a check, a like or a save. |
| 133 | Voice Orb | agents | componente | `components/agents/voice-orb.tsx` | 205 | Breathing liquid voice visualization with flowing highlights, custom pigments and a soft, voice-reactive silhouette. |
| 134 | Voice Note | agents | componente | `components/agents/voice-note.tsx` | 389 | A mic button that opens into a recording bar with a timer, a live waveform, discard and send. |
| 135 | Context Meter | agents | componente | `components/agents/context-meter.tsx` | 519 | A pill with a ring that shows how much of a model's context window a chat uses. |
| 136 | Message Bubble | agents | componente | `components/agents/message-bubble.tsx` | 428 | A focused conversational surface with visual tones, independent alignment, grouped messages, expandable content, and interactive link or button support. |
| 137 | Message | agents | componente | `components/agents/message.tsx` | 296 | Composable conversation primitives for message rows, grouped bubbles, avatars, metadata, live markers, and a mount-only trailing-edge pop-up for newly sent rows. |
| 138 | Message Scroller | agents | componente | `components/agents/message-scroller.tsx` | 593 | A reader-aware conversation viewport that follows streamed output at the live edge and releases control when the reader moves away. |
| 139 | Prompt Input | agents | componente | `components/agents/prompt-input.tsx` | 615 | An auto-growing agent composer with prompt actions, model selection, keyboard submission, and animated send and stop states. |
| 140 | Todo List | agents | componente | `components/agents/todo-list.tsx` | 417 | A collapsible agent task plan with morphing status marks, a completion count, compact metadata, and smooth list updates. |
| 141 | Code Block | agents | componente | `components/agents/code-block.tsx` | 220 | A syntax-highlighted code surface with stable streaming updates, line numbers, focused lines, smooth following, and copy feedback. |
| 142 | Approval Card | agents | componente | `components/agents/approval-card/index.tsx` | 576 | A human-in-the-loop decision surface for approvals, single or multiple-choice questions, custom responses, and multi-step review flows. |
| 143 | File Diff | agents | componente | `components/agents/file-diff.tsx` | 350 | A syntax-highlighted file change disclosure with progressive rows, line numbers, live change counts, smooth following, and completion collapse. |
| 144 | Tool Result | agents | componente | `components/agents/tool-result.tsx` | 350 | A lightweight execution disclosure for syntax-highlighted terminal output and request responses that collapses into a compact completed state. |
| 145 | Streaming Response | agents | componente | `components/agents/streaming-response.tsx` | 290 | A stable response surface with completion actions, rendered content, and an expandable source summary. |
| 146 | Image Generation | agents | componente | `components/agents/image-generation.tsx` | 418 | A stable generated-image surface that moves from queued work through progressive refinement to a completed result without layout shift. |
| 147 | Tool Approval | agents | componente | `components/agents/tool-approval.tsx` | 313 | A human-in-the-loop permission card for reviewing tool details, allowing once, remembering access, or denying execution. |
| 148 | Citations | agents | componente | `components/agents/citations.tsx` | 402 | Inline citation markers paired with a collapsible, progressively rendered reference collection for grounded agent responses. |
| 149 | Agent Activity | agents | componente | `components/agents/agent-activity/index.tsx` | 284 | One adaptive activity stream for reasoning, searches, tool calls, structured execution traces, or a chronological mix. |
| 150 | Agent Loading States – Reasoning Text | agents | variante | `components/agents/loading-states/reasoning-text.tsx` | 255 | Shimmering reasoning copy with an ASCII loader and cascade, phrase-swap, or per-letter scramble transitions. |
| 151 | Agent Loading States – Thinking Shimmer | agents | variante | `components/agents/loading-states/thinking-shimmer.tsx` | 38 | A quiet shimmer that keeps the agent's current status readable while work continues. |
| 152 | Agent Loading States – Agent Progress | agents | variante | `components/agents/loading-states/agent-progress.tsx` | 135 | A compact activity glyph, action verb, and live tabular timer for longer-running agent work. |
| 153 | AI Sidebar | agents | componente | `components/agents/ai-sidebar.tsx` | 471 | A collapsible AI workspace sidebar for folders, projects, files, and bookmarks with keyboard navigation, optimistic moves, inline rename, and overflow-aware labels. |
| 154 | Chat App | agents | componente | `components/agents/chat-app.tsx` | 100 | A complete agent conversation workspace composing navigation, messages, streaming, planning, approvals, tools, code, diffs, generated media, sources, and prompt input. |
| 155 | Infinite Masonry | blocks | componente | `components/motion/infinite-masonry.tsx` | 401 | Responsive virtualized masonry that measures variable-height cards and loads more data as the user nears the end. |
| 156 | Notification Stack | blocks | componente | `components/motion/notification-stack.tsx` | 423 | Compact notification cards that spring from a stacked summary into a readable list on hover, focus or tap. |
| 157 | Project Folder | blocks | componente | `components/motion/project-folder.tsx` | 422 | An interactive project folder that opens its file fan on hover or focus, expands into a focus-managed overlay, then retraces the complete path when closed. |
| 158 | Card Folder | blocks | componente | `components/motion/card-folder.tsx` | 384 | A landscape card tucked into a stitched purse pocket that lifts forward as the purse compresses into its bottom seam, with controlled open and card-detail visibility plus a separate overflow action. |
| 159 | Fixtures – Knockout Wheel | blocks | variante | `components/motion/knockout-wheel.tsx` | 1152 | The tournament drawn radially. |
| 160 | Fixtures – Knockout Bracket | blocks | variante | `components/motion/knockout-bracket.tsx` | 966 | Pages one round at a time. |
| 161 | Availability Scheduler | blocks | componente | `components/motion/availability-scheduler/index.tsx` | 179 | Weekly availability editor where each day springs between available and unavailable, time ranges add and remove with blur-slide motion, times pick from a scrollable dropdown, and a copy menu clones hours to other days. |
| 162 | Multi-chain Swap | blocks | componente | `components/motion/swap.tsx` | 211 | Cross-chain swap widget with chain + token selectors, morphing views, animated flip and quote. |
| 163 | Dynamic Island | blocks | componente | `components/motion/dynamic-island.tsx` | 224 | iOS-style island pill that morphs between live activity views with bouncy shell resize and blur crossfades. |
| 164 | Command Palette | blocks | componente | `components/motion/command-palette.tsx` | 606 | ⌘K palette with fuzzy filter, a gliding active row, key hints and a height that holds while you type. |
| 165 | Morphing Search – Chip Search | blocks | variante | `components/motion/morphing-search-chips.tsx` | 769 | Docked search bar that springs wider on focus and unfolds a recent-searches panel out of its own edge. |
| 166 | Morphing Search – Morphing Search | blocks | variante | `components/motion/morphing-search.tsx` | 678 | Search field or compact icon that morphs into a glass results surface, whether opened by click or keyboard shortcut. |
| 167 | Expandable Action Bar | blocks | componente | `components/motion/expandable-action-bar.tsx` | 432 | Compact icon actions that expand into labeled controls on hover or focus with shared layout motion. |
| 168 | Overflow Actions | blocks | componente | `components/motion/overflow-actions.tsx` | 418 | Connected pill rail for primary actions that springs open to reveal extra controls. |
| 169 | Expandable Tabs | blocks | componente | `components/motion/expandable-tabs.tsx` | 460 | Icon tab bar where the active tab expands to a labelled pill, with a panel above that morphs height and slides content direction-aware on switch. |
| 170 | Morphing Tabs | blocks | componente | `components/motion/morphing-tabs.tsx` | 986 | Reorderable tabs whose selected item grows into a white content surface, with the active shape gliding as tabs move and a shared morph between rooms. |
| 171 | Swipeable List | blocks | componente | `components/motion/swipeable-list.tsx` | 650 | Mobile-style list rows that swipe left or right to reveal contextual action buttons. |
| 172 | File Upload – Attachment Upload | blocks | variante | `components/motion/attachment-upload.tsx` | 482 | A mixed attachment workspace with a dropzone, staggered file and image rows, animated upload, success, failure, retry and removal feedback, shared-layout image previews, and an audio waveform. |
| 173 | File Upload – Upload Queue | blocks | variante | `components/motion/file-upload.tsx` | 681 | A drag-and-drop upload queue with progress rows, upload states, retry, and removal. |
| 174 | Prediction Market – Market Cards | blocks | variante | `components/motion/prediction-market-card.tsx` | 356 | Compact market listings with consistent outcome rows, animated odds CTAs, payout multipliers and bookmarks. |
| 175 | Prediction Market – Trade Ticket | blocks | variante | `components/motion/prediction-market.tsx` | 752 | Buy and sell outcomes with rolling amount entry, quick add chips and trade states. |
| 176 | Wallet Card | blocks | componente | `components/motion/wallet-card/index.tsx` | 169 | Wallet overview card with an account switcher and search that morph open from their triggers, a cascading balance with a live change pill and privacy toggle, copy-address, and Send / Deposit / Swap / Buy actions. |
| 177 | OTP Input | blocks | componente | `components/motion/otp-input.tsx` | 460 | One-time-code input with a gliding focus ring, digits that roll in per slot, error shake and a success check draw. |
| 178 | Sign Up Form | blocks | componente | `components/motion/signup-form.tsx` | 548 | Composed sign-up form that flags a field only once it is left, then clears the moment it is fixed, with a length-weighted strength meter, password reveal and an animated submit lifecycle. |
| 179 | Card Dealer | blocks | componente | `components/motion/card-dealer.tsx` | 338 | A card table with a face-down deck, a fanned hand and a discard pile. |
| 180 | Bloom Menu | blocks | componente | `components/motion/bloom-menu.tsx` | 336 | A button that morphs open into a menu and blooms iris-out from the center, the grid revealing in every direction with radially staggered items. |
| 181 | Feedback Widget | blocks | componente | `components/motion/feedback-widget.tsx` | 492 | Corner trigger that morphs open into a feedback popup with message entry and animated sending, success and retry states. |
| 182 | 404 / Not Found – Glitch | blocks | variante | `components/motion/not-found/glitch.tsx` | 112 | Digits scramble through random glyphs before resolving, with a chromatic split on hover. |
| 183 | 404 / Not Found – Magnetic | blocks | variante | `components/motion/not-found/magnetic.tsx` | 62 | Each digit is cursor-attracted via the Magnetic wrapper and springs back on leave. |
| 184 | 404 / Not Found – Spotlight | blocks | variante | `components/motion/not-found/spotlight.tsx` | 91 | A dark panel where a cursor-tracked spotlight reveals the bright code from a dim base. |
| 185 | 404 / Not Found – Stacked | blocks | variante | `components/motion/not-found/stacked.tsx` | 82 | A code card over a hidden stack that fans out with a spring on hover. |
| 186 | 404 / Not Found – Terminal | blocks | variante | `components/motion/not-found/terminal.tsx` | 90 | A terminal window that types a failed cd command and a 404 status, with a blinking caret. |
| 187 | Sound Kit | sounds | som | `lib/sounds/index.ts` | 53 | Every beUI sound in one install, with the useSound hook and SoundProvider for app-wide volume and mute. |
| 188 | Tap Sound | sounds | som | `lib/sounds/tap.ts` | 15 | A fingertip on glass: a crisp contact, a small glass ring and a soft knock, for taps and plain clicks. |
| 189 | Press Sound | sounds | som | `lib/sounds/press.ts` | 16 | A physical button: a switch click over a soft thump and a little casing ring, for buttons. |
| 190 | Type Sound | sounds | som | `lib/sounds/type.ts` | 15 | A keystroke with a click, a spring and a soft thock, at a little random pitch, for text fields, search and chat inputs. |
| 191 | Select Sound | sounds | som | `lib/sounds/select.ts` | 14 | A crisp detent, like a dial clicking into a notch, for tabs, segmented controls and menu choices. |
| 192 | Toggle Sound | sounds | som | `lib/sounds/toggle.ts` | 32 | A two-stage snap like a real switch, rising for on and falling for off, for switches and checkboxes. |
| 193 | Open Sound | sounds | som | `lib/sounds/open.ts` | 14 | A soft rising whoosh that lands with a light glass touch, for menus, popovers and dialogs opening. |
| 194 | Close Sound | sounds | som | `lib/sounds/close.ts` | 14 | A falling whoosh a little quicker than open, settling with a soft tap, for things closing. |
| 195 | Navigate Sound | sounds | som | `lib/sounds/navigate.ts` | 15 | A quick airy slide, like a page passing under a hand, for moving between pages, steps or slides. |
| 196 | Success Sound | sounds | som | `lib/sounds/success.ts` | 15 | Two soft mallet notes on a wooden bar, rising a fifth, for a saved or completed action. |
| 197 | Error Sound | sounds | som | `lib/sounds/error.ts` | 21 | Two dull wooden knocks falling, each with a soft beat, for a failed action. |
| 198 | Warning Sound | sounds | som | `lib/sounds/warning.ts` | 15 | Two even taps on a small glass block, for a heads-up that needs a look. |
| 199 | Notify Sound | sounds | som | `lib/sounds/notify.ts` | 15 | A single small struck bell with a slow shimmer, for a new message or toast. |
| 200 | Copy Sound | sounds | som | `lib/sounds/copy.ts` | 15 | Two quick rising glass ticks, for copying to the clipboard. |
| 201 | Delete Sound | sounds | som | `lib/sounds/delete.ts` | 19 | A short paper crumple that drops away, for removing or trashing an item. |
| 202 | Drop Sound | sounds | som | `lib/sounds/drop.ts` | 16 | A soft thud with a small bounce, for dropping a dragged item into place. |
| 203 | Tick Sound | sounds | som | `lib/sounds/tick.ts` | 15 | A tiny dry metal tick, for counters, sliders, pickers and loading steps. |
| 204 | Bell Sound | sounds | som | `lib/sounds/bell.ts` | 15 | A resonant brass bell chime with rich natural partials, for alarms, timers and reminders. |
| 205 | Bubble Sound | sounds | som | `lib/sounds/bubble.ts` | 14 | A rounded liquid droplet pop, for incoming chat bubbles, reactions and comments. |
| 206 | Burst Sound | sounds | som | `lib/sounds/burst.ts` | 19 | A celebratory triple-pop sparkle, for rewards, confetti celebrations and level-ups. |
| 207 | Buzz Sound | sounds | som | `lib/sounds/buzz.ts` | 13 | A short low haptic buzz, for rejected input, validation errors or boundary collisions. |
| 208 | Camera Sound | sounds | som | `lib/sounds/camera.ts` | 16 | A two-stroke mechanical shutter click: an initial mirror-flip click and a second curtain strike. |
| 209 | Check Sound | sounds | som | `lib/sounds/check.ts` | 16 | A crisp tactile stroke and warm upward acoustic knock, for checking off a task. |
| 210 | Chime Sound | sounds | som | `lib/sounds/chime.ts` | 19 | A three-note ascending arpeggio on tuned bells, for milestones and completions. |
| 211 | Coin Sound | sounds | som | `lib/sounds/coin.ts` | 15 | A bright metallic coin chime with a high contact ping and long ringing overtone. |
| 212 | Collapse Sound | sounds | som | `lib/sounds/collapse.ts` | 15 | An inward folding tone settling into a soft tap, for collapsing panels and closing drawers. |
| 213 | Connect Sound | sounds | som | `lib/sounds/connect.ts` | 15 | A positive two-step connection chord, for connecting integrations, wallets and devices. |
| 214 | Disconnect Sound | sounds | som | `lib/sounds/disconnect.ts` | 15 | A gentle downward release pop, for unlinking accounts or disconnecting devices. |
| 215 | Dismiss Sound | sounds | som | `lib/sounds/dismiss.ts` | 13 | A quick airy flick that drops away, for dismissing toasts and notifications. |
| 216 | Dock Sound | sounds | som | `lib/sounds/dock.ts` | 14 | A cushioned magnetic dock thump, for pinning side panels and minimizing windows. |
| 217 | Expand Sound | sounds | som | `lib/sounds/expand.ts` | 13 | A gentle blooming whoosh opening outward, for expanding accordions, cards and sheets. |
| 218 | Heart Sound | sounds | som | `lib/sounds/heart.ts` | 15 | A warm two-beat acoustic pulse, for likes, favorites and bookmark interactions. |
| 219 | Lift Sound | sounds | som | `lib/sounds/lift.ts` | 15 | A soft lift click with rising resonance, for picking up or starting to drag an item. |
| 220 | Lock Sound | sounds | som | `lib/sounds/lock.ts` | 14 | A solid mechanical latch engaging with a tumbler click and deep lock body thump. |
| 221 | Ping Sound | sounds | som | `lib/sounds/ping.ts` | 14 | A pure high crystalline bell ring, for mentions, badges and live activity alerts. |
| 222 | Pop Sound | sounds | som | `lib/sounds/pop.ts` | 14 | A rounded bubbly pop sweeping quickly upward, for chips, badges and notifications. |
| 223 | Receive Sound | sounds | som | `lib/sounds/receive.ts` | 15 | Two soft descending mallet notes, for incoming chat messages and replies. |
| 224 | Refresh Sound | sounds | som | `lib/sounds/refresh.ts` | 14 | A springy upward swirl with a soft release chime, for pull-to-refresh and feed updates. |
| 225 | Reveal Sound | sounds | som | `lib/sounds/reveal.ts` | 14 | A soft upward glass flourish, for revealing hidden content, passwords and secret keys. |
| 226 | Send Sound | sounds | som | `lib/sounds/send.ts` | 14 | An upward airy whoosh with a clean release tap, for sending messages and emails. |
| 227 | Shutter Sound | sounds | som | `lib/sounds/shutter.ts` | 16 | A rapid mechanical aperture leaf snap with metallic body ring, for camera snapshots. |
| 228 | Snap Sound | sounds | som | `lib/sounds/snap.ts` | 15 | A sharp mechanical latch click, for magnets, grid snapping and docking into place. |
| 229 | Star Sound | sounds | som | `lib/sounds/star.ts` | 15 | A bright crystalline sparkle chime, for starring repositories and bookmarks. |
| 230 | Swipe Sound | sounds | som | `lib/sounds/swipe.ts` | 14 | An airy whoosh with subtle friction contact, for gesture swipes, carousels and page turns. |
| 231 | Switch Sound | sounds | som | `lib/sounds/switch.ts` | 16 | A tactile hardware rocker switch with a double micro-click, for toggle switches. |
| 232 | Timer Sound | sounds | som | `lib/sounds/timer.ts` | 13 | A dry hollow woodblock pulse, for countdown timers, metronomes and turn-counters. |
| 233 | Trash Sound | sounds | som | `lib/sounds/trash.ts` | 15 | A hollow wooden-metallic drop with a short textured rustle, for discarding an item. |
| 234 | Unlock Sound | sounds | som | `lib/sounds/unlock.ts` | 15 | Two quick rising metal clicks, like a mechanical tumbler releasing, for unlocking. |
| 235 | Whisper Sound | sounds | som | `lib/sounds/whisper.ts` | 14 | An ultra-soft acoustic puff, for subtle hover hints, tooltips and micro-badges. |
| 236 | [RN] button | react-native | RN | `lib/native/catalog.json#button` | 732 | Spring press, ripple, icons and a stateful variant. |
| 237 | [RN] expandable-control | react-native | RN | `lib/native/catalog.json#expandable-control` | 425 | Buttons and chips that spring open to reveal more. |
| 238 | [RN] menu | react-native | RN | `lib/native/catalog.json#menu` | 1100 | A pull-down menu with submenus you can slide a finger through. |
| 239 | [RN] card | react-native | RN | `lib/native/catalog.json#card` | 285 | Composable surfaces, selectable with press feedback. |
| 240 | [RN] input | react-native | RN | `lib/native/catalog.json#input` | 373 | Error shake, focus ring and a drawn success check. |
| 241 | [RN] otp-input | react-native | RN | `lib/native/catalog.json#otp-input` | 472 | Digits roll into slots, with SMS autofill. |
| 242 | [RN] keypad | react-native | RN | `lib/native/catalog.json#keypad` | 436 | A number pad to use as is or build key by key. |
| 243 | [RN] slide-button | react-native | RN | `lib/native/catalog.json#slide-button` | 266 | Drag a thumb across to confirm, then watch it spin and check. |
| 244 | [RN] select | react-native | RN | `lib/native/catalog.json#select` | 559 | A panel that unfolds out of its trigger. |
| 245 | [RN] multi-select | react-native | RN | `lib/native/catalog.json#multi-select` | 1120 | Searchable options that become removable chips. |
| 246 | [RN] color-picker | react-native | RN | `lib/native/catalog.json#color-picker` | 1666 | A popover picker with a loupe under your finger. |
| 247 | [RN] checkbox | react-native | RN | `lib/native/catalog.json#checkbox` | 253 | A checkmark that draws itself in. |
| 248 | [RN] radio | react-native | RN | `lib/native/catalog.json#radio` | 347 | One dot glides to the option you pick. |
| 249 | [RN] range-slider | react-native | RN | `lib/native/catalog.json#range-slider` | 359 | A bar thumb that glides between steps. |
| 250 | [RN] switch | react-native | RN | `lib/native/catalog.json#switch` | 224 | A weighty thumb that squishes and stretches. |
| 251 | [RN] bouncy-accordion | react-native | RN | `lib/native/catalog.json#bouncy-accordion` | 342 | FAQ rows that spring apart as they open. |
| 252 | [RN] tabs | react-native | RN | `lib/native/catalog.json#tabs` | 750 | Pill, segment and underline with a gliding indicator. |
| 253 | [RN] swipeable-list | react-native | RN | `lib/native/catalog.json#swipeable-list` | 805 | Rows that swipe to reveal actions. |
| 254 | [RN] number | react-native | RN | `lib/native/catalog.json#number` | 298 | Rolling tickers and count-ups. |
| 255 | [RN] text-animation | react-native | RN | `lib/native/catalog.json#text-animation` | 631 | Reveals, sweeps, shimmers, cascades and scrambles. |
| 256 | [RN] alert | react-native | RN | `lib/native/catalog.json#alert` | 624 | Feedback that eases in and folds away. |
| 257 | [RN] animated-badge | react-native | RN | `lib/native/catalog.json#animated-badge` | 491 | Status pills whose icon and label roll. |
| 258 | [RN] loader | react-native | RN | `lib/native/catalog.json#loader` | 808 | Seventeen indicators from one size prop. |
| 259 | [RN] morphing-modal | react-native | RN | `lib/native/catalog.json#morphing-modal` | 417 | A card that springs to the size of each view you open in it. |
| 260 | [RN] toast | react-native | RN | `lib/native/catalog.json#toast` | 986 | Pill toasts that stack, spread out and swipe away. |
| 261 | [RN] message | react-native | RN | `lib/native/catalog.json#message` | 474 | Rows that rise out of their corner, with avatars and typing dots. |
| 262 | [RN] message-bubble | react-native | RN | `lib/native/catalog.json#message-bubble` | 585 | Six surfaces that pop from their corner, and a show more. |
| 263 | [RN] message-scroller | react-native | RN | `lib/native/catalog.json#message-scroller` | 320 | Follows new output and lets go when you scroll up. |
| 264 | [RN] prompt-input | react-native | RN | `lib/native/catalog.json#prompt-input` | 601 | A chat composer with attachments, voice and stop. |
| 265 | [RN] streaming-response | react-native | RN | `lib/native/catalog.json#streaming-response` | 439 | A reply that streams in, then settles with actions. |
| 266 | [RN] loading-states | react-native | RN | `lib/native/catalog.json#loading-states` | 449 | Shimmers, cycling reasoning text and a progress timer. |
| 267 | [RN] agent-activity | react-native | RN | `lib/native/catalog.json#agent-activity` | 726 | Steps, searches and tool calls in one live log. |
| 268 | [RN] todo-list | react-native | RN | `lib/native/catalog.json#todo-list` | 539 | A plan whose marks morph as tasks finish. |
| 269 | [RN] tool-approval | react-native | RN | `lib/native/catalog.json#tool-approval` | 599 | Hold to let an agent run a tool. |
| 270 | [RN] approval-card | react-native | RN | `lib/native/catalog.json#approval-card` | 642 | Swipeable questions, or a review to approve. |
| 271 | [RN] tool-result | react-native | RN | `lib/native/catalog.json#tool-result` | 467 | Output that streams in, then folds into a result. |
| 272 | [RN] citations | react-native | RN | `lib/native/catalog.json#citations` | 547 | Tap a number and its source springs up. |
| 273 | [RN] code-block | react-native | RN | `lib/native/catalog.json#code-block` | 386 | Streaming code with fixed line numbers and wrap. |
| 274 | [RN] file-diff | react-native | RN | `lib/native/catalog.json#file-diff` | 488 | Changes with live counts and folded context. |
| 275 | [RN] image-generation | react-native | RN | `lib/native/catalog.json#image-generation` | 487 | A dot field you can steer while the image forms. |
| 276 | [RN] voice-orb | react-native | RN | `lib/native/catalog.json#voice-orb` | 284 | A liquid sphere that moves with your voice. |
| 277 | touch.ts | hooks-utilitários | utilitário | `lib/touch.ts` | 118 | Primitivos de toque (callout/seleção iOS, pointer capture seguro) |
| 278 | ease.ts | hooks-utilitários | utilitário | `lib/ease.ts` | 68 | Tokens de easing e molas de movimento |
| 279 | utils.ts | hooks-utilitários | utilitário | `lib/utils.ts` | 7 | cn(): clsx + tailwind-merge |
| 280 | scroll-lock.ts | hooks-utilitários | utilitário | `lib/scroll-lock.ts` | 72 | Trava de rolagem com contagem de referência (modo fixed para iOS) |
| 281 | presence-gate.tsx | hooks-utilitários | utilitário | `lib/presence-gate.tsx` | 53 | Remove interação (inert) quando a saída do overlay começa |
| 282 | layers.ts | hooks-utilitários | utilitário | `lib/layers.ts` | 77 | Pilha de camadas de overlay (Esc só no mais interno) |
| 283 | focusable.ts | hooks-utilitários | utilitário | `lib/focusable.ts` | 49 | Utilitário de elementos focáveis |
| 284 | merge-refs.ts | hooks-utilitários | utilitário | `lib/merge-refs.ts` | 15 | Mescla refs |
| 285 | i18n.tsx | hooks-utilitários | utilitário | `lib/i18n.tsx` | 90 | useMessages/LocaleProvider: textos e locale |
| 286 | color.ts | hooks-utilitários | utilitário | `lib/color.ts` | 78 | Conversões de cor HSV/RGB/HSL |
| 287 | command-search.ts | hooks-utilitários | utilitário | `lib/command-search.ts` | 98 | Busca fuzzy sem acento |
| 288 | text-shimmer.ts | hooks-utilitários | utilitário | `lib/text-shimmer.ts` | 30 | Keyframes e classes do shimmer de texto |
| 289 | theme-css.ts | hooks-utilitários | utilitário | `lib/theme-css.ts` | 150 | Tokens CSS beUI |
| 290 | sound.tsx | hooks-utilitários | utilitário | `lib/sound.tsx` | 102 | SoundProvider e useSound |
| 291 | audio-context.ts | hooks-utilitários | utilitário | `lib/audio-context.ts` | 132 | AudioContext compartilhado |
| 292 | tick-sound.ts | hooks-utilitários | utilitário | `lib/tick-sound.ts` | 123 | Tick sonoro do WheelPicker |
| 293 | game-sounds.ts | hooks-utilitários | utilitário | `lib/game-sounds.ts` | 143 | Sons dos jogos |
| 294 | book-sounds.ts | hooks-utilitários | utilitário | `lib/book-sounds.ts` | 266 | Sons da estante |
| 295 | engine.ts | hooks-utilitários | utilitário | `lib/sounds/engine.ts` | 318 | Motor de síntese Web Audio |
| 296 | use-controllable.ts | hooks-utilitários | hook | `lib/hooks/use-controllable.ts` | 31 | Valor controlado/não controlado |
| 297 | use-copy.ts | hooks-utilitários | hook | `lib/hooks/use-copy.ts` | 43 | Copiar + flag copiado |
| 298 | use-dismiss.ts | hooks-utilitários | hook | `lib/hooks/use-dismiss.ts` | 161 | Dispensar por clique fora/Esc |
| 299 | use-focus-trap.ts | hooks-utilitários | hook | `lib/hooks/use-focus-trap.ts` | 81 | Prende foco em overlays |
| 300 | use-hover-capable.ts | hooks-utilitários | hook | `lib/hooks/use-hover-capable.ts` | 24 | Detecta hover real |
| 301 | use-hover-gesture.ts | hooks-utilitários | hook | `lib/hooks/use-hover-gesture.ts` | 62 | Pareia enter/leave por ponteiro |
| 302 | use-listbox.ts | hooks-utilitários | hook | `lib/hooks/use-listbox.ts` | 108 | Lógica de listbox |
| 303 | use-modal-scope.ts | hooks-utilitários | hook | `lib/hooks/use-modal-scope.ts` | 89 | Escopo de modal |
| 304 | use-on-open.ts | hooks-utilitários | hook | `lib/hooks/use-on-open.ts` | 25 | Sessão ao abrir |
| 305 | use-row-cursor.ts | hooks-utilitários | hook | `lib/hooks/use-row-cursor.ts` | 87 | Cursor de linha por identidade |
| 306 | use-slider.ts | hooks-utilitários | hook | `lib/hooks/use-slider.ts` | 216 | Lógica de slider com pointer capture |
| 307 | use-status-open.ts | hooks-utilitários | hook | `lib/hooks/use-status-open.ts` | 61 | Estado de abertura por status |
| 308 | use-tap-gesture.ts | hooks-utilitários | hook | `lib/hooks/use-tap-gesture.ts` | 67 | Registra pointerType do clique |
| 309 | use-touch-capable.ts | hooks-utilitários | hook | `lib/hooks/use-touch-capable.ts` | 32 | Detecta dispositivo de toque |
| 310 | use-favicon.ts | hooks-utilitários | hook | `lib/hooks/use-favicon.ts` | 40 | Troca de favicon |
| 311 | scale.ts | hooks-utilitários | utilitário | `components/charts/xy/scale.ts` | 53 | niceDomain e labelStride |
| 312 | path.ts | hooks-utilitários | utilitário | `components/charts/xy/path.ts` | 89 | linePath/areaPath monotônico com lacunas |
| 313 | model.ts | hooks-utilitários | utilitário | `components/charts/xy/model.ts` | 44 | Normalização de séries XY |
| 314 | axis.tsx | hooks-utilitários | utilitário | `components/charts/xy/axis.tsx` | 97 | Eixos de gráfico XY |
| 315 | data-table.tsx | hooks-utilitários | utilitário | `components/charts/xy/data-table.tsx` | 47 | Tabela oculta de dados para leitor de tela |
| 316 | inspector.tsx | hooks-utilitários | utilitário | `components/charts/xy/inspector.tsx` | 155 | Inspetor <input range> invisível |
| 317 | legend.tsx | hooks-utilitários | utilitário | `components/charts/xy/legend.tsx` | 69 | Legenda de gráfico XY |
| 318 | tooltip-content.tsx | hooks-utilitários | utilitário | `components/charts/xy/tooltip-content.tsx` | 79 | Conteúdo de tooltip XY |
| 319 | use-inspection.ts | hooks-utilitários | hook | `components/charts/xy/use-inspection.ts` | 48 | Estado de inspeção |
| 320 | use-points.ts | hooks-utilitários | hook | `components/charts/xy/use-points.ts` | 52 | Pontos animados por mola |
| 321 | use-width.ts | hooks-utilitários | hook | `components/charts/xy/use-width.ts` | 55 | Medição de elemento |
| 322 | messages.ts | hooks-utilitários | utilitário | `components/charts/xy/messages.ts` | 23 | Textos de gráfico XY |
| 323 | clip-resize-frame.tsx | internos | interno | `components/agents/clip-resize-frame.tsx` | 158 | Card que anima a borda por clip ao mudar de altura |
| 324 | icon-swap.tsx | internos | interno | `components/agents/icon-swap.tsx` | 37 | Crossfade de ícone |
| 325 | agent-disclosure.tsx | internos | interno | `components/agents/agent-disclosure.tsx` | 68 | Disclosure colapsável de agente |
| 326 | agent-code.tsx | internos | interno | `components/agents/agent-code.tsx` | 208 | Código com realce (shiki) |
| 327 | message-context.tsx | internos | interno | `components/agents/message-context.tsx` | 10 | Contexto de lado da mensagem |
| 328 | renderer.ts | internos | interno | `components/agents/voice-orb/renderer.ts` | 297 | Renderer WebGL da VoiceOrb |
| 329 | magnetic.tsx | internos | interno | `components/motion/magnetic.tsx` | 51 | Atração do conteúdo pelo cursor |
| 330 | liquid.tsx | internos | interno | `components/motion/liquid.tsx` | 352 | Filtro goo/líquido SVG |
| 331 | tooltip-surface.tsx | internos | interno | `components/motion/tooltip-surface.tsx` | 71 | Superfície do tooltip |
| 332 | popover-position.ts | internos | interno | `components/motion/popover-position.ts` | 87 | Posicionamento flutuante (floating-ui) |
| 333 | menu-item-highlight.tsx | internos | interno | `components/motion/menu/menu-item-highlight.tsx` | 42 | Realce deslizante de item de menu |
| 334 | use-menu-navigation.ts | hooks-utilitários | hook | `components/motion/menu/use-menu-navigation.ts` | 80 | Navegação por teclado de menus |
| 335 | game-parts.tsx | internos | interno | `components/motion/casino/game-parts.tsx` | 247 | Peças compartilhadas dos jogos |
| 336 | Segurar para confirmar (preenchimento) | padrões | padrão | `components/motion/hold-action-button.tsx` | 307 | Preenchimento linear enquanto o botão está pressionado; dispara ao completar |
| 337 | Deslizar para confirmar | padrões | padrão | `components/motion/slide-action-button.tsx` | 222 | Thumb arrastável que confirma ao passar de um limiar |
| 338 | Long-press 520 ms com tolerância 10 px | padrões | padrão | `components/motion/context-menu.tsx` | 819 | Timer de pressão longa + holdSelection para abrir menu |
| 339 | Feedback de pressão (scale .97) | padrões | padrão | `components/motion/button/base.tsx` | 212 | whileTap / .press com :active em 120 ms |
| 340 | Indicador deslizante compartilhado | padrões | padrão | `components/motion/tabs.tsx` | 713 | layoutId/useSpring de x e largura |
| 341 | Pílula que mede a face e anima a largura | padrões | padrão | `components/motion/add-to-cart.tsx` | 227 | offsetWidth medido + animar width |
| 342 | Crossfade com blur em troca de rótulo/ícone | padrões | padrão | `components/agents/icon-swap.tsx` | 37 | AnimatePresence popLayout |
| 343 | Sheet com alça, snap e fling | padrões | padrão | `components/motion/bottom-sheet.tsx` | 241 | drag y + dragControls |
| 344 | Scroll lock fixed (iOS) | padrões | padrão | `lib/scroll-lock.ts` | 72 | position:fixed + restaurar scrollY |
| 345 | Inert na saída de overlays | padrões | padrão | `lib/presence-gate.tsx` | 53 | useIsPresent |
| 346 | Reordenar com desfazer e aria-live | padrões | padrão | `components/motion/sortable-list.tsx` | 472 | Reorder + anúncios |
| 347 | Deslizar para revelar ações | padrões | padrão | `components/motion/swipeable-list.tsx` | 650 | drag x + touch-pan-y |
| 348 | Seguir a saída em streaming | padrões | padrão | `components/agents/message-scroller.tsx` | 593 | ResizeObserver + scrollend |
| 349 | Gráfico acessível por inspetor invisível | padrões | padrão | `components/charts/xy/inspector.tsx` | 155 | input range opaco 0 + tabela sr-only |
| 350 | Contagem e rolagem de números | padrões | padrão | `components/motion/animated-number.tsx` | 56 | animate() / coluna 0–9 |
| 351 | Confetti imperativo em canvas | padrões | padrão | `components/motion/confetti.tsx` | 222 | canvas efêmero + rAF |
| 352 | Sons sintetizados Web Audio | padrões | padrão | `lib/sounds/engine.ts` | 318 | osciladores e ruído filtrado |
| 353 | Efeitos de hover (magnético, tilt, goo, spotlight) | padrões | padrão | `components/motion/magnetic.tsx` | 51 | useSpring/SVG filter ligados ao cursor |
| 354 | Altura medida com ResizeObserver | padrões | padrão | `components/motion/collapsible.tsx` | 302 | conteúdo medido e altura animada |
| 355 | Estado de status por máquina (idle→loading→ok/erro) | padrões | padrão | `components/motion/button/stateful.tsx` | 262 | fases e troca animada de rótulo |
| 356 | activity-row.tsx | partes | parte | `components/agents/agent-activity/activity-row.tsx` | 272 | Parte interna de Agent Activity |
| 357 | messages.ts | partes | parte | `components/agents/agent-activity/messages.ts` | 35 | Parte interna de Agent Activity |
| 358 | types.ts | partes | parte | `components/agents/agent-activity/types.ts` | 112 | Parte interna de Agent Activity |
| 359 | marquee-label.tsx | partes | parte | `components/agents/ai-sidebar/marquee-label.tsx` | 57 | Parte interna de AI Sidebar |
| 360 | messages.ts | partes | parte | `components/agents/ai-sidebar/messages.ts` | 27 | Parte interna de AI Sidebar |
| 361 | resource-menu-action.tsx | partes | parte | `components/agents/ai-sidebar/resource-menu-action.tsx` | 28 | Parte interna de AI Sidebar |
| 362 | resource-row.tsx | partes | parte | `components/agents/ai-sidebar/resource-row.tsx` | 329 | Parte interna de AI Sidebar |
| 363 | tree.ts | partes | parte | `components/agents/ai-sidebar/tree.ts` | 141 | Parte interna de AI Sidebar |
| 364 | types.ts | partes | parte | `components/agents/ai-sidebar/types.ts` | 106 | Parte interna de AI Sidebar |
| 365 | messages.ts | partes | parte | `components/agents/approval-card/messages.ts` | 23 | Parte interna de Approval Card |
| 366 | types.ts | partes | parte | `components/agents/approval-card/types.ts` | 92 | Parte interna de Approval Card |
| 367 | index.ts | partes | parte | `components/agents/loading-states/index.ts` | 18 | Parte interna de compartilhado |
| 368 | messages.ts | partes | parte | `components/agents/loading-states/messages.ts` | 14 | Parte interna de compartilhado |
| 369 | context.tsx | partes | parte | `components/charts/bar-chart/context.tsx` | 137 | Parte interna de Bar Chart |
| 370 | legend.tsx | partes | parte | `components/charts/bar-chart/legend.tsx` | 26 | Parte interna de Bar Chart |
| 371 | plot.tsx | partes | parte | `components/charts/bar-chart/plot.tsx` | 377 | Parte interna de Bar Chart |
| 372 | tooltip.tsx | partes | parte | `components/charts/bar-chart/tooltip.tsx` | 88 | Parte interna de Bar Chart |
| 373 | context.tsx | partes | parte | `components/charts/bump-chart/context.tsx` | 77 | Parte interna de Bump Chart |
| 374 | legend.tsx | partes | parte | `components/charts/bump-chart/legend.tsx` | 69 | Parte interna de Bump Chart |
| 375 | messages.ts | partes | parte | `components/charts/bump-chart/messages.ts` | 23 | Parte interna de Bump Chart |
| 376 | model.ts | partes | parte | `components/charts/bump-chart/model.ts` | 68 | Parte interna de Bump Chart |
| 377 | plot.tsx | partes | parte | `components/charts/bump-chart/plot.tsx` | 120 | Parte interna de Bump Chart |
| 378 | point.tsx | partes | parte | `components/charts/bump-chart/point.tsx` | 131 | Parte interna de Bump Chart |
| 379 | series.tsx | partes | parte | `components/charts/bump-chart/series.tsx` | 98 | Parte interna de Bump Chart |
| 380 | use-geometry.ts | partes | parte | `components/charts/bump-chart/use-geometry.ts` | 46 | Parte interna de Bump Chart |
| 381 | context.tsx | partes | parte | `components/charts/candlestick-chart/context.tsx` | 153 | Parte interna de Candlestick Chart |
| 382 | legend.tsx | partes | parte | `components/charts/candlestick-chart/legend.tsx` | 58 | Parte interna de Candlestick Chart |
| 383 | plot.tsx | partes | parte | `components/charts/candlestick-chart/plot.tsx` | 266 | Parte interna de Candlestick Chart |
| 384 | context.tsx | partes | parte | `components/charts/composition-chart/context.tsx` | 95 | Parte interna de Composition Chart |
| 385 | legend.tsx | partes | parte | `components/charts/composition-chart/legend.tsx` | 62 | Parte interna de Composition Chart |
| 386 | messages.ts | partes | parte | `components/charts/composition-chart/messages.ts` | 13 | Parte interna de Composition Chart |
| 387 | model.ts | partes | parte | `components/charts/composition-chart/model.ts` | 81 | Parte interna de Composition Chart |
| 388 | plot.tsx | partes | parte | `components/charts/composition-chart/plot.tsx` | 192 | Parte interna de Composition Chart |
| 389 | tooltip-content.tsx | partes | parte | `components/charts/composition-chart/tooltip-content.tsx` | 56 | Parte interna de Composition Chart |
| 390 | center.tsx | partes | parte | `components/charts/donut-chart/center.tsx` | 83 | Parte interna de Donut Chart |
| 391 | context.tsx | partes | parte | `components/charts/donut-chart/context.tsx` | 113 | Parte interna de Donut Chart |
| 392 | legend.tsx | partes | parte | `components/charts/donut-chart/legend.tsx` | 95 | Parte interna de Donut Chart |
| 393 | model.ts | partes | parte | `components/charts/donut-chart/model.ts` | 63 | Parte interna de Donut Chart |
| 394 | plot.tsx | partes | parte | `components/charts/donut-chart/plot.tsx` | 128 | Parte interna de Donut Chart |
| 395 | model.ts | partes | parte | `components/charts/funnel-chart/model.ts` | 56 | Parte interna de Funnel Chart |
| 396 | context.ts | partes | parte | `components/charts/heat-calendar/context.ts` | 209 | Parte interna de Heat Calendar |
| 397 | grid.tsx | partes | parte | `components/charts/heat-calendar/grid.tsx` | 168 | Parte interna de Heat Calendar |
| 398 | legend.tsx | partes | parte | `components/charts/heat-calendar/legend.tsx` | 40 | Parte interna de Heat Calendar |
| 399 | messages.ts | partes | parte | `components/charts/heat-calendar/messages.ts` | 12 | Parte interna de Heat Calendar |
| 400 | tooltip.tsx | partes | parte | `components/charts/heat-calendar/tooltip.tsx` | 55 | Parte interna de Heat Calendar |
| 401 | types.ts | partes | parte | `components/charts/heat-calendar/types.ts` | 43 | Parte interna de Heat Calendar |
| 402 | utils.ts | partes | parte | `components/charts/heat-calendar/utils.ts` | 41 | Parte interna de Heat Calendar |
| 403 | context.tsx | partes | parte | `components/charts/line-chart/context.tsx` | 147 | Parte interna de Line Chart |
| 404 | legend.tsx | partes | parte | `components/charts/line-chart/legend.tsx` | 26 | Parte interna de Line Chart |
| 405 | plot.tsx | partes | parte | `components/charts/line-chart/plot.tsx` | 608 | Parte interna de Line Chart |
| 406 | tooltip.tsx | partes | parte | `components/charts/line-chart/tooltip.tsx` | 147 | Parte interna de Line Chart |
| 407 | model.ts | partes | parte | `components/charts/liquidity-heatmap/model.ts` | 55 | Parte interna de Liquidity Heatmap |
| 408 | depth-row.tsx | partes | parte | `components/charts/order-book/depth-row.tsx` | 129 | Parte interna de Order Book |
| 409 | model.ts | partes | parte | `components/charts/order-book/model.ts` | 68 | Parte interna de Order Book |
| 410 | context.ts | partes | parte | `components/charts/price-target-fan/context.ts` | 259 | Parte interna de Price Target Fan |
| 411 | header.tsx | partes | parte | `components/charts/price-target-fan/header.tsx` | 40 | Parte interna de Price Target Fan |
| 412 | messages.ts | partes | parte | `components/charts/price-target-fan/messages.ts` | 16 | Parte interna de Price Target Fan |
| 413 | plot.tsx | partes | parte | `components/charts/price-target-fan/plot.tsx` | 155 | Parte interna de Price Target Fan |
| 414 | series.tsx | partes | parte | `components/charts/price-target-fan/series.tsx` | 226 | Parte interna de Price Target Fan |
| 415 | tooltip.tsx | partes | parte | `components/charts/price-target-fan/tooltip.tsx` | 53 | Parte interna de Price Target Fan |
| 416 | types.ts | partes | parte | `components/charts/price-target-fan/types.ts` | 47 | Parte interna de Price Target Fan |
| 417 | utils.ts | partes | parte | `components/charts/price-target-fan/utils.ts` | 35 | Parte interna de Price Target Fan |
| 418 | context.ts | partes | parte | `components/charts/returns-calendar/context.ts` | 216 | Parte interna de Returns Calendar |
| 419 | grid.tsx | partes | parte | `components/charts/returns-calendar/grid.tsx` | 243 | Parte interna de Returns Calendar |
| 420 | messages.ts | partes | parte | `components/charts/returns-calendar/messages.ts` | 12 | Parte interna de Returns Calendar |
| 421 | tooltip.tsx | partes | parte | `components/charts/returns-calendar/tooltip.tsx` | 66 | Parte interna de Returns Calendar |
| 422 | types.ts | partes | parte | `components/charts/returns-calendar/types.ts` | 42 | Parte interna de Returns Calendar |
| 423 | utils.ts | partes | parte | `components/charts/returns-calendar/utils.ts` | 41 | Parte interna de Returns Calendar |
| 424 | context.tsx | partes | parte | `components/charts/sankey-chart/context.tsx` | 212 | Parte interna de Sankey Chart |
| 425 | messages.ts | partes | parte | `components/charts/sankey-chart/messages.ts` | 21 | Parte interna de Sankey Chart |
| 426 | model.ts | partes | parte | `components/charts/sankey-chart/model.ts` | 364 | Parte interna de Sankey Chart |
| 427 | plot.tsx | partes | parte | `components/charts/sankey-chart/plot.tsx` | 431 | Parte interna de Sankey Chart |
| 428 | tooltip.tsx | partes | parte | `components/charts/sankey-chart/tooltip.tsx` | 159 | Parte interna de Sankey Chart |
| 429 | context.ts | partes | parte | `components/charts/status-bar/context.ts` | 130 | Parte interna de Status Bar |
| 430 | legend.tsx | partes | parte | `components/charts/status-bar/legend.tsx` | 48 | Parte interna de Status Bar |
| 431 | messages.ts | partes | parte | `components/charts/status-bar/messages.ts` | 19 | Parte interna de Status Bar |
| 432 | plot.tsx | partes | parte | `components/charts/status-bar/plot.tsx` | 188 | Parte interna de Status Bar |
| 433 | tooltip.tsx | partes | parte | `components/charts/status-bar/tooltip.tsx` | 59 | Parte interna de Status Bar |
| 434 | context.ts | partes | parte | `components/charts/treemap/context.ts` | 112 | Parte interna de Treemap |
| 435 | legend.tsx | partes | parte | `components/charts/treemap/legend.tsx` | 37 | Parte interna de Treemap |
| 436 | messages.ts | partes | parte | `components/charts/treemap/messages.ts` | 17 | Parte interna de Treemap |
| 437 | model.ts | partes | parte | `components/charts/treemap/model.ts` | 141 | Parte interna de Treemap |
| 438 | plot.tsx | partes | parte | `components/charts/treemap/plot.tsx` | 119 | Parte interna de Treemap |
| 439 | tile.tsx | partes | parte | `components/charts/treemap/tile.tsx` | 146 | Parte interna de Treemap |
| 440 | tooltip.tsx | partes | parte | `components/charts/treemap/tooltip.tsx` | 78 | Parte interna de Treemap |
| 441 | context.ts | partes | parte | `components/charts/volume-profile/context.ts` | 113 | Parte interna de Volume Profile |
| 442 | messages.ts | partes | parte | `components/charts/volume-profile/messages.ts` | 23 | Parte interna de Volume Profile |
| 443 | model.ts | partes | parte | `components/charts/volume-profile/model.ts` | 111 | Parte interna de Volume Profile |
| 444 | plot.tsx | partes | parte | `components/charts/volume-profile/plot.tsx` | 239 | Parte interna de Volume Profile |
| 445 | summary.tsx | partes | parte | `components/charts/volume-profile/summary.tsx` | 55 | Parte interna de Volume Profile |
| 446 | tooltip.tsx | partes | parte | `components/charts/volume-profile/tooltip.tsx` | 102 | Parte interna de Volume Profile |
| 447 | action-swap.tsx | partes | parte | `components/motion/action-swap.tsx` | 395 | Parte interna de compartilhado |
| 448 | context.ts | partes | parte | `components/motion/animated-sidebar/context.ts` | 65 | Parte interna de Animated Sidebar |
| 449 | menu-button.tsx | partes | parte | `components/motion/animated-sidebar/menu-button.tsx` | 189 | Parte interna de Animated Sidebar |
| 450 | menu-sub-button.tsx | partes | parte | `components/motion/animated-sidebar/menu-sub-button.tsx` | 109 | Parte interna de Animated Sidebar |
| 451 | mobile-sidebar.tsx | partes | parte | `components/motion/animated-sidebar/mobile-sidebar.tsx` | 143 | Parte interna de Animated Sidebar |
| 452 | motion.ts | partes | parte | `components/motion/animated-sidebar/motion.ts` | 76 | Parte interna de Animated Sidebar |
| 453 | use-is-mobile.ts | partes | parte | `components/motion/animated-sidebar/use-is-mobile.ts` | 28 | Parte interna de Animated Sidebar |
| 454 | toast-body.tsx | partes | parte | `components/motion/animated-toast-stack/toast-body.tsx` | 206 | Parte interna de Animated Toast Stack |
| 455 | types.ts | partes | parte | `components/motion/animated-toast-stack/types.ts` | 75 | Parte interna de Animated Toast Stack |
| 456 | use-animated-toast-stack.ts | partes | parte | `components/motion/animated-toast-stack/use-animated-toast-stack.ts` | 196 | Parte interna de Animated Toast Stack |
| 457 | use-content-size.ts | partes | parte | `components/motion/animated-toast-stack/use-content-size.ts` | 32 | Parte interna de Animated Toast Stack |
| 458 | attachment-row.tsx | partes | parte | `components/motion/attachment-upload/attachment-row.tsx` | 277 | Parte interna de File Upload – Attachment Upload |
| 459 | image-preview-dialog.tsx | partes | parte | `components/motion/attachment-upload/image-preview-dialog.tsx` | 111 | Parte interna de File Upload – Attachment Upload |
| 460 | image-thumbnail.tsx | partes | parte | `components/motion/attachment-upload/image-thumbnail.tsx` | 77 | Parte interna de File Upload – Attachment Upload |
| 461 | messages.ts | partes | parte | `components/motion/attachment-upload/messages.ts` | 36 | Parte interna de File Upload – Attachment Upload |
| 462 | row-action.tsx | partes | parte | `components/motion/attachment-upload/row-action.tsx` | 123 | Parte interna de File Upload – Attachment Upload |
| 463 | types.ts | partes | parte | `components/motion/attachment-upload/types.ts` | 42 | Parte interna de File Upload – Attachment Upload |
| 464 | use-controllable-list.ts | partes | parte | `components/motion/attachment-upload/use-controllable-list.ts` | 28 | Parte interna de File Upload – Attachment Upload |
| 465 | utils.ts | partes | parte | `components/motion/attachment-upload/utils.ts` | 58 | Parte interna de File Upload – Attachment Upload |
| 466 | copy-menu.tsx | partes | parte | `components/motion/availability-scheduler/copy-menu.tsx` | 132 | Parte interna de Availability Scheduler |
| 467 | day-row.tsx | partes | parte | `components/motion/availability-scheduler/day-row.tsx` | 250 | Parte interna de Availability Scheduler |
| 468 | icon-button.tsx | partes | parte | `components/motion/availability-scheduler/icon-button.tsx` | 47 | Parte interna de Availability Scheduler |
| 469 | messages.ts | partes | parte | `components/motion/availability-scheduler/messages.ts` | 27 | Parte interna de Availability Scheduler |
| 470 | time-select.tsx | partes | parte | `components/motion/availability-scheduler/time-select.tsx` | 50 | Parte interna de Availability Scheduler |
| 471 | types.ts | partes | parte | `components/motion/availability-scheduler/types.ts` | 212 | Parte interna de Availability Scheduler |
| 472 | index.tsx | partes | parte | `components/motion/button/index.tsx` | 18 | Parte interna de compartilhado |
| 473 | content.tsx | partes | parte | `components/motion/combobox/content.tsx` | 37 | Parte interna de Combobox |
| 474 | context.tsx | partes | parte | `components/motion/combobox/context.tsx` | 296 | Parte interna de Combobox |
| 475 | list.tsx | partes | parte | `components/motion/combobox/list.tsx` | 235 | Parte interna de Combobox |
| 476 | listbox-panel.tsx | partes | parte | `components/motion/combobox/listbox-panel.tsx` | 160 | Parte interna de Combobox |
| 477 | messages.ts | partes | parte | `components/motion/combobox/messages.ts` | 16 | Parte interna de Combobox |
| 478 | trigger.tsx | partes | parte | `components/motion/combobox/trigger.tsx` | 210 | Parte interna de Combobox |
| 479 | use-active-option.ts | partes | parte | `components/motion/combobox/use-active-option.ts` | 131 | Parte interna de Combobox |
| 480 | use-filtered-options.ts | partes | parte | `components/motion/combobox/use-filtered-options.ts` | 140 | Parte interna de Combobox |
| 481 | crash-parts.tsx | partes | parte | `components/motion/crash/crash-parts.tsx` | 535 | Parte interna de Crash – Plane |
| 482 | messages.ts | partes | parte | `components/motion/crash/messages.ts` | 53 | Parte interna de Crash – Plane |
| 483 | use-crash-game.ts | partes | parte | `components/motion/crash/use-crash-game.ts` | 560 | Parte interna de Crash – Plane |
| 484 | calendar-choices.tsx | partes | parte | `components/motion/date-range-picker/calendar-choices.tsx` | 120 | Parte interna de Date Range Picker |
| 485 | calendar-presence.tsx | partes | parte | `components/motion/date-range-picker/calendar-presence.tsx` | 11 | Parte interna de Date Range Picker |
| 486 | calendar.tsx | partes | parte | `components/motion/date-range-picker/calendar.tsx` | 59 | Parte interna de Date Range Picker |
| 487 | clear.tsx | partes | parte | `components/motion/date-range-picker/clear.tsx` | 38 | Parte interna de Date Range Picker |
| 488 | content.tsx | partes | parte | `components/motion/date-range-picker/content.tsx` | 59 | Parte interna de Date Range Picker |
| 489 | context.ts | partes | parte | `components/motion/date-range-picker/context.ts` | 16 | Parte interna de Date Range Picker |
| 490 | date-utils.ts | partes | parte | `components/motion/date-range-picker/date-utils.ts` | 33 | Parte interna de Date Range Picker |
| 491 | dropdown.tsx | partes | parte | `components/motion/date-range-picker/dropdown.tsx` | 42 | Parte interna de Date Range Picker |
| 492 | footer.tsx | partes | parte | `components/motion/date-range-picker/footer.tsx` | 34 | Parte interna de Date Range Picker |
| 493 | formats.ts | partes | parte | `components/motion/date-range-picker/formats.ts` | 42 | Parte interna de Date Range Picker |
| 494 | grid.tsx | partes | parte | `components/motion/date-range-picker/grid.tsx` | 275 | Parte interna de Date Range Picker |
| 495 | header.tsx | partes | parte | `components/motion/date-range-picker/header.tsx` | 120 | Parte interna de Date Range Picker |
| 496 | messages.ts | partes | parte | `components/motion/date-range-picker/messages.ts` | 50 | Parte interna de Date Range Picker |
| 497 | preset.tsx | partes | parte | `components/motion/date-range-picker/preset.tsx` | 51 | Parte interna de Date Range Picker |
| 498 | presets.tsx | partes | parte | `components/motion/date-range-picker/presets.tsx` | 35 | Parte interna de Date Range Picker |
| 499 | root.tsx | partes | parte | `components/motion/date-range-picker/root.tsx` | 38 | Parte interna de Date Range Picker |
| 500 | selection.tsx | partes | parte | `components/motion/date-range-picker/selection.tsx` | 30 | Parte interna de Date Range Picker |
| 501 | summary.tsx | partes | parte | `components/motion/date-range-picker/summary.tsx` | 64 | Parte interna de Date Range Picker |
| 502 | trigger.tsx | partes | parte | `components/motion/date-range-picker/trigger.tsx` | 102 | Parte interna de Date Range Picker |
| 503 | types.ts | partes | parte | `components/motion/date-range-picker/types.ts` | 65 | Parte interna de Date Range Picker |
| 504 | use-date-range-picker.ts | partes | parte | `components/motion/date-range-picker/use-date-range-picker.ts` | 532 | Parte interna de Date Range Picker |
| 505 | context.ts | partes | parte | `components/motion/dropdown-menu/context.ts` | 63 | Parte interna de Dropdown Menu |
| 506 | item-base.tsx | partes | parte | `components/motion/dropdown-menu/item-base.tsx` | 145 | Parte interna de Dropdown Menu |
| 507 | menu-panel.tsx | partes | parte | `components/motion/dropdown-menu/menu-panel.tsx` | 244 | Parte interna de Dropdown Menu |
| 508 | placement.ts | partes | parte | `components/motion/dropdown-menu/placement.ts` | 133 | Parte interna de Dropdown Menu |
| 509 | content.tsx | partes | parte | `components/motion/multi-select/content.tsx` | 37 | Parte interna de Multi Select |
| 510 | context.tsx | partes | parte | `components/motion/multi-select/context.tsx` | 302 | Parte interna de Multi Select |
| 511 | list.tsx | partes | parte | `components/motion/multi-select/list.tsx` | 252 | Parte interna de Multi Select |
| 512 | messages.ts | partes | parte | `components/motion/multi-select/messages.ts` | 19 | Parte interna de Multi Select |
| 513 | trigger.tsx | partes | parte | `components/motion/multi-select/trigger.tsx` | 275 | Parte interna de Multi Select |
| 514 | index.tsx | partes | parte | `components/motion/not-found/index.tsx` | 15 | Parte interna de compartilhado |
| 515 | shared.tsx | partes | parte | `components/motion/not-found/shared.tsx` | 121 | Parte interna de compartilhado |
| 516 | sortable-stack.tsx | partes | parte | `components/motion/sortable-stack.tsx` | 24 | Parte interna de compartilhado |
| 517 | constants.ts | partes | parte | `components/motion/swap/constants.ts` | 3 | Parte interna de Multi-chain Swap |
| 518 | controls.tsx | partes | parte | `components/motion/swap/controls.tsx` | 217 | Parte interna de Multi-chain Swap |
| 519 | data.ts | partes | parte | `components/motion/swap/data.ts` | 187 | Parte interna de Multi-chain Swap |
| 520 | field.tsx | partes | parte | `components/motion/swap/field.tsx` | 122 | Parte interna de Multi-chain Swap |
| 521 | messages.ts | partes | parte | `components/motion/swap/messages.ts` | 34 | Parte interna de Multi-chain Swap |
| 522 | quote-row.tsx | partes | parte | `components/motion/swap/quote-row.tsx` | 52 | Parte interna de Multi-chain Swap |
| 523 | token-badges.tsx | partes | parte | `components/motion/swap/token-badges.tsx` | 82 | Parte interna de Multi-chain Swap |
| 524 | token-picker.tsx | partes | parte | `components/motion/swap/token-picker.tsx` | 230 | Parte interna de Multi-chain Swap |
| 525 | types.ts | partes | parte | `components/motion/swap/types.ts` | 34 | Parte interna de Multi-chain Swap |
| 526 | utils.ts | partes | parte | `components/motion/swap/utils.ts` | 29 | Parte interna de Multi-chain Swap |
| 527 | editable-cell.tsx | partes | parte | `components/motion/table/editable-cell.tsx` | 25 | Parte interna de Table – Data Table |
| 528 | messages.ts | partes | parte | `components/motion/table/messages.ts` | 25 | Parte interna de Table – Data Table |
| 529 | row-handle.tsx | partes | parte | `components/motion/table/row-handle.tsx` | 85 | Parte interna de Table – Data Table |
| 530 | skeleton-rows.tsx | partes | parte | `components/motion/table/skeleton-rows.tsx` | 40 | Parte interna de Table – Data Table |
| 531 | table-header.tsx | partes | parte | `components/motion/table/table-header.tsx` | 354 | Parte interna de Table – Data Table |
| 532 | table-menu.tsx | partes | parte | `components/motion/table/table-menu.tsx` | 130 | Parte interna de Table – Data Table |
| 533 | types.ts | partes | parte | `components/motion/table/types.ts` | 104 | Parte interna de Table – Data Table |
| 534 | use-column-reorder.ts | partes | parte | `components/motion/table/use-column-reorder.ts` | 106 | Parte interna de Table – Data Table |
| 535 | use-column-resize.ts | partes | parte | `components/motion/table/use-column-resize.ts` | 82 | Parte interna de Table – Data Table |
| 536 | use-column-sort.ts | partes | parte | `components/motion/table/use-column-sort.ts` | 65 | Parte interna de Table – Data Table |
| 537 | use-row-selection.ts | partes | parte | `components/motion/table/use-row-selection.ts` | 60 | Parte interna de Table – Data Table |
| 538 | utils.ts | partes | parte | `components/motion/table/utils.ts` | 34 | Parte interna de Table – Data Table |
| 539 | grace.ts | partes | parte | `components/motion/tooltip/grace.ts` | 92 | Parte interna de Tooltip |
| 540 | positioner.tsx | partes | parte | `components/motion/tooltip/positioner.tsx` | 70 | Parte interna de Tooltip |
| 541 | use-position.ts | partes | parte | `components/motion/tooltip/use-position.ts` | 384 | Parte interna de Tooltip |
| 542 | account-avatar.tsx | partes | parte | `components/motion/wallet-card/account-avatar.tsx` | 21 | Parte interna de Wallet Card |
| 543 | account-switcher.tsx | partes | parte | `components/motion/wallet-card/account-switcher.tsx` | 206 | Parte interna de Wallet Card |
| 544 | actions.tsx | partes | parte | `components/motion/wallet-card/actions.tsx` | 65 | Parte interna de Wallet Card |
| 545 | balance-delta.tsx | partes | parte | `components/motion/wallet-card/balance-delta.tsx` | 73 | Parte interna de Wallet Card |
| 546 | constants.ts | partes | parte | `components/motion/wallet-card/constants.ts` | 20 | Parte interna de Wallet Card |
| 547 | copy-button.tsx | partes | parte | `components/motion/wallet-card/copy-button.tsx` | 68 | Parte interna de Wallet Card |
| 548 | messages.ts | partes | parte | `components/motion/wallet-card/messages.ts` | 21 | Parte interna de Wallet Card |
| 549 | search-bar.tsx | partes | parte | `components/motion/wallet-card/search-bar.tsx` | 204 | Parte interna de Wallet Card |
| 550 | types.ts | partes | parte | `components/motion/wallet-card/types.ts` | 54 | Parte interna de Wallet Card |
| 551 | utils.ts | partes | parte | `components/motion/wallet-card/utils.ts` | 10 | Parte interna de Wallet Card |

**Conferência com a v1:** 12 nomes não tinham entrada própria na v1 (focusable.ts, merge-refs.ts, model.ts, axis.tsx, legend.tsx, tooltip-content.tsx, use-points.ts, use-width.ts, messages.ts, agent-code.tsx, message-context.tsx, renderer.ts); 45 nomes estavam só dentro de entradas agrupadas da v1 (ex.: hooks `use-listbox/use-row-cursor/use-on-open`, `use-dismiss/use-modal-scope/layers`, `scale+path`). Todos os 405 arquivos de `components/{motion,agents,charts}` estão cobertos por algum item ou parte; 55 arquivos de `lib/` são infraestrutura do site e ficam fora da tabela.

## 3. Etapa 2 — filtros numerados

Aplicados em sequência a partir só de nome, descrição e tamanho (fecho de imports). “Independente” = quantos dos 355 itens passariam naquele filtro sozinho (julgamento meu, por lista).

| Filtro | Critério | Entram | Saem (sequencial) | Ficam | Passariam sozinhos |
|---|---|---:|---:|---:|---:|
| F1 | Resolve algo que as telas do app precisam (Hoje, Plano, Substituição, Chat/propostas, Progresso, Configurações, Adicionar alimento, Marmitas: semana/ficha/compras/estoque), ou é fundação reutilizável delas. | 355 | 233 | 122 | 122 |
| F2 | Não depende de hover, WebGL/shader nem som como mecanismo central. | 122 | 0 | 122 | 271 |
| F3 | Não é de outro domínio (cassino, cripto/finanças, 404, marketing/social/auth, ferramenta de dev, React Native). | 122 | 1 | 121 | 234 |
| F4 | Dá para portar para CSS/TS puro sem arrastar `motion` inteiro, OU o ganho justifica: falha se fecho >3000 linhas com necessidade < Alta, fecho >2000 com necessidade Baixa, dependência pesada (shiki/virtual) sem necessidade Alta, ou ganho cabe em peças menores. | 121 | 10 | 111 | 270 |
| F5 | Cabe na CSP e no offline: sem CDN/imagens remotas/injeção de <style> estrutural (os 3 shimmers com <style> ficam com correção de 2 linhas e são marcados). | 111 | 0 | 111 | 351 |
| F6 | Funciona em toque no iPhone (não é hover-first; não sequestra rolagem). | 111 | 0 | 111 | 335 |

Observação: F2, F5 e F6 removem 0 itens *depois* de F1 porque F1 já eliminou todos os itens hover/WebGL/som/remotos que não serviam às telas; o valor deles aparece na coluna “sozinhos” (ex.: F2 reprovaria 84 itens, F6 20).

### 3.1 Sobreviventes (111) com a justificativa de cada filtro

| Item | Necessidade (F1) | Nível | F2 | F3 | F4 | F5 | F6 |
|---|---|:--:|:--:|:--:|:--:|:--:|:--:|
| Animated Collapsible | Hoje/Plano/Chat: expandir refeição, opções, "mostrar mais" | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 377) | ok | ok |
| Sortable List | Plano/Marmitas: reordenar refeições, opções, passos | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 661) | ok | ok |
| Button – Button | Todas: feedback visual de pressão | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 1412) | ok | ok |
| Button – Stateful Button | Chat/Perfil: botão com estado enviando→ok/erro | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 1412) | ok | ok |
| Animated CTA Buttons – Hold Action Button | Hoje: "Comi"/adicionar rápido por segurar; excluir; confirmar substituição | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 812) | ok | ok |
| Animated CTA Buttons – Slide Action Button | Configurações: apagar dados; importar plano (confirmação rara) | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 812) | ok | ok |
| Expandable Control | Plano: chip de opção que revela ação | L | ok (sem hover/WebGL/som central) | ok | ok (fecho 276) | ok | ok |
| Adaptive Stepper | Adicionar alimento/Marmitas: quantidade e porções | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 997) | ok | ok |
| Tabs | Plano: seletor de dia; Progresso: período | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 1444) | ok | ok |
| Switch | Configurações: preferências (o DS não tem Switch) | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 702) | ok | ok |
| Input | Formulários (DS já tem Field) | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 336) | ok | ok |
| Checkbox | Checklists: marmitas, lista de compras, ficha de preparo | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 333) | ok | ok |
| Radio Group | Perfil/Config: escolhas únicas | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 340) | ok | ok |
| Bottom Sheet | Substituição e Adicionar alimento (DS já tem; referência de gesto) | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 881) | ok | ok |
| Animated Context Menu | Hoje: segurar item → Substituir/Editar/Excluir | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 1530) | ok | ok |
| Morphing Modal | Fluxos em etapas (wizard) numa mesma superfície | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 739) | ok | ok |
| Text Animation – Text Shimmer | Esqueleto/"pensando" textual | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 853) | ok* (<style> → CSS global) | ok |
| Number Animation – Digit Swap | Contadores de porção | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 524) | ok | ok |
| Number Animation – Number Ticker | Hoje: kcal/macros rolando ao adicionar | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 524) | ok | ok |
| Number Animation – Animated Number | Hoje: kcal restantes; resumos de Progresso | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 580) | ok | ok |
| Range Slider – Range Slider | Config/porção: ajuste por passos | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 1086) | ok | ok |
| Range Slider – Bubble Slider | Ajuste com valor sobre o dedo | L | ok (sem hover/WebGL/som central) | ok | ok (fecho 1115) | ok | ok |
| Range Slider – Ruler Slider | Entrada de peso em régua | L | ok (sem hover/WebGL/som central) | ok | ok (fecho 1113) | ok | ok |
| Wheel Picker | Peso/gramas/horário estilo iOS | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 1013) | ok | ok |
| Loader | Estados de carregamento (spinner/pontos) | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 809) | ok | ok |
| Line Chart | Progresso: peso + média móvel | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 2413) | ok | ok |
| Bar Chart | Progresso: kcal da semana, proteína | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 3709) | ok | ok |
| Sparkline | Mini-tendências em cards | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 1064) | ok | ok |
| Donut Chart | Distribuição P/C/G | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 861) | ok | ok |
| Composition Chart | Macros por dia (100%) | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 2829) | ok | ok |
| Heat Calendar | Constância (dias na meta) | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 2926) | ok | ok |
| Bookmark Button | Favoritar alimento | L | ok (sem hover/WebGL/som central) | ok | ok (fecho 1146) | ok | ok |
| Copy Button | Chat: botão Copiar | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 1162) | ok | ok |
| Text Morph | Botões: Comi→Registrado | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 334) | ok | ok |
| Add to Cart | Adicionar alimento: botão que vira stepper | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 1135) | ok | ok |
| Delete Button | Excluir com confirmação no lugar | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 1052) | ok | ok |
| Download Button | Exportar backup com progresso | L | ok (sem hover/WebGL/som central) | ok | ok (fecho 1322) | ok | ok |
| Send Button | Chat: enviar com estado | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 1223) | ok | ok |
| Message Status | Chat: enviando/enviada/falhou | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 617) | ok | ok |
| Status Icon | Salvo/salvando/erro; passos de importação | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 462) | ok | ok |
| Message Bubble | Chat: bolhas, mostrar mais | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 618) | ok | ok |
| Message | Chat: mensagens, grupo, digitando, entrada | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 3802) | ok | ok |
| Message Scroller | Chat: seguir saída, voltar ao fim | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 3068) | ok | ok |
| Prompt Input | Chat: campo fixo, enviar/parar | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 5676) | ok | ok |
| Todo List | Chat/Marmitas: passos e checklist com contagem | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 1260) | ok | ok |
| Approval Card | Chat: proposta com Aprovar/Rejeitar; wizard de perguntas | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 5321) | ok | ok |
| Streaming Response | Chat: ações ao fim da resposta | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 2937) | ok | ok |
| Tool Approval | Chat: consentimento para aplicar mudança | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 883) | ok | ok |
| Agent Activity | Chat: transparência do que o agente faz | L | ok (sem hover/WebGL/som central) | ok | ok (fecho 1185) | ok | ok |
| Agent Loading States – Reasoning Text | Chat: frases alternando | L | ok (sem hover/WebGL/som central) | ok | ok (fecho 1406) | ok* (<style> → CSS global) | ok |
| Agent Loading States – Thinking Shimmer | Chat: "Pensando…" | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 1406) | ok* (<style> → CSS global) | ok |
| Agent Loading States – Agent Progress | Chat: cronômetro de atividade | L | ok (sem hover/WebGL/som central) | ok | ok (fecho 1406) | ok | ok |
| Morphing Search – Chip Search | Adicionar alimento: busca com recentes | M | ok (sem hover/WebGL/som central) | ok | ok (fecho 1368) | ok | ok |
| Morphing Search – Morphing Search | Adicionar alimento: campo de busca | L | ok (sem hover/WebGL/som central) | ok | ok (fecho 1193) | ok | ok |
| Swipeable List | Hoje/Compras: deslizar para substituir/excluir/marcar | H | ok (sem hover/WebGL/som central) | ok | ok (fecho 865) | ok | ok |
| touch.ts | Base de long-press/arrasto/swipe no iOS | H | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| ease.ts | Tokens de movimento | H | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| utils.ts | cn() | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| scroll-lock.ts | Sheets: travar a página no iOS | H | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| presence-gate.tsx | Sheets com saída animada | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| layers.ts | Pilha de overlays | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| focusable.ts | Foco | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| merge-refs.ts | Refs | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| i18n.tsx | Textos (a trocar por constantes pt-BR) | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| command-search.ts | Busca de alimento sem acento | H | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| text-shimmer.ts | Shimmer do chat | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok* (<style> → CSS global) | ok |
| theme-css.ts | Referência de organização de tokens | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| use-controllable.ts | Componentes controlados do DS | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| use-copy.ts | Chat: Copiar | H | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| use-dismiss.ts | Sheets empilhados | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| use-focus-trap.ts | Sheets: foco | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| use-hover-capable.ts | Condicionar hover | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| use-listbox.ts | Lista de busca de alimentos | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| use-modal-scope.ts | Sheets empilhados | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| use-on-open.ts | Sessão ao abrir | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| use-row-cursor.ts | Cursor de lista | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| use-slider.ts | Sliders | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| use-touch-capable.ts | Detectar toque | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| scale.ts | Gráficos próprios em SVG | H | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| path.ts | Gráficos próprios em SVG | H | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| model.ts | Séries | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| axis.tsx | Eixos | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| data-table.tsx | A11y de gráficos | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| inspector.tsx | Toque para inspecionar | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| legend.tsx | Legendas | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| tooltip-content.tsx | Tooltips | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| use-inspection.ts | Inspeção | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| use-points.ts | Pontos animados | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| use-width.ts | Medir largura | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| messages.ts | Textos | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| clip-resize-frame.tsx | Cards de proposta que mudam de altura | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| icon-swap.tsx | Copiar→check, Comi→check | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| agent-disclosure.tsx | Disclosure de todo-list | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| message-context.tsx | Lado da mensagem | L | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| Segurar para confirmar (preenchimento) | Padrão usado nas telas de Hoje/Plano/Chat/Progresso | H | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| Deslizar para confirmar | Padrão usado nas telas de Hoje/Plano/Chat/Progresso | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| Long-press 520 ms com tolerância 10 px | Padrão usado nas telas de Hoje/Plano/Chat/Progresso | H | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| Feedback de pressão (scale .97) | Padrão usado nas telas de Hoje/Plano/Chat/Progresso | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| Indicador deslizante compartilhado | Padrão usado nas telas de Hoje/Plano/Chat/Progresso | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| Pílula que mede a face e anima a largura | Padrão usado nas telas de Hoje/Plano/Chat/Progresso | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| Crossfade com blur em troca de rótulo/ícone | Padrão usado nas telas de Hoje/Plano/Chat/Progresso | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| Sheet com alça, snap e fling | Padrão usado nas telas de Hoje/Plano/Chat/Progresso | H | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| Scroll lock fixed (iOS) | Padrão usado nas telas de Hoje/Plano/Chat/Progresso | H | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| Inert na saída de overlays | Padrão usado nas telas de Hoje/Plano/Chat/Progresso | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| Reordenar com desfazer e aria-live | Padrão usado nas telas de Hoje/Plano/Chat/Progresso | H | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| Deslizar para revelar ações | Padrão usado nas telas de Hoje/Plano/Chat/Progresso | H | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| Seguir a saída em streaming | Padrão usado nas telas de Hoje/Plano/Chat/Progresso | H | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| Gráfico acessível por inspetor invisível | Padrão usado nas telas de Hoje/Plano/Chat/Progresso | H | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| Contagem e rolagem de números | Padrão usado nas telas de Hoje/Plano/Chat/Progresso | H | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| Altura medida com ResizeObserver | Padrão usado nas telas de Hoje/Plano/Chat/Progresso | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |
| Estado de status por máquina (idle→loading→ok/erro) | Padrão usado nas telas de Hoje/Plano/Chat/Progresso | M | ok (sem hover/WebGL/som central) | ok | ok (fecho n/a) | ok | ok |

### 3.2 Descartados (244) com o motivo (para você discordar)

Por filtro: F1: 233, F3: 1, F4: 10. Agrupados por tipo para caber; os descartados por F1 estão por nome logo abaixo.


**Removidos em F3:**

- File Diff — F3: ferramenta de desenvolvimento (diff de código)

**Removidos em F4:**

- Date Range Picker — F4: Fecho de 4654 linhas para necessidade M
- Combobox — F4: Fecho de 2394 linhas com floating-ui; o ganho cabe em peças menores (hooks, presets, lógica de fila/timer)
- Multi Select — F4: Fecho de 1859 linhas com floating-ui; o ganho cabe em peças menores (hooks, presets, lógica de fila/timer)
- Animated Toast Stack — F4: Fecho de 3720 linhas para necessidade M
- Table – Data Table — F4: Fecho de 2.250 linhas + @tanstack/react-virtual; estoque/compras têm poucas linhas, lista simples basta
- Table – Editable Table — F4: Fecho de 2.250 linhas + @tanstack/react-virtual; estoque/compras têm poucas linhas, lista simples basta
- Status Bar — F4: Fecho de 2681 linhas para necessidade baixa
- Price Target Fan — F4: Fecho de 3200 linhas para necessidade L
- Availability Scheduler — F4: Fecho de 5431 linhas para necessidade M
- File Upload – Upload Queue — F4: Fecho de 4218 linhas para necessidade M

**Removidos em F1** (ordem do catálogo):

| Item | Tipo | Motivo |
|---|---|---|
| Bookshelf | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Dropdown Menu | componente | F1: Menu "⋯" melhor como BottomSheet no iPhone |
| Before After Slider | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Timeline | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Animated Alert | componente | F1: O DS já tem Notice |
| Aspect Ratio | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Arc Picker | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Image Viewer – Morphing | variante | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Card | componente | F1: O DS já tem Card |
| Color Picker | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Animated Color Selector | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Animated Pagination | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Animated Avatar Group | componente | F1 (e F2/F6): depende de hover |
| Animated Breadcrumb | componente | F1 (e F2/F6): depende de hover |
| Tilt Card | componente | F1 (e F2/F6): depende de hover |
| Button – Metallic Button | variante | F1: nenhuma tela do app precisa disso (A neutral button surface framed by a pronounced chrome rim with a stra) |
| Button – Magnetic Button | variante | F1 (e F2/F6): depende de hover |
| Animated CTA Buttons – Expanding Arrow Button | variante | F1 (e F2/F6): depende de hover |
| Marquee | componente | F1 (e F2/F6): depende de hover |
| Select – Select | variante | F1: O DS já tem Select e o <select> nativo do iOS é melhor |
| Select – Morph Select | variante | F1: Variante decorativa de Select |
| Pull to Refresh | componente | F1: App 100% offline: nada a atualizar; conflita com overscroll-behavior:none |
| Shared Layout Background | componente | F1 (e F2/F6): depende de hover |
| Bounce Sidebar | componente | F1 (e F3): ferramenta de dev/LLM/workspace sem tela no app |
| Animated Sidebar | componente | F1 (e F3): ferramenta de dev/LLM/workspace sem tela no app |
| File Tree | componente | F1 (e F3): ferramenta de dev/LLM/workspace sem tela no app |
| Preview Rail | componente | F1 (e F2/F6): depende de hover |
| Dock | componente | F1 (e F2/F6): depende de hover |
| Tooltip | componente | F1 (e F2/F6): depende de hover |
| Popover – Gooey Popover | variante | F1 (e F2/F6): depende de hover |
| Popover – Morph Popover | variante | F1: Sem popovers nas telas |
| Center Morph Modal | componente | F1: Sem modal central |
| Text Animation – Text Scramble | variante | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Text Animation – Dia Text Animation | variante | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Text Animation – Text Reveal | variante | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Text Animation – Text Cascade | variante | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Animated Badge | componente | F1: DS já tem Chip |
| Action Swap – Cascade | variante | F1: Redundante com TextMorph/troca simples de rótulo |
| Action Swap – Blur | variante | F1: Redundante |
| Action Swap – Roll | variante | F1: Redundante |
| Theme Toggle | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Wave Reveal | componente | F1 (e F2): WebGL/canvas decorativo |
| QR Code | componente | F1 (e F2): WebGL/canvas decorativo |
| Bouncy Accordion | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Drawer | componente | F1: Padrão do app é sheet inferior |
| Scroll Animation – Smooth Scroll | variante | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Scroll Animation – Scroll Progress | variante | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Scroll Animation – Parallax | variante | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Scroll Animation – Scroll To | variante | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Scroll Animation – Scroll Reveal | variante | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Range Slider – Inline Slider | variante | F1: nenhuma tela do app precisa disso (An inset fill and inline label and value.) |
| Range Slider – Fluid Slider | variante | F1: nenhuma tela do app precisa disso (No thumb.) |
| Range Slider – Wave Slider | variante | F1: nenhuma tela do app precisa disso (Equalizer bars peak around the handle and drop back once it passes, so) |
| Table – Async Table | variante | F1 (e F3): ferramenta de dev/LLM/workspace sem tela no app |
| Shader Background | componente | F1 (e F2): WebGL/canvas decorativo |
| Cylinder Carousel | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Sankey Chart | componente | F1: nenhuma tela do app precisa disso (Weighted flows between stages that draw in and morph with your data.) |
| Treemap | componente | F1: nenhuma tela do app precisa disso (Proportional tiles that morph with your data, with value and share too) |
| Candlestick Chart | componente | F1 (e F3): domínio financeiro/cripto/esporte |
| Volume Profile | componente | F1 (e F3): domínio financeiro/cripto/esporte |
| Funnel Chart | componente | F1 (e F3): domínio financeiro/cripto/esporte |
| Liquidity Heatmap | componente | F1 (e F3): domínio financeiro/cripto/esporte |
| Bump Chart | componente | F1: nenhuma tela do app precisa disso (Animated rankings with curved paths, interactive rank dots, and toolti) |
| Order Book | componente | F1 (e F3): domínio financeiro/cripto/esporte |
| Returns Calendar | componente | F1 (e F3): domínio financeiro/cripto/esporte |
| Crash – Plane | variante | F1 (e F3): jogo de cassino |
| Crash – Balloon | variante | F1 (e F3): jogo de cassino |
| Crash – Tower | variante | F1 (e F3): jogo de cassino |
| Mines | componente | F1 (e F3): jogo de cassino |
| Plinko | componente | F1 (e F3): jogo de cassino |
| Slide | componente | F1 (e F3): jogo de cassino |
| Like Button | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Upvote Button | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Follow Button | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Star Rating | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Refresh Button | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Notification Bell | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Reaction Picker | componente | F1 (e F2/F6): depende de hover |
| Share Button | componente | F1 (e F2/F6): depende de hover |
| Mute Toggle | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Lock Toggle | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Poll Vote | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Confetti | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Click Burst | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Voice Orb | componente | F1 (e F2): WebGL/canvas decorativo |
| Voice Note | componente | F1 (e F3): ferramenta de dev/LLM/workspace sem tela no app |
| Context Meter | componente | F1 (e F3): ferramenta de dev/LLM/workspace sem tela no app |
| Code Block | componente | F1 (e F3): ferramenta de dev/LLM/workspace sem tela no app |
| Tool Result | componente | F1 (e F3): ferramenta de dev/LLM/workspace sem tela no app |
| Image Generation | componente | F1 (e F2): WebGL/canvas decorativo |
| Citations | componente | F1 (e F3): ferramenta de dev/LLM/workspace sem tela no app |
| AI Sidebar | componente | F1 (e F3): ferramenta de dev/LLM/workspace sem tela no app |
| Chat App | componente | F1 (e F3): ferramenta de dev/LLM/workspace sem tela no app |
| Infinite Masonry | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Notification Stack | componente | F1 (e F2/F6): depende de hover |
| Project Folder | componente | F1 (e F2/F6): depende de hover |
| Card Folder | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Fixtures – Knockout Wheel | variante | F1 (e F3): domínio financeiro/cripto/esporte + imagens remotas (F5) |
| Fixtures – Knockout Bracket | variante | F1 (e F3): domínio financeiro/cripto/esporte + imagens remotas (F5) |
| Multi-chain Swap | componente | F1 (e F3): domínio financeiro/cripto/esporte |
| Dynamic Island | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Command Palette | componente | F1 (e F3): ferramenta de dev/LLM/workspace sem tela no app |
| Expandable Action Bar | componente | F1 (e F2/F6): depende de hover |
| Overflow Actions | componente | F1: nenhuma tela do app precisa disso (Connected pill rail for primary actions that springs open to reveal ex) |
| Expandable Tabs | componente | F1: Não é navegação de rota; DS tem NavBar |
| Morphing Tabs | componente | F1: nenhuma tela do app precisa disso (Reorderable tabs whose selected item grows into a white content surfac) |
| File Upload – Attachment Upload | variante | F1: nenhuma tela do app precisa disso (A mixed attachment workspace with a dropzone, staggered file and image) |
| Prediction Market – Market Cards | variante | F1 (e F3): domínio financeiro/cripto/esporte |
| Prediction Market – Trade Ticket | variante | F1 (e F3): domínio financeiro/cripto/esporte |
| Wallet Card | componente | F1 (e F3): domínio financeiro/cripto/esporte + imagens remotas (F5) |
| OTP Input | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Sign Up Form | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| Card Dealer | componente | F1 (e F3): jogo de cassino |
| Bloom Menu | componente | F1: nenhuma tela do app precisa disso (A button that morphs open into a menu and blooms iris-out from the cen) |
| Feedback Widget | componente | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| 404 / Not Found – Glitch | variante | F1 (e F3): página 404 |
| 404 / Not Found – Magnetic | variante | F1 (e F3): página 404 |
| 404 / Not Found – Spotlight | variante | F1 (e F3): página 404 |
| 404 / Not Found – Stacked | variante | F1 (e F3): página 404 |
| 404 / Not Found – Terminal | variante | F1 (e F3): página 404 |
| Sound Kit | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Tap Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Press Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Type Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Select Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Toggle Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Open Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Close Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Navigate Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Success Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Error Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Warning Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Notify Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Copy Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Delete Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Drop Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Tick Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Bell Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Bubble Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Burst Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Buzz Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Camera Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Check Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Chime Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Coin Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Collapse Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Connect Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Disconnect Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Dismiss Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Dock Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Expand Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Heart Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Lift Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Lock Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Ping Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Pop Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Receive Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Refresh Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Reveal Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Send Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Shutter Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Snap Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Star Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Swipe Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Switch Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Timer Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Trash Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Unlock Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| Whisper Sound | som | F1: som não é necessidade das telas; some com o botão de silêncio do iPhone (WebKit, não testado) e precisa de gesto |
| [RN] button | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] expandable-control | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] menu | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] card | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] input | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] otp-input | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] keypad | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] slide-button | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] select | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] multi-select | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] color-picker | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] checkbox | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] radio | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] range-slider | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] switch | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] bouncy-accordion | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] tabs | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] swipeable-list | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] number | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] text-animation | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] alert | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] animated-badge | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] loader | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] morphing-modal | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] toast | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] message | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] message-bubble | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] message-scroller | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] prompt-input | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] streaming-response | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] loading-states | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] agent-activity | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] todo-list | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] tool-approval | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] approval-card | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] tool-result | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] citations | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] code-block | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] file-diff | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] image-generation | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| [RN] voice-orb | RN | F1: React Native (Reanimated/Skia) não roda no PWA web; só referência de design |
| color.ts | utilitário | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| sound.tsx | utilitário | F1 (e F2): som |
| audio-context.ts | utilitário | F1 (e F2): som |
| tick-sound.ts | utilitário | F1 (e F2): som |
| game-sounds.ts | utilitário | F1 (e F3): jogo de cassino |
| book-sounds.ts | utilitário | F1 (e F2): som |
| engine.ts | utilitário | F1 (e F2): som |
| use-hover-gesture.ts | hook | F1: nenhuma tela do app precisa disso (Pareia enter/leave por ponteiro) |
| use-status-open.ts | hook | F1: nenhuma tela do app precisa disso (Estado de abertura por status) |
| use-tap-gesture.ts | hook | F1: nenhuma tela do app precisa disso (Registra pointerType do clique) |
| use-favicon.ts | hook | F1 (e F3): marketing/social/auth/decorativo; sem tela do app que use |
| agent-code.tsx | interno | F1 (e F3): ferramenta de dev/LLM/workspace sem tela no app |
| renderer.ts | interno | F1 (e F2): WebGL/canvas decorativo |
| magnetic.tsx | interno | F1 (e F2/F6): depende de hover |
| liquid.tsx | interno | F1 (e F2/F6): depende de hover |
| tooltip-surface.tsx | interno | F1: nenhuma tela do app precisa disso (Superfície do tooltip) |
| popover-position.ts | interno | F1: nenhuma tela do app precisa disso (Posicionamento flutuante (floating-ui)) |
| menu-item-highlight.tsx | interno | F1: nenhuma tela do app precisa disso (Realce deslizante de item de menu) |
| use-menu-navigation.ts | hook | F1: nenhuma tela do app precisa disso (Navegação por teclado de menus) |
| game-parts.tsx | interno | F1 (e F3): jogo de cassino |
| Confetti imperativo em canvas | padrão | F1: padrão sem uso nas telas (sons/confetti/efeitos de hover) |
| Sons sintetizados Web Audio | padrão | F1 (e F2): som |
| Efeitos de hover (magnético, tilt, goo, spotlight) | padrão | F1 (e F2/F6): depende de hover |

## 4. Etapa 3 — fichas dos sobreviventes e variação v1 → v2

Nota v2 = mesma régua e fórmula (0,40U+0,25C+0,20F+0,15R). `L1` = li o arquivo principal inteiro nesta passada ou na v1 (comprovado nas fichas); `L2` = leitura parcial + varredura; `L3` = só varredura.

### 4.1 Tabela v1 → v2 (ordenada por nota v2)

| Item | Evid. v1 | Evid. v2 | Nota v1 | Nota v2 | Δ | Faixa v1→v2 | U | C | F | R |
|---|:--:|:--:|---:|---:|---:|:--:|--:|--:|--:|--:|
| touch.ts | L1 | L1 | 8.9 | **8.9** | +0.0 | A→A | 9 | 9 | 8.5 | 9 |
| path.ts (v1 agrupado) | L1 | L1 | 8.6 | **8.6** | +0.0 | A→A | 8 | 9 | 9 | 9 |
| scale.ts (v1 agrupado) | L1 | L1 | 8.6 | **8.6** | +0.0 | A→A | 8 | 9 | 9 | 9 |
| scroll-lock.ts | L1 | L1 | 8.6 | **8.6** | +0.0 | A→A | 8 | 9 | 9 | 9 |
| use-copy.ts | L1 | L1 | 8.6 | **8.6** | +0.0 | A→A | 8 | 9 | 9 | 9 |
| ease.ts | L1 | L1 | 8.4 | **8.4** | +0.0 | A→A | 8 | 9 | 8 | 9 |
| Number Animation – Animated Number | L1 | L1 | 7.8 | **7.8** | +0.0 | B→B | 7 | 8 | 9 | 8 |
| use-controllable.ts | L1 | L1 | 7.8 | **7.8** | +0.0 | B→B | 6 | 9 | 9 | 9 |
| command-search.ts | L2 | L1 | 7.7 | **7.7** | +0.0 | B→B | 6 | 9 | 8.5 | 9 |
| Message | L1 | L1 | 7.6 | **7.6** | +0.0 | B→B | 9 | 6.5 | 6 | 8 |
| Animated CTA Buttons – Hold Action Button | L1 | L1 | 7.5 | **7.5** | +0.0 | B→B | 8 | 7.5 | 7 | 7 |
| data-table.tsx (v1 agrupado) | L1 | L1 | 7.1 | **7.4** | +0.3 | B→B | 5.5 | 9 | 8 | 9 |
| model.ts | — | L1 | — | **7.4** | — | —→B | 5 | 9 | 9 | 9 |
| use-hover-capable.ts (v1 agrupado) | L1 | L1 | 7.4 | **7.4** | +0.0 | B→B | 5 | 9 | 9 | 9 |
| Message Bubble | L2 | L1 | 7.5 | **7.3** | -0.2 | B→B | 8 | 6.5 | 6.5 | 8 |
| Message Scroller | L1 | L2 | 7.2 | **7.2** | +0.0 | B→B | 9 | 6 | 5 | 7 |
| Sortable List | L1 | L1 | 7.2 | **7.2** | +0.0 | B→B | 8 | 6.5 | 6.5 | 7 |
| Approval Card (v1 agrupado) | L2 | L2 | 7.1 | **7.1** | +0.0 | B→B | 9 | 6 | 4.5 | 7 |
| Copy Button | L2 | L1 | 7.4 | **7.1** | -0.3 | B→B | 7.5 | 6.5 | 7 | 7 |
| Line Chart | L2 | L2 | 7.4 | **7.1** | -0.3 | B→B | 9 | 6.5 | 4.5 | 6.5 |
| Swipeable List | L1 | L1 | 7.1 | **7.1** | +0.0 | B→B | 8 | 6 | 6.5 | 7 |
| Number Animation – Digit Swap | L2 | L1 | 6.2 | **7.0** | +0.8 | C→B | 6 | 7.5 | 8 | 7.5 |
| icon-swap.tsx | L1 | L1 | 7.0 | **7.0** | +0.0 | B→B | 5.5 | 7 | 9 | 8 |
| use-inspection.ts (v1 agrupado) | L1 | L1 | 7.1 | **7.0** | -0.1 | B→B | 4.5 | 9 | 8 | 9 |
| use-width.ts | — | L1 | — | **7.0** | — | —→B | 4 | 9 | 9 | 9 |
| Checkbox | L2 | L1 | 6.7 | **6.9** | +0.2 | B→B | 7 | 5.5 | 7.5 | 8 |
| inspector.tsx (v1 agrupado) | L1 | L1 | 7.1 | **6.9** | -0.2 | B→B | 6 | 8 | 6.5 | 8 |
| Add to Cart | L1 | L1 | 6.8 | **6.8** | +0.0 | B→B | 7.5 | 6 | 6 | 7 |
| Sparkline | L2 | L2 | 7.0 | **6.8** | -0.2 | B→B | 6.5 | 7 | 6.5 | 7.5 |
| agent-disclosure.tsx | L3 | L1 | 5.3 | **6.8** | +1.5 | C→B | 5 | 8 | 8 | 8 |
| presence-gate.tsx | L1 | L1 | 6.8 | **6.8** | +0.0 | B→B | 5 | 8 | 8 | 8 |
| Agent Loading States – Thinking Shimmer | L1 | L1 | 6.9 | **6.7** | -0.2 | B→B | 6.5 | 5 | 8 | 8 |
| Switch | L1 | L1 | 6.7 | **6.7** | +0.0 | B→B | 6 | 6 | 8 | 8 |
| use-focus-trap.ts | L3 | L1 | 6.8 | **6.7** | -0.1 | B→B | 5 | 8 | 7.5 | 8 |
| Animated Collapsible | L2 | L1 | 7.3 | **6.6** | -0.7 | B→B | 7 | 6.5 | 6 | 6.5 |
| focusable.ts | — | L1 | — | **6.6** | — | —→B | 3 | 9 | 9 | 9 |
| use-touch-capable.ts (v1 agrupado) | L1 | L1 | 7.4 | **6.6** | -0.8 | B→B | 3 | 9 | 9 | 9 |
| use-listbox.ts (v1 agrupado) | L2 | L1 | 6.6 | **6.5** | -0.1 | B→B | 4 | 9 | 7 | 8.5 |
| Bar Chart | L2 | L2 | 6.7 | **6.4** | -0.3 | B→C | 8 | 6 | 4 | 6 |
| Donut Chart | L2 | L2 | 6.8 | **6.4** | -0.4 | B→C | 6.5 | 6 | 6 | 7 |
| Text Animation – Text Shimmer | L1 | L1 | 6.4 | **6.4** | +0.0 | C→C | 6 | 5 | 7.5 | 8 |
| use-on-open.ts (v1 agrupado) | L2 | L1 | 6.6 | **6.4** | -0.2 | B→C | 2.5 | 9 | 9 | 9 |
| use-points.ts | — | L1 | — | **6.4** | — | —→C | 4.5 | 8 | 7.5 | 7 |
| use-row-cursor.ts (v1 agrupado) | L2 | L1 | 6.6 | **6.4** | -0.2 | B→C | 3 | 9 | 8 | 9 |
| use-slider.ts | L2 | L1 | 6.6 | **6.4** | -0.2 | B→C | 5 | 8 | 6.5 | 7.5 |
| Morphing Modal | L3 | L1 | 4.1 | **6.3** | +2.2 | D→C | 6 | 6.5 | 6.5 | 6.5 |
| clip-resize-frame.tsx | L2 | L1 | 6.4 | **6.3** | -0.1 | C→C | 5.5 | 7 | 6.5 | 7 |
| Animated CTA Buttons – Slide Action Button | L1 | L1 | 6.2 | **6.2** | +0.0 | C→C | 4 | 8 | 7 | 8 |
| Button – Button | L2 | L1 | 6.4 | **6.2** | -0.2 | C→C | 4 | 7 | 8 | 8 |
| Input | L2 | L1 | 6.6 | **6.2** | -0.4 | B→C | 4.5 | 7 | 7 | 8 |
| Number Animation – Number Ticker | L2 | L1 | 6.5 | **6.2** | -0.3 | B→C | 5.5 | 6.5 | 7 | 6.5 |
| Tabs | L2 | L2 | 6.2 | **6.2** | +0.0 | C→C | 6 | 7 | 5 | 7 |
| merge-refs.ts | — | L1 | — | **6.2** | — | —→C | 1.5 | 9 | 10 | 9 |
| message-context.tsx | — | L1 | — | **6.2** | — | —→C | 2 | 9 | 9 | 9 |
| messages.ts | — | L3 | — | **6.2** | — | —→C | 2 | 9 | 9 | 9 |
| text-shimmer.ts | L1 | L1 | 6.1 | **6.1** | +0.0 | C→C | 5 | 5 | 8 | 8 |
| axis.tsx | — | L3 | — | **6.0** | — | —→C | 5 | 7 | 6 | 7 |
| layers.ts (v1 agrupado) | L3 | L1 | 6.0 | **6.0** | +0.0 | C→C | 3.5 | 8 | 7 | 8 |
| use-dismiss.ts (v1 agrupado) | L3 | L1 | 6.0 | **6.0** | +0.0 | C→C | 3.5 | 8 | 7 | 8 |
| Bottom Sheet | L1 | L1 | 5.9 | **5.9** | +0.0 | C→C | 6 | 5.5 | 6 | 6 |
| Delete Button | L2 | L2 | 6.4 | **5.9** | -0.5 | C→C | 5.5 | 6 | 6 | 6.5 |
| Status Icon | L2 | L1 | 7.0 | **5.9** | -1.1 | B→C | 6 | 6.5 | 5 | 6 |
| Streaming Response (v1 agrupado) | L2 | L2 | 6.1 | **5.9** | -0.2 | C→C | 5.5 | 6.5 | 5 | 7 |
| Radio Group | L3 | L1 | 5.9 | **5.8** | -0.1 | C→C | 4 | 6 | 7.5 | 8 |
| utils.ts (v1 agrupado) | L1 | L1 | 5.8 | **5.8** | +0.0 | C→C | 3 | 8 | 9 | 5 |
| use-modal-scope.ts (v1 agrupado) | L3 | L1 | 6.0 | **5.7** | -0.3 | C→C | 3 | 8 | 7 | 7.5 |
| Adaptive Stepper | L2 | L1 | 7.2 | **5.6** | -1.6 | B→C | 7 | 5 | 4 | 5 |
| Range Slider – Range Slider | L2 | L2 | 5.6 | **5.6** | +0.0 | C→C | 4.5 | 6 | 6.5 | 6.5 |
| legend.tsx | — | L3 | — | **5.6** | — | —→C | 4 | 7 | 6 | 7 |
| Composition Chart | L2 | L2 | 5.7 | **5.5** | -0.2 | C→C | 5.5 | 6 | 4.5 | 6 |
| Loader | L2 | L2 | 5.8 | **5.5** | -0.3 | C→C | 3.5 | 7 | 6.5 | 7 |
| Prompt Input | L2 | L2 | 5.9 | **5.5** | -0.4 | C→C | 7.5 | 4 | 3.5 | 5.5 |
| Wheel Picker | L2 | L2 | 6.1 | **5.5** | -0.6 | C→C | 5.5 | 6 | 5 | 5.5 |
| Animated Context Menu | L1 | L2 | 5.4 | **5.4** | +0.0 | C→C | 5 | 6 | 5 | 6 |
| Message Status | L2 | L1 | 6.1 | **5.4** | -0.7 | C→C | 4 | 6.5 | 5.5 | 7 |
| Todo List | L2 | L1 | 6.0 | **5.4** | -0.6 | C→C | 4.5 | 6 | 5 | 7 |
| i18n.tsx (v1 agrupado) | L2 | L1 | 5.6 | **5.4** | -0.2 | C→C | 2.5 | 8 | 6 | 8 |
| Heat Calendar | L2 | L2 | 5.5 | **5.3** | -0.2 | C→C | 5.5 | 5.5 | 4 | 6 |
| Agent Activity | L2 | L2 | 5.8 | **5.2** | -0.6 | C→C | 3.5 | 6.5 | 5.5 | 7 |
| Tool Approval (v1 agrupado) | L2 | L2 | 5.2 | **5.2** | +0.0 | C→C | 5 | 5.5 | 5.5 | 5 |
| tooltip-content.tsx | — | L3 | — | **5.1** | — | —→C | 3 | 6.5 | 6 | 7 |
| Bookmark Button | L3 | L2 | 5.3 | **5.0** | -0.3 | C→C | 2.5 | 6 | 7 | 7 |
| theme-css.ts | L2 | L1 | 5.2 | **5.0** | -0.2 | C→C | 2.5 | 7 | 6 | 7 |
| Button – Stateful Button | L2 | L1 | 6.0 | **4.9** | -1.1 | C→D | 4.5 | 5.5 | 4.5 | 5.5 |
| Download Button | L3 | L2 | 5.1 | **4.8** | -0.3 | C→D | 2.5 | 6 | 6.5 | 6.5 |
| Range Slider – Bubble Slider | L3 | L2 | 4.8 | **4.8** | +0.0 | D→D | 3 | 6 | 6 | 6 |
| Range Slider – Ruler Slider | L3 | L2 | 5.2 | **4.8** | -0.4 | C→D | 3.5 | 5.5 | 5.5 | 6 |
| Agent Loading States – Reasoning Text | L1 | L2 | 5.0 | **4.7** | -0.3 | C→D | 3.5 | 5 | 6 | 5.5 |
| Text Morph | L2 | L1 | 6.3 | **4.7** | -1.6 | C→D | 4 | 6 | 4 | 5.5 |
| Agent Loading States – Agent Progress | L2 | L1 | 5.7 | **4.6** | -1.1 | C→D | 3 | 5 | 7 | 5 |
| Morphing Search – Chip Search (v1 agrupado) | L3 | L2 | 4.4 | **4.5** | +0.1 | D→D | 4 | 5 | 4.5 | 5 |
| Expandable Control (v1 agrupado) | L2 | L1 | 5.4 | **4.1** | -1.3 | C→D | 2.5 | 5.5 | 5 | 4.5 |
| Morphing Search – Morphing Search | L3 | L2 | 4.0 | **3.9** | -0.1 | D→D | 3 | 4.5 | 4.5 | 4.5 |
| Send Button | L2 | L1 | 5.6 | **3.9** | -1.7 | C→D | 3 | 5 | 4 | 4 |

### 4.2 Mudanças de 1 ponto ou mais e mudanças de faixa

- **Send Button**: 5.6 → 3.9 (-1.7), faixa C→D. Por quê: Lido inteiro. É uma linha do tempo de DEMONSTRAÇÃO: `SENDING_MS=1000` e `SENT_MS=1800` fazem o botão ficar não-reenviável por ≈2,8 s (phase≠idle ignora cliques); avião com rastro, três pontos pulando e loop de retorno.
- **Adaptive Stepper**: 7.2 → 5.6 (-1.6), faixa B→C. Por quê: Lido inteiro (+ liquid.tsx). Pegada fixa 216×48 px: os botões − e + deslizam e SOMEM nos limites (min/max) por um filtro SVG “goo” (feGaussianBlur+feColorMatrix) com animação JS por frame (rAF + cubic-bezier [.22,1.3,.71,1], 600 ms, com overshoot); no mínimo o − fica oculto (tabIndex -1), então não há “zerar” pelo botão. Lógica boa: nextStep/clamp com correção de ponto flutuante, input hidden com name, <output aria-live>, fieldset/legend.
- **Text Morph**: 6.3 → 4.7 (-1.6), faixa C→D. Por quê: Lido inteiro. LCS (Uint16Array) para parear letras, âncoras por vizinho, leituras de getBoundingClientRect/getComputedStyle a cada mudança, molas por letra (damping 22 = overshoot); 189 linhas de lógica.
- **Expandable Control**: 5.4 → 4.1 (-1.3), faixa C→D. Por quê: Lido inteiro. ExpandableChip: chip + botão de ação que abre de w-0 para w-8 via layout; mola CONTINUITY (stiffness 220, damping 17 = visível overshoot, ≈600 ms); ação desabilitada quando fechado; foco volta ao chip.
- **Button – Stateful Button**: 6.0 → 4.9 (-1.1), faixa C→D. Por quê: Lido inteiro. Estado idle/loading/success/error com troca de ícone animando `width` (propriedade de layout), texto em cascata por letra com blur(6px) e largura medida por offsetWidth; `aria-live` DENTRO do botão. Desabilita no loading.
- **Status Icon**: 7.0 → 5.9 (-1.1), faixa B→C. Por quê: Lido inteiro. Arco que gira por `useAnimationFrame` (loop rAF permanente por instância mesmo ocioso), respira em 1,4 s infinito, coast com momento, fecha em anel e preenche (emerald/amber/rose fixos) com marca branca; role=img com aria-label.
- **Agent Loading States – Agent Progress**: 5.7 → 4.6 (-1.1), faixa C→D. Por quê: Lido inteiro. Grade 3×3 de pontos em loop infinito + cronômetro por setInterval de 100 ms (10 re-renders/s) mostrando décimos de segundo.
- **agent-disclosure.tsx**: 5.3 → 6.8 (+1.5), faixa C→B. Por quê: Lido inteiro: abre/fecha por clip-path+opacity+y (220/140 ms), sem animar height; altura 0 só após a saída; inert quando fechado.
- **Morphing Modal**: 4.1 → 6.3 (+2.2), faixa D→C. Por quê: Lido inteiro. Painel único em portal com `viewId`: troca de views por AnimatePresence popLayout (blur 4 px, 160–240 ms), altura do painel por `layout`; foco trap, Esc, nome do diálogo pelo 1º heading, foco vai ao 1º controle da nova view, view antiga `inert`; usa useScrollLock(open) SEM fixed.

Mudanças de faixa com |Δ| < 1: Input B→C (6.6→6.2); Number Animation – Digit Swap C→B (6.2→7.0); Number Animation – Number Ticker B→C (6.5→6.2); Range Slider – Ruler Slider C→D (5.2→4.8); Bar Chart B→C (6.7→6.4); Donut Chart B→C (6.8→6.4); Download Button C→D (5.1→4.8); Agent Loading States – Reasoning Text C→D (5.0→4.7); use-on-open.ts B→C (6.6→6.4); use-row-cursor.ts B→C (6.6→6.4); use-slider.ts B→C (6.6→6.4).

### 4.3 Sobreviventes que ainda não foram lidos por inteiro

Tabs (L2), Animated Context Menu (L2), Range Slider – Range Slider (L2), Range Slider – Bubble Slider (L2), Range Slider – Ruler Slider (L2), Wheel Picker (L2), Loader (L2), Line Chart (L2), Bar Chart (L2), Sparkline (L2), Donut Chart (L2), Composition Chart (L2), Heat Calendar (L2), Bookmark Button (L2), Delete Button (L2), Download Button (L2), Message Scroller (L2), Prompt Input (L2), Approval Card (L2), Streaming Response (L2), Tool Approval (L2), Agent Activity (L2), Agent Loading States – Reasoning Text (L2), Morphing Search – Chip Search (L2), Morphing Search – Morphing Search (L2), axis.tsx (L3), legend.tsx (L3), tooltip-content.tsx (L3), messages.ts (L3).

### 4.4 Fichas

**touch.ts** — v2 8.9 (A) · v1 8.9 · evidência L1 · U9 C9 F8.5 R9
- Comportamento real/armadilhas: Mantido (L1 v1).
- Usar em: Base de long-press/arrasto/swipe no iOS
- iOS/toque: —
- Portar/cortar: Copiar (≈60 linhas) traduzindo as classes para CSS.
- Peso: ≈0.3 kB

**path.ts** — v2 8.6 (A) · v1 8.6 · evidência L1 · U8 C9 F9 R9
- Comportamento real/armadilhas: Mantido (L1 v1).
- Usar em: Gráficos próprios em SVG
- iOS/toque: —
- Portar/cortar: Copiar.
- Peso: ≈1 kB

**scale.ts** — v2 8.6 (A) · v1 8.6 · evidência L1 · U8 C9 F9 R9
- Comportamento real/armadilhas: Mantido (L1 v1).
- Usar em: Gráficos próprios em SVG
- iOS/toque: —
- Portar/cortar: Copiar.
- Peso: ≈0.5 kB

**scroll-lock.ts** — v2 8.6 (A) · v1 8.6 · evidência L1 · U8 C9 F9 R9
- Comportamento real/armadilhas: Mantido (L1 v1).
- Usar em: Sheets: travar a página no iOS
- iOS/toque: —
- Portar/cortar: Copiar tal qual.
- Peso: ≈0.5 kB

**use-copy.ts** — v2 8.6 (A) · v1 8.6 · evidência L1 · U8 C9 F9 R9
- Comportamento real/armadilhas: Mantido (L1 v1).
- Usar em: Chat: Copiar
- iOS/toque: —
- Portar/cortar: Copiar.
- Peso: ≈0

**ease.ts** — v2 8.4 (A) · v1 8.4 · evidência L1 · U8 C9 F8 R9
- Comportamento real/armadilhas: Mantido (L1 v1).
- Usar em: Tokens de movimento
- iOS/toque: —
- Portar/cortar: Converter em variáveis CSS (--ease-out, --dur-fast 150ms, --dur-base 220ms).
- Peso: ≈0

**Number Animation – Animated Number** — v2 7.8 (B) · v1 7.8 · evidência L1 · U7 C8 F9 R8
- Comportamento real/armadilhas: Mantido (L1 v1): count-up por setState a cada frame, 1,2 s padrão.
- Usar em: Hoje: kcal restantes; resumos de Progresso
- iOS/toque: sem aria-live; valores intermediários não são anunciados (bom).
- Portar/cortar: Reduzir duração a 0,35–0,6 s e usar toLocaleString("pt-BR").
- Peso: motion animate (≈3–5 kB do núcleo) ou rAF próprio ≈0,3 kB.

**use-controllable.ts** — v2 7.8 (B) · v1 7.8 · evidência L1 · U6 C9 F9 R9
- Comportamento real/armadilhas: Mantido (L1 v1).
- Usar em: Componentes controlados do DS
- iOS/toque: —
- Portar/cortar: Copiar.
- Peso: ≈0

**command-search.ts** — v2 7.7 (B) · v1 7.7 · evidência L1 · U6 C9 F8.5 R9
- Comportamento real/armadilhas: Lido inteiro (98 linhas): NFKD sem acento, tokens, rótulo exato 10000/prefixo 2000, abreviação com até 2 letras puladas, keywords longas só como fallback.
- Usar em: Busca de alimento sem acento
- iOS/toque: —
- Portar/cortar: Copiar e indexar alimentos; para milhares de itens, pré-normalizar.
- Peso: ≈1 kB

**Message** — v2 7.6 (B) · v1 7.6 · evidência L1 · U9 C6.5 F6 R8
- Comportamento real/armadilhas: Mantido (L1 v1): <article aria-label>, pop translateY(8)+scale(.95) em mola, MessageTyping (3 pontos 1,05 s), grupo que une cantos; meta-texto 11 px; importa bubble e scroller (fecho 3,8 mil linhas).
- Usar em: Chat: mensagens, grupo, digitando, entrada
- iOS/toque: —
- Portar/cortar: Cortar re-exports; meta 14 px.
- Peso: motion.

**Animated CTA Buttons – Hold Action Button** — v2 7.5 (B) · v1 7.5 · evidência L1 · U8 C7.5 F7 R7
- Comportamento real/armadilhas: Mantido (L1 na v1): preenchimento linear + ondas SVG decorativas; 1600 ms padrão; cancela ao sair do retângulo/blur/pointercancel; teclado só segurando Espaço/Enter.
- Usar em: Hoje: "Comi"/adicionar rápido por segurar; excluir; confirmar substituição
- iOS/toque: touch-none, callout/seleção desligados, onContextMenu preventDefault, pointer capture em try/catch.
- Portar/cortar: Reescrever em CSS: ::after com animation 550 ms linear + animationend; cortar ondas; manter cancelamentos. Botão simples (toque) + Snackbar “Desfazer” como via acessível.
- Peso: Port ≈1 kB; como está motion.

**data-table.tsx** — v2 7.4 (B) · v1 7.1 · evidência L1 · U5.5 C9 F8 R9
- Comportamento real/armadilhas: Mantido (L1 v1): tabela sr-only.
- Usar em: A11y de gráficos
- iOS/toque: —
- Portar/cortar: Copiar com pt-BR.
- Peso: ≈0.5 kB

**model.ts** — v2 7.4 (B) · v1 — · evidência L1 · U5 C9 F9 R9
- Comportamento real/armadilhas: Lido inteiro: normaliza séries/categorias únicas, valores não finitos → null.
- Usar em: Séries
- iOS/toque: —
- Portar/cortar: Copiar.
- Peso: ≈0.3 kB

**use-hover-capable.ts** — v2 7.4 (B) · v1 7.4 · evidência L1 · U5 C9 F9 R9
- Comportamento real/armadilhas: Mantido (L1 v1).
- Usar em: Condicionar hover
- iOS/toque: —
- Portar/cortar: Copiar.
- Peso: ≈0

**Message Bubble** — v2 7.3 (B) · v1 7.5 · evidência L1 · U8 C6.5 F6.5 R8
- Comportamento real/armadilhas: Lido inteiro. Superfície separada do texto: surface faz pop (scale .92→1, mola 520/27/.52 com “um overshoot”), conteúdo só fade 120 ms; `tint` é IGUAL a `soft` (bg-muted): verde claro exige classe própria; “Mostrar mais” usa line-clamp + máscara animada por useMotionTemplate (sem animar altura); botão do “mostrar mais” h-7 (28 px) text-xs.
- Usar em: Chat: bolhas, mostrar mais
- iOS/toque: mask-image animada a cada frame; -webkit-mask-image está presente.
- Portar/cortar: Variantes: mine = bg verde claro próprio, agente = card branco com borda #E3E8E5; copiar o clamp+máscara ou usar só line-clamp + botão 48 px.
- Peso: motion.

**Message Scroller** — v2 7.2 (B) · v1 7.2 · evidência L2 · U9 C6 F5 R7
- Comportamento real/armadilhas: Parcial (~470/593 linhas): follow por ResizeObserver, `scrollend` com fallback por timer, botão “ir ao último” 200/140 ms, trilho opcional que puxa Tooltip/PreviewRail.
- Usar em: Chat: seguir saída, voltar ao fim
- iOS/toque: Sem tratamento de teclado virtual/safe-area.
- Portar/cortar: Copiar a lógica de follow (≈120 linhas) sem o trilho; container 100dvh + env(safe-area-inset-bottom).
- Peso: Sem rail ≈ motion leve.

**Sortable List** — v2 7.2 (B) · v1 7.2 · evidência L1 · U8 C6.5 F6.5 R7
- Comportamento real/armadilhas: Mantido da v1 (lido inteiro na v1): Reorder.Group por id, alça <button> com ↑/↓/Home/End, desfazer e aria-live; alça size-9 (36 px) com touch-none.
- Usar em: Plano/Marmitas: reordenar refeições, opções, passos
- iOS/toque: touch-none só na alça (rolagem preservada); re-renderiza a lista no arrasto.
- Portar/cortar: Reaproveitar a lógica de `move()`/desfazer/anúncios; alça de 48 px; para a ordem das refeições bastam 5–8 itens (Reorder do motion dá conta).
- Peso: Exige motion (Reorder).

**Approval Card** — v2 7.1 (B) · v1 7.1 · evidência L2 · U9 C6 F4.5 R7
- Comportamento real/armadilhas: Parcial (~330 linhas úteis lidas): máquina de status (pending/submitting/approved/rejected/changes-requested/answered), perguntas em etapas com direção (slide 10 px, 200/120 ms), auto-avanço 240 ms com checagem de corrida, pontinhos de progresso, ClipResizeFrame, `children` para conteúdo custom (antes/depois).
- Usar em: Chat: proposta com Aprovar/Rejeitar; wizard de perguntas
- iOS/toque: Botões/controles 36–40 px; cores Tailwind fixas; Tooltip puxa floating-ui.
- Portar/cortar: Base da proposta do agente e do wizard de importação; cortar Tooltip e trocar cores por tokens; botões Aprovar/Rejeitar 48 px.
- Peso: Fecho 5,3 mil linhas.

**Copy Button** — v2 7.1 (B) · v1 7.4 · evidência L1 · U7.5 C6.5 F7 R7
- Comportamento real/armadilhas: Lido inteiro. clipboard.writeText em try/catch (só marca “Copiado” se funcionou), troca de ícone com blur(4px)+scale .5 e traço desenhado 280 ms, TextMorph no rótulo, `aria-live` fora do botão, timeout 1600 ms.
- Usar em: Chat: botão Copiar
- iOS/toque: Exige contexto seguro (HTTPS: GitHub Pages ok).
- Portar/cortar: Portar com useCopy + troca de ícone/rótulo simples; botão 48 px.
- Peso: motion + TextMorph (se showLabel).

**Line Chart** — v2 7.1 (B) · v1 7.4 · evidência L2 · U9 C6.5 F4.5 R6.5
- Comportamento real/armadilhas: Parcial (~230/492 linhas do plot + contexto): domínio “nice”, nulos = lacuna, springs por ponto, revelação por clip 0,7 s (uma vez), placeholder pulsante em `status=loading`, estado vazio embutido (`noData`), inspetor <input range> com toque-para-inspecionar, tabela sr-only. Altura padrão 288, eixo 44 px. Sem linha de meta.
- Usar em: Progresso: peso + média móvel
- iOS/toque: Intl "en" por padrão; animação por mola em cada ponto (testar 90+ pontos).
- Portar/cortar: Portar scale.ts+path.ts e desenhar o próprio SVG (placeholder/vazio/loading incluídos como padrão); ou adotar com formatadores pt-BR e linha de meta própria.
- Peso: Port do núcleo ≈2–3 kB; completo 26 arquivos + motion.

**Swipeable List** — v2 7.1 (B) · v1 7.1 · evidência L1 · U8 C6 F6.5 R7
- Comportamento real/armadilhas: Mantido (L1 v1): drag x com mola calibrada, ações 56 px, só uma linha aberta, touch-pan-y; botão “⋯” só aparece com foco de teclado.
- Usar em: Hoje/Compras: deslizar para substituir/excluir/marcar
- iOS/toque: Borda esquerda × “voltar” do iOS; ações escondidas no toque.
- Portar/cortar: Adicionar “⋯” visível; excluir/substituir/marcar “comprado”.
- Peso: motion drag.

**Number Animation – Digit Swap** — v2 7.0 (B) · v1 6.2 · evidência L1 · U6 C7.5 F8 R7.5
- Comportamento real/armadilhas: Lido inteiro. Slots fixos de 1ch com cópia invisível (baseline correta) e clip-path; cada glifo chaveado por posição+caractere; 180 ms, stagger 6 ms, translateY ±45%; reduced-motion 120 ms sem movimento.
- Usar em: Contadores de porção
- iOS/toque: Remonta o glifo ao mudar; sem blur. Tudo dentro da régua.
- Portar/cortar: Portar com CSS (keyframes translateY) ou usar como está; ideal para contador de porções e totais.
- Peso: motion (AnimatePresence) ou CSS.

**icon-swap.tsx** — v2 7.0 (B) · v1 7.0 · evidência L1 · U5.5 C7 F9 R8
- Comportamento real/armadilhas: Mantido (L1 v1).
- Usar em: Copiar→check, Comi→check
- iOS/toque: —
- Portar/cortar: Copiar.
- Peso: motion

**use-inspection.ts** — v2 7.0 (B) · v1 7.1 · evidência L1 · U4.5 C9 F8 R9
- Comportamento real/armadilhas: Mantido (L1 v1).
- Usar em: Inspeção
- iOS/toque: —
- Portar/cortar: Copiar.
- Peso: ≈0.5 kB

**use-width.ts** — v2 7.0 (B) · v1 — · evidência L1 · U4 C9 F9 R9
- Comportamento real/armadilhas: Lido inteiro: ResizeObserver de tamanho/largura.
- Usar em: Medir largura
- iOS/toque: —
- Portar/cortar: Copiar.
- Peso: ≈0.3 kB

**Checkbox** — v2 6.9 (B) · v1 6.7 · evidência L1 · U7 C5.5 F7.5 R8
- Comportamento real/armadilhas: Lido inteiro. Caixa 20 px em <label> (a área de toque é o texto do label), role=checkbox/mixed, marca desenha pathLength 300 ms (atraso 40 ms), saída com blur(4px), whileTap .92. Descrição vira aria-describedby.
- Usar em: Checklists: marmitas, lista de compras, ficha de preparo
- iOS/toque: Caixa de 20 px não é o alvo; label inteiro vira alvo mas só do tamanho do texto (<48 px de altura).
- Portar/cortar: Portar com `min-height:48px` no label e marca por `stroke-dashoffset` 160 ms; base do checklist de compras/ficha de preparo/marmitas.
- Peso: Port ≈0,5 kB.

**inspector.tsx** — v2 6.9 (B) · v1 7.1 · evidência L1 · U6 C8 F6.5 R8
- Comportamento real/armadilhas: Mantido (L1 v1): <input range> invisível; tap-to-inspect; touch-pan-y.
- Usar em: Toque para inspecionar
- iOS/toque: —
- Portar/cortar: Copiar o padrão.
- Peso: ≈1.5 kB

**Add to Cart** — v2 6.8 (B) · v1 6.8 · evidência L1 · U7.5 C6 F6 R7
- Comportamento real/armadilhas: Mantido (L1 v1): botão vira stepper (largura medida), DigitSwap rola o valor, lixeira em 1; blur(3px) nas trocas; stepper size-8, pílula h-10.
- Usar em: Adicionar alimento: botão que vira stepper
- iOS/toque: Alvos 32–40 px.
- Portar/cortar: Padrão-chave de “Adicionar” → quantidade; refazer com alvos 48 px e sem blur.
- Peso: motion.

**Sparkline** — v2 6.8 (B) · v1 7.0 · evidência L2 · U6.5 C7 F6.5 R7.5
- Comportamento real/armadilhas: Parcial: SVG, nulos = lacuna, delta com invertDelta, interactive adiciona 1 tab stop e a bolinha segue o toque (sem mola sob o dedo).
- Usar em: Mini-tendências em cards
- iOS/toque: —
- Portar/cortar: Bom para cards (peso/kcal 7d); copiar com scale/path.
- Peso: motion + xy.

**agent-disclosure.tsx** — v2 6.8 (B) · v1 5.3 · evidência L1 · U5 C8 F8 R8
- Comportamento real/armadilhas: Lido inteiro: abre/fecha por clip-path+opacity+y (220/140 ms), sem animar height; altura 0 só após a saída; inert quando fechado.
- Usar em: Disclosure de todo-list
- iOS/toque: —
- Portar/cortar: Boa alternativa ao Collapsible dentro da régua.
- Peso: motion

**presence-gate.tsx** — v2 6.8 (B) · v1 6.8 · evidência L1 · U5 C8 F8 R8
- Comportamento real/armadilhas: Mantido (L1 v1).
- Usar em: Sheets com saída animada
- iOS/toque: —
- Portar/cortar: Só com motion; senão `inert` na classe de saída.
- Peso: —

**Agent Loading States – Thinking Shimmer** — v2 6.7 (B) · v1 6.9 · evidência L1 · U6.5 C5 F8 R8
- Comportamento real/armadilhas: Lido inteiro (38 linhas): wrapper de TextShimmer (1,8 s).
- Usar em: Chat: "Pensando…"
- iOS/toque: CSP do <style>.
- Portar/cortar: Mesma correção de keyframes no CSS global.
- Peso: ≈0.

**Switch** — v2 6.7 (B) · v1 6.7 · evidência L1 · U6 C6 F8 R8
- Comportamento real/armadilhas: Mantido (L1 v1): role=switch, trilho 28×48 px, thumb com squish; shake se desabilitado.
- Usar em: Configurações: preferências (o DS não tem Switch)
- iOS/toque: Altura 28 px: precisa de área de 48 px.
- Portar/cortar: Copiar com wrapper de toque 48 px; ligar/desligar dias de preparo (marmitas) e preferências.
- Peso: motion layout.

**use-focus-trap.ts** — v2 6.7 (B) · v1 6.8 · evidência L1 · U5 C8 F7.5 R8
- Comportamento real/armadilhas: Lido inteiro: foco entra, Tab cicla, Esc só no layer interno, foco volta ao abridor.
- Usar em: Sheets: foco
- iOS/toque: —
- Portar/cortar: Copiar com focusable+layers.
- Peso: ≈1 kB

**Animated Collapsible** — v2 6.6 (B) · v1 7.3 · evidência L1 · U7 C6.5 F6 R6.5
- Comportamento real/armadilhas: Lido inteiro. Raiz e conteúdo usam `layout` (projeção do motion): ao abrir, TODA a árvore ao redor pode animar por transformação; a altura é medida por ResizeObserver e aplicada como `height` direto (a mola vem da projeção, não de animar height). Fechado = caixa de 1 px (não 0) com `inert`+`aria-hidden`; foco volta ao trigger. Trigger min-h-10 (40 px).
- Usar em: Hoje/Plano/Chat: expandir refeição, opções, "mostrar mais"
- iOS/toque: Layout projection com texto/bordas em transformação pode "borrar" em iPhone antigo; sem safe-area; hover só muda cor.
- Portar/cortar: Portar com `grid-template-rows: 0fr→1fr` + opacity 200 ms (CSS puro, sem motion) mantendo aria-expanded/controls/inert e a regra de devolver foco. Cortar `useCollapsible` context e o `render` prop.
- Peso: CSS ≈0,3 kB; como está arrasta motion (+35–45 kB gz).

**focusable.ts** — v2 6.6 (B) · v1 — · evidência L1 · U3 C9 F9 R9
- Comportamento real/armadilhas: Lido inteiro: seletor focável, focusablesIn (ignora [inert]), focusFirstIn, cycleTab.
- Usar em: Foco
- iOS/toque: —
- Portar/cortar: Copiar com focus-trap.
- Peso: ≈0.5 kB

**use-touch-capable.ts** — v2 6.6 (B) · v1 7.4 · evidência L1 · U3 C9 F9 R9
- Comportamento real/armadilhas: Mantido (L1 v1).
- Usar em: Detectar toque
- iOS/toque: —
- Portar/cortar: Copiar.
- Peso: ≈0

**use-listbox.ts** — v2 6.5 (B) · v1 6.6 · evidência L1 · U4 C9 F7 R8.5
- Comportamento real/armadilhas: Lido inteiro: ativo resolvido no render, setas/Home/End, typeahead 500 ms, foco segue o ativo.
- Usar em: Lista de busca de alimentos
- iOS/toque: —
- Portar/cortar: Usar na lista de resultados da busca de alimentos.
- Peso: ≈1 kB

**Bar Chart** — v2 6.4 (C) · v1 6.7 · evidência L2 · U8 C6 F4 R6
- Comportamento real/armadilhas: Não lido inteiro: barras agrupadas/empilhadas/horizontais com tooltip via floating-ui, max fixo, ordenação animada.
- Usar em: Progresso: kcal da semana, proteína
- iOS/toque: Tooltip por hover/foco; 3,7 mil linhas.
- Portar/cortar: Desenhar barras em SVG próprio (max=meta, linha de meta); texto do valor sempre visível.
- Peso: floating-ui + motion.

**Donut Chart** — v2 6.4 (C) · v1 6.8 · evidência L2 · U6.5 C6 F6 R7
- Comportamento real/armadilhas: Parcial: segmentos com hover só se canHover; foco/seleção pela legenda (botões) funciona no toque; centro mostra o ativo.
- Usar em: Distribuição P/C/G
- iOS/toque: Tocar no anel não seleciona; só a legenda.
- Portar/cortar: Macros P/C/G com cores dos tokens e legenda em texto; o Ring do DS cobre kcal.
- Peso: motion.

**Text Animation – Text Shimmer** — v2 6.4 (C) · v1 6.4 · evidência L1 · U6 C5 F7.5 R8
- Comportamento real/armadilhas: Mantido (L1 v1): <style> com keyframes no JSX (bloqueado por style-src self).
- Usar em: Esqueleto/"pensando" textual
- iOS/toque: —
- Portar/cortar: Levar 2 linhas de @keyframes ao CSS global.
- Peso: ≈0.

**use-on-open.ts** — v2 6.4 (C) · v1 6.6 · evidência L1 · U2.5 C9 F9 R9
- Comportamento real/armadilhas: Lido inteiro (19 linhas).
- Usar em: Sessão ao abrir
- iOS/toque: —
- Portar/cortar: Copiar com use-listbox.
- Peso: ≈0

**use-points.ts** — v2 6.4 (C) · v1 — · evidência L1 · U4.5 C8 F7.5 R7
- Comportamento real/armadilhas: Lido inteiro: uma mola por coordenada com chave de identidade; redimensionar salta (não anima).
- Usar em: Pontos animados
- iOS/toque: —
- Portar/cortar: Só com motion.
- Peso: motion

**use-row-cursor.ts** — v2 6.4 (C) · v1 6.6 · evidência L1 · U3 C9 F8 R9
- Comportamento real/armadilhas: Lido inteiro: cursor por identidade, carimbado com a query, callbacks estáveis.
- Usar em: Cursor de lista
- iOS/toque: —
- Portar/cortar: Copiar com use-listbox.
- Peso: ≈0.5 kB

**use-slider.ts** — v2 6.4 (C) · v1 6.6 · evidência L1 · U5 C8 F6.5 R7.5
- Comportamento real/armadilhas: Lido inteiro: snap de passo com max como candidato, pointer capture best-effort, setas/PageUp/Home/End, aria slider; importa useSound(tick).
- Usar em: Sliders
- iOS/toque: —
- Portar/cortar: Cortar som.
- Peso: ≈1 kB

**Morphing Modal** — v2 6.3 (C) · v1 4.1 · evidência L1 · U6 C6.5 F6.5 R6.5
- Comportamento real/armadilhas: Lido inteiro. Painel único em portal com `viewId`: troca de views por AnimatePresence popLayout (blur 4 px, 160–240 ms), altura do painel por `layout`; foco trap, Esc, nome do diálogo pelo 1º heading, foco vai ao 1º controle da nova view, view antiga `inert`; usa useScrollLock(open) SEM fixed.
- Usar em: Fluxos em etapas (wizard) numa mesma superfície
- iOS/toque: Scroll lock sem `fixed` não segura no iOS (o próprio BottomSheet do zip usa fixed); sem safe-area; painel inset-4.
- Portar/cortar: Bom esqueleto para wizard de importação/ficha de preparo em etapas: manter viewId + troca de view; trocar scroll lock por fixed e usar PresenceGate.
- Peso: motion layout.

**clip-resize-frame.tsx** — v2 6.3 (C) · v1 6.4 · evidência L1 · U5.5 C7 F6.5 R7
- Comportamento real/armadilhas: Lido inteiro: ResizeObserver + clip-path inset animado; borda = 1 px entre duas camadas recortadas; mantém tamanho antigo ao encolher.
- Usar em: Cards de proposta que mudam de altura
- iOS/toque: —
- Portar/cortar: Útil p/ cards de proposta; sem motion exigiria clip em CSS.
- Peso: motion

**Animated CTA Buttons – Slide Action Button** — v2 6.2 (C) · v1 6.2 · evidência L1 · U4 C8 F7 R8
- Comportamento real/armadilhas: Mantido (L1 v1): arraste do thumb 56 px até 82%; Enter/Espaço confirma; aria-live no concluído.
- Usar em: Configurações: apagar dados; importar plano (confirmação rara)
- iOS/toque: Arrastar na borda esquerda compete com o “voltar” do iOS em PWA (não testado).
- Portar/cortar: Usar só em ações raras (apagar tudo/importar e substituir).
- Peso: motion drag.

**Button – Button** — v2 6.2 (C) · v1 6.4 · evidência L1 · U4 C7 F8 R8
- Comportamento real/armadilhas: Lido inteiro. whileTap scale .97 (SPRING_PRESS), ripple opcional (estado + elemento por toque, 0,8 s), som no pointerdown E no clique de teclado. Tamanhos 32/40/48 px (sm tem text-xs); `icon` 32×32. Hover só cor.
- Usar em: Todas: feedback visual de pressão
- iOS/toque: Hover do Tailwind v4 só vale com (hover:hover); sem isso haveria hover grudado.
- Portar/cortar: Copiar só a ideia: `:active{transform:scale(.97)}` 120 ms (o `.press` do globals.css deles já é isso). Cortar ripple e som.
- Peso: ≈0 (CSS).

**Input** — v2 6.2 (C) · v1 6.6 · evidência L1 · U4.5 C7 F7 R8
- Comportamento real/armadilhas: Lido inteiro. Campo h-11 (44 px) rounded-full, texto 16 px (sem zoom de foco no iOS), shake de erro 450 ms (animate x), check de sucesso desenhado, linha de erro com blur(4px) e `role=alert`; `reserveErrorLine` reserva altura.
- Usar em: Formulários (DS já tem Field)
- iOS/toque: Erro em text-xs (12 px); 44 px < 48.
- Portar/cortar: O DS já tem Field: copiar só o padrão de altura reservada para o erro e o shake (opcional).
- Peso: motion.

**Number Animation – Number Ticker** — v2 6.2 (C) · v1 6.5 · evidência L1 · U5.5 C6.5 F7 R6.5
- Comportamento real/armadilhas: Lido inteiro. Colunas 0–9 por dígito (y em em), chave por casa decimal, texto sr-only; padrão 0,9 s + stagger 0,04 s (entrada) — depois rola sem stagger; blur opcional (≤10 px, desligado).
- Usar em: Hoje: kcal/macros rolando ao adicionar
- iOS/toque: Duração padrão 0,9 s longa: baixar para 0,25 s.
- Portar/cortar: Usar com duration .25, stagger 0; ou preferir AnimatedNumber.
- Peso: motion.

**Tabs** — v2 6.2 (C) · v1 6.2 · evidência L2 · U6 C7 F5 R7
- Comportamento real/armadilhas: Parcial (140+facts): indicador por useSpring de x/y/largura/altura; trigger pill min-h 44 px (segment ≈32 px); setas de rolagem 36 px; 713 linhas, 8 arquivos.
- Usar em: Plano: seletor de dia; Progresso: período
- iOS/toque: Mola de massa 1,2 passa de 250 ms; indicador mede em coordenadas de página (layoutRoot).
- Portar/cortar: Copiar a ideia do indicador (um span com translateX+largura medida, 200 ms ease-out) no Tabs segmentado do DS (dias da semana, 7/30/90 dias).
- Peso: motion.

**merge-refs.ts** — v2 6.2 (C) · v1 — · evidência L1 · U1.5 C9 F10 R9
- Comportamento real/armadilhas: Lido inteiro (6 linhas).
- Usar em: Refs
- iOS/toque: —
- Portar/cortar: Copiar se precisar.
- Peso: ≈0

**message-context.tsx** — v2 6.2 (C) · v1 — · evidência L1 · U2 C9 F9 R9
- Comportamento real/armadilhas: Lido (4 linhas): contexto do lado da mensagem.
- Usar em: Lado da mensagem
- iOS/toque: —
- Portar/cortar: Copiar se usar Message.
- Peso: ≈0

**messages.ts** — v2 6.2 (C) · v1 — · evidência L3 · U2 C9 F9 R9
- Comportamento real/armadilhas: Não lido (23 linhas): textos em inglês.
- Usar em: Textos
- iOS/toque: —
- Portar/cortar: Traduzir.
- Peso: —

**text-shimmer.ts** — v2 6.1 (C) · v1 6.1 · evidência L1 · U5 C5 F8 R8
- Comportamento real/armadilhas: Mantido (L1 v1).
- Usar em: Shimmer do chat
- iOS/toque: —
- Portar/cortar: Levar keyframes ao CSS.
- Peso: ≈0

**axis.tsx** — v2 6.0 (C) · v1 — · evidência L3 · U5 C7 F6 R7
- Comportamento real/armadilhas: Não lido (97 linhas): eixos/grade com springs.
- Usar em: Eixos
- iOS/toque: —
- Portar/cortar: Redesenhar com tokens.
- Peso: motion

**layers.ts** — v2 6.0 (C) · v1 6.0 · evidência L1 · U3.5 C8 F7 R8
- Comportamento real/armadilhas: Lido inteiro: pilha global de overlays; um listener de keydown em captura grava quem possui o Esc.
- Usar em: Pilha de overlays
- iOS/toque: —
- Portar/cortar: Só se houver sheets empilhados.
- Peso: ≈1 kB

**use-dismiss.ts** — v2 6.0 (C) · v1 6.0 · evidência L1 · U3.5 C8 F7 R8
- Comportamento real/armadilhas: Lido inteiro: fecha por Esc/clique fora/foco, `consume` engole o clique seguinte (swallower) com liberação por pointerdown/cancel/keydown.
- Usar em: Sheets empilhados
- iOS/toque: —
- Portar/cortar: Só para menus/sheets com clique fora.
- Peso: ≈1 kB

**Bottom Sheet** — v2 5.9 (C) · v1 5.9 · evidência L1 · U6 C5.5 F6 R6
- Comportamento real/armadilhas: Mantido (L1 v1): arrasto só pela alça, fling >600 px/s ou >120 px fecha, snap 0,5/0,92, tween 500 ms, vh (não dvh), sem safe-area.
- Usar em: Substituição e Adicionar alimento (DS já tem; referência de gesto)
- iOS/toque: scroll lock fixed é o certo para iOS; 500 ms acima da régua.
- Portar/cortar: Levar para o BottomSheet existente: limiares de fling, lock fixed, foco preso; trocar para ≈220 ms e dvh+safe-area.
- Peso: motion drag.

**Delete Button** — v2 5.9 (C) · v1 6.4 · evidência L2 · U5.5 C6 F6 R6.5
- Comportamento real/armadilhas: Parcial (60/287 linhas + facts): lixeira→✕/✓→spinner→check; h-9 (36 px), foco no ✕ ao pedir confirmação.
- Usar em: Excluir com confirmação no lugar
- iOS/toque: Mín. 0,8 s de “deleting” artificial.
- Portar/cortar: Preferir excluir+Desfazer; inline só para dados maiores.
- Peso: motion.

**Status Icon** — v2 5.9 (C) · v1 7.0 · evidência L1 · U6 C6.5 F5 R6
- Comportamento real/armadilhas: Lido inteiro. Arco que gira por `useAnimationFrame` (loop rAF permanente por instância mesmo ocioso), respira em 1,4 s infinito, coast com momento, fecha em anel e preenche (emerald/amber/rose fixos) com marca branca; role=img com aria-label.
- Usar em: Salvo/salvando/erro; passos de importação
- iOS/toque: Loop de frame sempre ligado; cores fixas.
- Portar/cortar: Portar com SVG + CSS (dasharray e keyframes) em 3–4 estados: salvando/ok/aviso/erro; sem coast.
- Peso: motion.

**Streaming Response** — v2 5.9 (C) · v1 6.1 · evidência L2 · U5.5 C6.5 F5 R7
- Comportamento real/armadilhas: Facts+props: ações (copiar, tentar de novo, 👍/👎) aparecem fora de “streaming”; sources via Citations (puxa floating-ui); min-h-7 nos botões.
- Usar em: Chat: ações ao fim da resposta
- iOS/toque: Botões 28 px.
- Portar/cortar: Usar só copiar/tentar de novo; botões 48 px.
- Peso: motion + citations.

**Radio Group** — v2 5.8 (C) · v1 5.9 · evidência L1 · U4 C6 F7.5 R8
- Comportamento real/armadilhas: Lido inteiro. Radiogroup com roving tabindex resolvido no render, setas selecionam ao focar (wrap), ponto central por layoutId.
- Usar em: Perfil/Config: escolhas únicas
- iOS/toque: Rádio 20 px; setas só para teclado.
- Portar/cortar: Usar Chips segmentados do DS no lugar (alvo maior).
- Peso: motion layoutId.

**utils.ts** — v2 5.8 (C) · v1 5.8 · evidência L1 · U3 C8 F9 R5
- Comportamento real/armadilhas: Lido (7 linhas): cn = clsx + tailwind-merge.
- Usar em: cn()
- iOS/toque: —
- Portar/cortar: Trocar por clsx puro.
- Peso: tailwind-merge ≈7 kB gz

**use-modal-scope.ts** — v2 5.7 (C) · v1 6.0 · evidência L1 · U3 C8 F7 R7.5
- Comportamento real/armadilhas: Lido inteiro: aplica `inert` nos irmãos do body com contagem, lockScroll() sem fixed, trap de foco.
- Usar em: Sheets empilhados
- iOS/toque: Scroll lock sem fixed.
- Portar/cortar: Alternativa ao trap; exige `inert` (Safari 15.5+).
- Peso: ≈1 kB

**Adaptive Stepper** — v2 5.6 (C) · v1 7.2 · evidência L1 · U7 C5 F4 R5
- Comportamento real/armadilhas: Lido inteiro (+ liquid.tsx). Pegada fixa 216×48 px: os botões − e + deslizam e SOMEM nos limites (min/max) por um filtro SVG “goo” (feGaussianBlur+feColorMatrix) com animação JS por frame (rAF + cubic-bezier [.22,1.3,.71,1], 600 ms, com overshoot); no mínimo o − fica oculto (tabIndex -1), então não há “zerar” pelo botão. Lógica boa: nextStep/clamp com correção de ponto flutuante, input hidden com name, <output aria-live>, fieldset/legend.
- Usar em: Adicionar alimento/Marmitas: quantidade e porções
- iOS/toque: Filtro SVG animado a cada frame é o tipo de coisa que perde frames no iPhone; 600 ms elástico viola a régua; largura fixa de 216 px não cabe numa linha estreita.
- Portar/cortar: Portar só a lógica (nextStep, clamp, valuetext, hidden input) e desenhar − valor + estático com valor rolando por CSS (translateY 180 ms). Cortar Liquid.
- Peso: Liquid+motion; port da lógica ≈1 kB.

**Range Slider – Range Slider** — v2 5.6 (C) · v1 5.6 · evidência L2 · U4.5 C6 F6.5 R6.5
- Comportamento real/armadilhas: Hook use-slider lido inteiro (L1); componente de 110 linhas não lido: trilho h-10 (40 px), touch-none, quique por mola em cada passo.
- Usar em: Config/porção: ajuste por passos
- iOS/toque: use-slider importa useSound (puxa o motor de som mesmo desligado).
- Portar/cortar: Reusar `snapSliderValue` + trilho pointer-capture; trilho 48 px; cortar som.
- Peso: motion springs.

**legend.tsx** — v2 5.6 (C) · v1 — · evidência L3 · U4 C7 F6 R7
- Comportamento real/armadilhas: Não lido (69 linhas).
- Usar em: Legendas
- iOS/toque: —
- Portar/cortar: —
- Peso: motion

**Composition Chart** — v2 5.5 (C) · v1 5.7 · evidência L2 · U5.5 C6 F4.5 R6
- Comportamento real/armadilhas: Não lido inteiro: 100% empilhado por período, tooltip floating-ui.
- Usar em: Macros por dia (100%)
- iOS/toque: Hover/foco.
- Portar/cortar: Só se quiser % de macros por dia; Donut resolve o dia.
- Peso: floating-ui + motion.

**Loader** — v2 5.5 (C) · v1 5.8 · evidência L2 · U3.5 C7 F6.5 R7
- Comportamento real/armadilhas: Parcial (facts): 17 variantes de 644 linhas; só spinner/dots interessam; metaballs usa filtro SVG; reduced-motion vira pulso.
- Usar em: Estados de carregamento (spinner/pontos)
- iOS/toque: Filtro SVG apenas na variante metaballs.
- Portar/cortar: Extrair 2 variantes em CSS; ou usar Loader2 do Lucide com animate-spin.
- Peso: motion.

**Prompt Input** — v2 5.5 (C) · v1 5.9 · evidência L2 · U7.5 C4 F3.5 R5.5
- Comportamento real/armadilhas: Parcial (~170/615 linhas): autocrescimento por div espelho invisível (24 px/linha), Enter envia (exceto Shift/composição), botão enviar↔parar (size-8) com blur 2 px e arco girando, menus floating-ui de modelo/ações/comandos.
- Usar em: Chat: campo fixo, enviar/parar
- iOS/toque: textarea text-sm (14 px) → zoom de foco no iOS; Enter envia no celular; sem visualViewport.
- Portar/cortar: Portar só o espelho de autocrescimento e a troca enviar/parar com textarea 16 px, enterKeyHint=send e container fixo em dvh+safe-area.
- Peso: Fecho 5,7 mil linhas; port ≈1 kB.

**Wheel Picker** — v2 5.5 (C) · v1 6.1 · evidência L2 · U5.5 C6 F5 R5.5
- Comportamento real/armadilhas: Parcial (facts + trechos): scroller nativo com snap-y, mais caminho JS (rAF, drag por ponteiro, roda com timeout de 110 ms) e drum 3D atualizado por transform imperativo; container touch-none; itemHeight 36 padrão.
- Usar em: Peso/gramas/horário estilo iOS
- iOS/toque: Dois mecanismos (nativo+JS) podem divergir no iOS; 3D por frame.
- Portar/cortar: Usar para peso/horário só com itemHeight 48 e campo numérico de fallback; testar em aparelho.
- Peso: motion + tick de som opcional.

**Animated Context Menu** — v2 5.4 (C) · v1 5.4 · evidência L2 · U5 C6 F5 R6
- Comportamento real/armadilhas: Parcial (trigger lido; ~120/819 linhas): long-press 520 ms, tolerância 10 px, holdSelection durante o gesto, cancela em pointercancel; abre menu flutuante na posição do dedo.
- Usar em: Hoje: segurar item → Substituir/Editar/Excluir
- iOS/toque: Sem alternativa visível no toque; menu flutuante frágil perto do teclado/safe-area.
- Portar/cortar: Extrair só o timer/tolerância/holdSelection para o “segurar item → sheet” do app.
- Peso: motion + floating.

**Message Status** — v2 5.4 (C) · v1 6.1 · evidência L1 · U4 C6.5 F5.5 R7
- Comportamento real/armadilhas: Lido inteiro. Anel de progresso “rasteja” até 85% em 2,4 s enquanto envia, fecha em badge com check; 2º badge para “entregue”, ambos azuis em “lido”; badges 20 px.
- Usar em: Chat: enviando/enviada/falhou
- iOS/toque: Estados “entregue/lido” não existem no app.
- Portar/cortar: Reduzir a enviando→enviada→falhou com 1 ícone; anel só se o envio for lento.
- Peso: motion.

**Todo List** — v2 5.4 (C) · v1 6.0 · evidência L1 · U4.5 C6 F5 R7
- Comportamento real/armadilhas: Lido inteiro. É SÓ EXIBIÇÃO (status vem de props; não há toggle pelo usuário): ícone de status com anel de progresso por item (`progress` 0–100) ou giro livre, risco do título animado por scaleX, contador com roll, colapsa ao concluir, estado vazio “No tasks yet”, rola ao novo item.
- Usar em: Chat/Marmitas: passos e checklist com contagem
- iOS/toque: Texto text-sm/text-xs; cores rose/emerald fixas; ClipResizeFrame+ActionSwapRollText.
- Portar/cortar: Ideias úteis: anel de progresso por item, risco do título, colapsar ao concluir (ficha de preparo). O checklist interativo precisa de Checkbox.
- Peso: motion + 3 arquivos.

**i18n.tsx** — v2 5.4 (C) · v1 5.6 · evidência L1 · U2.5 C8 F6 R8
- Comportamento real/armadilhas: Lido inteiro: useMessages com labels>provider>defaults, chave estável por JSON.stringify(labels), números formatados por locale; sem plural.
- Usar em: Textos (a trocar por constantes pt-BR)
- iOS/toque: —
- Portar/cortar: Trocar por constantes pt-BR.
- Peso: ≈1 kB

**Heat Calendar** — v2 5.3 (C) · v1 5.5 · evidência L2 · U5.5 C5.5 F4 R6
- Comportamento real/armadilhas: Parcial (grid.tsx facts): células com hover e onClick, seleção de intervalo por dois toques, teclado; semana começa na segunda; células pequenas.
- Usar em: Constância (dias na meta)
- iOS/toque: Células < 48 px; onda diagonal decorativa.
- Portar/cortar: Constância e semana de marmitas: mono-cor #0E7C5F com leitura fixa do dia tocado.
- Peso: floating-ui + motion.

**Agent Activity** — v2 5.2 (C) · v1 5.8 · evidência L2 · U3.5 C6.5 F5.5 R7
- Comportamento real/armadilhas: Facts: passos/buscas/ferramentas com colapso ao concluir; texto text-xs; loops de 1,5 s no row ativo.
- Usar em: Chat: transparência do que o agente faz
- iOS/toque: Texto 12 px.
- Portar/cortar: Só “steps” se quiser transparência do agente.
- Peso: motion.

**Tool Approval** — v2 5.2 (C) · v1 5.2 · evidência L2 · U5 C5.5 F5.5 R5
- Comportamento real/armadilhas: Facts: card de permissão com parâmetros; ToolApprovalCode importa shiki (agent-code).
- Usar em: Chat: consentimento para aplicar mudança
- iOS/toque: Botões size-8.
- Portar/cortar: Usar a ideia de lista de parâmetros antes/depois; cortar ToolApprovalCode.
- Peso: shiki se não cortar.

**tooltip-content.tsx** — v2 5.1 (C) · v1 — · evidência L3 · U3 C6.5 F6 R7
- Comportamento real/armadilhas: Não lido (79 linhas).
- Usar em: Tooltips
- iOS/toque: —
- Portar/cortar: —
- Peso: —

**Bookmark Button** — v2 5.0 (C) · v1 5.3 · evidência L2 · U2.5 C6 F7 R7
- Comportamento real/armadilhas: Facts: h-8 (32 px), animação 100–220 ms, ribbon+check.
- Usar em: Favoritar alimento
- iOS/toque: Alvo 32 px.
- Portar/cortar: Favoritar alimento: botão estrela/marcador de 48 px, troca de ícone simples.
- Peso: motion.

**theme-css.ts** — v2 5.0 (C) · v1 5.2 · evidência L1 · U2.5 C7 F6 R7
- Comportamento real/armadilhas: Lido (140/150): tokens shadcn+beUI, @theme do Tailwind 4, utilitários glass/scrollbar-hide/.press.
- Usar em: Referência de organização de tokens
- iOS/toque: —
- Portar/cortar: Só referência; .press = scale .97 em 120 ms.
- Peso: —

**Button – Stateful Button** — v2 4.9 (D) · v1 6.0 · evidência L1 · U4.5 C5.5 F4.5 R5.5
- Comportamento real/armadilhas: Lido inteiro. Estado idle/loading/success/error com troca de ícone animando `width` (propriedade de layout), texto em cascata por letra com blur(6px) e largura medida por offsetWidth; `aria-live` DENTRO do botão. Desabilita no loading.
- Usar em: Chat/Perfil: botão com estado enviando→ok/erro
- iOS/toque: Várias camadas com filter blur por letra: custo de pintura no iPhone.
- Portar/cortar: Reimplementar com troca de rótulo por fade 150 ms e largura fixa (min-width); manter só a máquina de estados.
- Peso: motion + 2 AnimatePresence; port ≈0.

**Download Button** — v2 4.8 (D) · v1 5.1 · evidência L2 · U2.5 C6 F6.5 R6.5
- Comportamento real/armadilhas: Facts: h-10, botão-barra de progresso 0,3–0,9 s.
- Usar em: Exportar backup com progresso
- iOS/toque: —
- Portar/cortar: Exportar backup (JSON) com progresso — baixa prioridade.
- Peso: motion.

**Range Slider – Bubble Slider** — v2 4.8 (D) · v1 4.8 · evidência L2 · U3 C6 F6 R6
- Comportamento real/armadilhas: Não lido inteiro: balão de valor sobre o thumb (h-20 container), touch-none.
- Usar em: Ajuste com valor sobre o dedo
- iOS/toque: Dedo cobre o valor sem o balão.
- Portar/cortar: Só se o app precisar de slider de peso/porção; usar o hook.
- Peso: motion.

**Range Slider – Ruler Slider** — v2 4.8 (D) · v1 5.2 · evidência L2 · U3.5 C5.5 F5.5 R6
- Comportamento real/armadilhas: Não lido inteiro: régua com marcas (h-12, texto 11 px).
- Usar em: Entrada de peso em régua
- iOS/toque: Texto 11 px < 14 px.
- Portar/cortar: Entrada de peso: preferir WheelPicker + NumberInput.
- Peso: motion.

**Agent Loading States – Reasoning Text** — v2 4.7 (D) · v1 5.0 · evidência L2 · U3.5 C5 F6 R5.5
- Comportamento real/armadilhas: Parcial (~130/255 linhas): frases em cascata com shimmer; <style> inline (CSP).
- Usar em: Chat: frases alternando
- iOS/toque: Decorativo se ciclar.
- Portar/cortar: Preferir um texto fixo “Pensando…”.
- Peso: motion.

**Text Morph** — v2 4.7 (D) · v1 6.3 · evidência L1 · U4 C6 F4 R5.5
- Comportamento real/armadilhas: Lido inteiro. LCS (Uint16Array) para parear letras, âncoras por vizinho, leituras de getBoundingClientRect/getComputedStyle a cada mudança, molas por letra (damping 22 = overshoot); 189 linhas de lógica.
- Usar em: Botões: Comi→Registrado
- iOS/toque: Reflow forçado por mudança; ok só para strings curtas.
- Portar/cortar: Trocar por crossfade 150 ms do rótulo (“Comi”→“Registrado”).
- Peso: motion.

**Agent Loading States – Agent Progress** — v2 4.6 (D) · v1 5.7 · evidência L1 · U3 C5 F7 R5
- Comportamento real/armadilhas: Lido inteiro. Grade 3×3 de pontos em loop infinito + cronômetro por setInterval de 100 ms (10 re-renders/s) mostrando décimos de segundo.
- Usar em: Chat: cronômetro de atividade
- iOS/toque: Custo de bateria/re-render desnecessário.
- Portar/cortar: Se quiser cronômetro: atualizar a cada 1 s.
- Peso: motion.

**Morphing Search – Chip Search** — v2 4.5 (D) · v1 4.4 · evidência L2 · U4 C5 F4.5 R5
- Comportamento real/armadilhas: Facts: busca com chips/recentes (localStorage opcional), 769 linhas, blur 4 px.
- Usar em: Adicionar alimento: busca com recentes
- iOS/toque: localStorage em vez de Dexie.
- Portar/cortar: Só a ideia de recentes; busca real do app com command-search.
- Peso: motion.

**Expandable Control** — v2 4.1 (D) · v1 5.4 · evidência L1 · U2.5 C5.5 F5 R4.5
- Comportamento real/armadilhas: Lido inteiro. ExpandableChip: chip + botão de ação que abre de w-0 para w-8 via layout; mola CONTINUITY (stiffness 220, damping 17 = visível overshoot, ≈600 ms); ação desabilitada quando fechado; foco volta ao chip.
- Usar em: Plano: chip de opção que revela ação
- iOS/toque: Alvo do chip/ação < 48 px; mola com quique fere “sem animação decorativa”.
- Portar/cortar: Não portar; no Plano use Chip do DS + botão “⋯” visível.
- Peso: motion layout.

**Morphing Search – Morphing Search** — v2 3.9 (D) · v1 4.0 · evidência L2 · U3 C4.5 F4.5 R4.5
- Comportamento real/armadilhas: Facts: campo que vira superfície de resultados, backdrop-blur-xl, escuta visualViewport.
- Usar em: Adicionar alimento: campo de busca
- iOS/toque: Blur forte.
- Portar/cortar: Não usar.
- Peso: motion.

**Send Button** — v2 3.9 (D) · v1 5.6 · evidência L1 · U3 C5 F4 R4
- Comportamento real/armadilhas: Lido inteiro. É uma linha do tempo de DEMONSTRAÇÃO: `SENDING_MS=1000` e `SENT_MS=1800` fazem o botão ficar não-reenviável por ≈2,8 s (phase≠idle ignora cliques); avião com rastro, três pontos pulando e loop de retorno.
- Usar em: Chat: enviar com estado
- iOS/toque: No chat isso bloquearia envios rápidos; animação longa e decorativa.
- Portar/cortar: Não portar. Botão enviar simples com estado “enviando” controlado pelo app.
- Peso: motion + TextMorph.

## 5. Ranking novo (sobreviventes, nota v2)

| Pos. | Item | Nota v2 | Faixa | Fase |
|---:|---|---:|:--:|:--:|
| 1 | touch.ts | 8.9 | A | 2 |
| 2 | path.ts | 8.6 | A | 6 |
| 3 | scale.ts | 8.6 | A | 6 |
| 4 | scroll-lock.ts | 8.6 | A | 4 |
| 5 | use-copy.ts | 8.6 | A | 5 |
| 6 | ease.ts | 8.4 | A | 2 |
| 7 | Number Animation – Animated Number | 7.8 | B | 2 |
| 8 | use-controllable.ts | 7.8 | B | — |
| 9 | command-search.ts | 7.7 | B | 3 |
| 10 | Message | 7.6 | B | 5 |
| 11 | Animated CTA Buttons – Hold Action Button | 7.5 | B | 2 |
| 12 | data-table.tsx | 7.4 | B | 6 |
| 13 | model.ts | 7.4 | B | 6 |
| 14 | use-hover-capable.ts | 7.4 | B | — |
| 15 | Message Bubble | 7.3 | B | 5 |
| 16 | Message Scroller | 7.2 | B | 5 |
| 17 | Sortable List | 7.2 | B | 3 |
| 18 | Approval Card | 7.1 | B | 5 |
| 19 | Copy Button | 7.1 | B | 5 |
| 20 | Line Chart | 7.1 | B | 6 |
| 21 | Swipeable List | 7.1 | B | 3 |
| 22 | Number Animation – Digit Swap | 7.0 | B | 3 |
| 23 | icon-swap.tsx | 7.0 | B | 3 |
| 24 | use-inspection.ts | 7.0 | B | 6 |
| 25 | use-width.ts | 7.0 | B | 6 |
| 26 | Checkbox | 6.9 | B | 3 |
| 27 | inspector.tsx | 6.9 | B | 6 |
| 28 | Add to Cart | 6.8 | B | 3 |
| 29 | Sparkline | 6.8 | B | 6 |
| 30 | agent-disclosure.tsx | 6.8 | B | 3 |
| 31 | presence-gate.tsx | 6.8 | B | 4 |
| 32 | Agent Loading States – Thinking Shimmer | 6.7 | B | 5 |
| 33 | Switch | 6.7 | B | 3 |
| 34 | use-focus-trap.ts | 6.7 | B | 4 |
| 35 | Animated Collapsible | 6.6 | B | 3 |
| 36 | focusable.ts | 6.6 | B | 4 |
| 37 | use-touch-capable.ts | 6.6 | B | — |
| 38 | use-listbox.ts | 6.5 | B | 3 |
| 39 | Bar Chart | 6.4 | C | 6 |
| 40 | Donut Chart | 6.4 | C | 6 |
| 41 | Text Animation – Text Shimmer | 6.4 | C | 5 |
| 42 | use-on-open.ts | 6.4 | C | — |
| 43 | use-points.ts | 6.4 | C | 6 |
| 44 | use-row-cursor.ts | 6.4 | C | 3 |
| 45 | use-slider.ts | 6.4 | C | 3 |
| 46 | Morphing Modal | 6.3 | C | 3 |
| 47 | clip-resize-frame.tsx | 6.3 | C | 5 |
| 48 | Animated CTA Buttons – Slide Action Button | 6.2 | C | 3 |
| 49 | Button – Button | 6.2 | C | — |
| 50 | Input | 6.2 | C | — |
| 51 | Number Animation – Number Ticker | 6.2 | C | 2 |
| 52 | Tabs | 6.2 | C | 6 |
| 53 | merge-refs.ts | 6.2 | C | — |
| 54 | message-context.tsx | 6.2 | C | 5 |
| 55 | messages.ts | 6.2 | C | — |
| 56 | text-shimmer.ts | 6.1 | C | 5 |
| 57 | axis.tsx | 6.0 | C | 6 |
| 58 | layers.ts | 6.0 | C | 4 |
| 59 | use-dismiss.ts | 6.0 | C | 4 |
| 60 | Bottom Sheet | 5.9 | C | 4 |
| 61 | Delete Button | 5.9 | C | 3 |
| 62 | Status Icon | 5.9 | C | 3 |
| 63 | Streaming Response | 5.9 | C | 5 |
| 64 | Radio Group | 5.8 | C | — |
| 65 | utils.ts | 5.8 | C | — |
| 66 | use-modal-scope.ts | 5.7 | C | 4 |
| 67 | Adaptive Stepper | 5.6 | C | 3 |
| 68 | Range Slider – Range Slider | 5.6 | C | 3 |
| 69 | legend.tsx | 5.6 | C | 6 |
| 70 | Composition Chart | 5.5 | C | 6 |
| 71 | Loader | 5.5 | C | 5 |
| 72 | Prompt Input | 5.5 | C | 5 |
| 73 | Wheel Picker | 5.5 | C | 3 |
| 74 | Animated Context Menu | 5.4 | C | 4 |
| 75 | Message Status | 5.4 | C | 5 |
| 76 | Todo List | 5.4 | C | 5 |
| 77 | i18n.tsx | 5.4 | C | — |
| 78 | Heat Calendar | 5.3 | C | 6 |
| 79 | Agent Activity | 5.2 | C | 5 |
| 80 | Tool Approval | 5.2 | C | 5 |
| 81 | tooltip-content.tsx | 5.1 | C | — |
| 82 | Bookmark Button | 5.0 | C | 4 |
| 83 | theme-css.ts | 5.0 | C | — |
| 84 | Button – Stateful Button | 4.9 | D | 5 |
| 85 | Download Button | 4.8 | D | 6 |
| 86 | Range Slider – Bubble Slider | 4.8 | D | — |
| 87 | Range Slider – Ruler Slider | 4.8 | D | — |
| 88 | Agent Loading States – Reasoning Text | 4.7 | D | 5 |
| 89 | Text Morph | 4.7 | D | — |
| 90 | Agent Loading States – Agent Progress | 4.6 | D | 5 |
| 91 | Morphing Search – Chip Search | 4.5 | D | 3 |
| 92 | Expandable Control | 4.1 | D | — |
| 93 | Morphing Search – Morphing Search | 3.9 | D | — |
| 94 | Send Button | 3.9 | D | 5 |

Os 244 descartados mantêm a nota da v1 (no JSON, `status: descartado`). Padrões (17) herdam a nota do componente de origem.

Faixas entre os 94 sobreviventes avaliados: A 6 · B 32 · C 45 · D 11.

## 6. Top 25 por fase do app

Critério: 25 maiores notas v2 entre sobreviventes com fase definida. Itens de fase 2 (base/Hoje) entram na fase 3 porque o app está na fase 2 e estes são pré-requisitos.


### Fase 3 (plano e importação; inclui base da fase 2)

| Item | Nota v2 | Onde/como |
|---|---:|---|
| touch.ts | 8.9 | Base de long-press/arrasto/swipe no iOS; Copiar (≈60 linhas) traduzindo as classes para CSS. |
| ease.ts | 8.4 | Tokens de movimento; Converter em variáveis CSS (--ease-out, --dur-fast 150ms, --dur-base 220ms). |
| Number Animation – Animated Number | 7.8 | Hoje: kcal restantes; resumos de Progresso; Reduzir duração a 0,35–0,6 s e usar toLocaleString("pt-BR"). |
| command-search.ts | 7.7 | Busca de alimento sem acento; Copiar e indexar alimentos; para milhares de itens, pré-normalizar. |
| Animated CTA Buttons – Hold Action Button | 7.5 | Hoje: "Comi"/adicionar rápido por segurar; excluir; confirmar substituição; Reescrever em CSS: ::after com animation 550 ms linear + animationend; cortar ondas; manter cancelamentos. Botão simples (toque) + Snackbar “Desfazer” como via acessível. |
| Sortable List | 7.2 | Plano/Marmitas: reordenar refeições, opções, passos; Reaproveitar a lógica de `move()`/desfazer/anúncios; alça de 48 px; para a ordem das refeições bastam 5–8 itens (Reorder do motion dá conta). |
| Swipeable List | 7.1 | Hoje/Compras: deslizar para substituir/excluir/marcar; Adicionar “⋯” visível; excluir/substituir/marcar “comprado”. |
| Number Animation – Digit Swap | 7.0 | Contadores de porção; Portar com CSS (keyframes translateY) ou usar como está; ideal para contador de porções e totais. |
| icon-swap.tsx | 7.0 | Copiar→check, Comi→check; Copiar. |
| Checkbox | 6.9 | Checklists: marmitas, lista de compras, ficha de preparo; Portar com `min-height:48px` no label e marca por `stroke-dashoffset` 160 ms; base do checklist de compras/ficha de preparo/marmitas. |

### Fase 4 (substituições)

| Item | Nota v2 | Onde/como |
|---|---:|---|
| scroll-lock.ts | 8.6 | Sheets: travar a página no iOS; Copiar tal qual. |

### Fase 5 (chat do agente)

| Item | Nota v2 | Onde/como |
|---|---:|---|
| use-copy.ts | 8.6 | Chat: Copiar; Copiar. |
| Message | 7.6 | Chat: mensagens, grupo, digitando, entrada; Cortar re-exports; meta 14 px. |
| Message Bubble | 7.3 | Chat: bolhas, mostrar mais; Variantes: mine = bg verde claro próprio, agente = card branco com borda #E3E8E5; copiar o clamp+máscara ou usar só line-clamp + botão 48 px. |
| Message Scroller | 7.2 | Chat: seguir saída, voltar ao fim; Copiar a lógica de follow (≈120 linhas) sem o trilho; container 100dvh + env(safe-area-inset-bottom). |
| Approval Card | 7.1 | Chat: proposta com Aprovar/Rejeitar; wizard de perguntas; Base da proposta do agente e do wizard de importação; cortar Tooltip e trocar cores por tokens; botões Aprovar/Rejeitar 48 px. |
| Copy Button | 7.1 | Chat: botão Copiar; Portar com useCopy + troca de ícone/rótulo simples; botão 48 px. |

### Fase 6 (progresso, polimento, extras)

| Item | Nota v2 | Onde/como |
|---|---:|---|
| path.ts | 8.6 | Gráficos próprios em SVG; Copiar. |
| scale.ts | 8.6 | Gráficos próprios em SVG; Copiar. |
| data-table.tsx | 7.4 | A11y de gráficos; Copiar com pt-BR. |
| model.ts | 7.4 | Séries; Copiar. |
| Line Chart | 7.1 | Progresso: peso + média móvel; Portar scale.ts+path.ts e desenhar o próprio SVG (placeholder/vazio/loading incluídos como padrão); ou adotar com formatadores pt-BR e linha de meta própria. |
| use-inspection.ts | 7.0 | Inspeção; Copiar. |
| use-width.ts | 7.0 | Medir largura; Copiar. |
| inspector.tsx | 6.9 | Toque para inspecionar; Copiar o padrão. |

### Top 15 só de componentes (sem hooks/utilitários)

| Item | Nota v2 | Fase |
|---|---:|:--:|
| Number Animation – Animated Number | 7.8 | 2 |
| Message | 7.6 | 5 |
| Animated CTA Buttons – Hold Action Button | 7.5 | 2 |
| Message Bubble | 7.3 | 5 |
| Message Scroller | 7.2 | 5 |
| Sortable List | 7.2 | 3 |
| Approval Card | 7.1 | 5 |
| Copy Button | 7.1 | 5 |
| Line Chart | 7.1 | 6 |
| Swipeable List | 7.1 | 3 |
| Number Animation – Digit Swap | 7.0 | 3 |
| Checkbox | 6.9 | 3 |
| Add to Cart | 6.8 | 3 |
| Sparkline | 6.8 | 6 |
| Agent Loading States – Thinking Shimmer | 6.7 | 5 |

## 7. Marmitas (planejamento semanal, ficha de preparo, checklist, lista de compras, estoque)

### Planejamento semanal

Dias da semana e horários de preparo: `AvailabilityScheduler` (não sobreviveu ao F4, 5,4 mil linhas, mas a LÓGICA serve: 7 linhas com Switch por dia, faixas de horário com clamp, “copiar para outros dias”; `clampRange/toMinutes/startOptions` são funções puras). Interface do dia: Tabs/chips (DS). Constância/semana cozinhada: HeatCalendar mono-cor. Horário: WheelPicker.

Itens do funil que servem: Sortable List (7.2), Switch (6.7), Tabs (6.2), Wheel Picker (5.5), Heat Calendar (5.3).

### Ficha de preparo (passos, quantidades, tempo)

Passos como lista com Collapsible/AgentDisclosure (clip, 220 ms) e risco no título ao concluir (ideia do TodoList: scaleX 280 ms + anel de progresso por item). Wizard “passo a passo” com MorphingModal (view por id) ou ApprovalCard `questions` (auto-avanço 240 ms). Quantidades com stepper (só a lógica do AdaptiveStepper) e DigitSwap.

Itens do funil que servem: Animated CTA Buttons – Hold Action Button (7.5), Sortable List (7.2), Approval Card (7.1), Number Animation – Digit Swap (7.0), Checkbox (6.9), agent-disclosure.tsx (6.8), Animated Collapsible (6.6), Morphing Modal (6.3), clip-resize-frame.tsx (6.3), Adaptive Stepper (5.6), Todo List (5.4).

### Checklist

Checkbox (portar com alvo 48 px e traço 160 ms) dentro de SwipeableList (swipe = remover/adiar) e SortableList (ordem). TodoList NÃO serve como checklist: é só exibição.

Itens do funil que servem: Swipeable List (7.1), Checkbox (6.9), agent-disclosure.tsx (6.8), Animated Collapsible (6.6), Todo List (5.4).

### Lista de compras

Linhas com Checkbox + SwipeableList (excluir/“comprado”) + AddToCart/stepper para quantidade + DigitSwap no total; busca com command-search; desfazer por Snackbar. Skeleton de carregamento: barras `animate-pulse` (table/skeleton-rows, ≈10 linhas de CSS).

Itens do funil que servem: scroll-lock.ts (8.6), command-search.ts (7.7), Sortable List (7.2), Swipeable List (7.1), Number Animation – Digit Swap (7.0), Checkbox (6.9), Add to Cart (6.8), use-listbox.ts (6.5), Delete Button (5.9), Adaptive Stepper (5.6).

### Estoque

Lista com stepper (±1 porção), SwipeableList (descartar), badge de validade como texto + cor; tabela virtualizada do zip foi descartada (F4) — 20–100 linhas não precisam de virtualização.

Itens do funil que servem: command-search.ts (7.7), Swipeable List (7.1), Add to Cart (6.8), Adaptive Stepper (5.6).

## 8. Achados de segurança/licença (acréscimos à v1)

- **Licença:** inalterada (MIT, © 2026 Saurabh Chauhan; fontes OFL). A licença do repositório `beui-native` continua não verificada.
- **Rede:** releitura dirigida de `navigator.*`: só `clipboard.writeText` (CopyButton, WalletCard copy, useCopy). Nenhum `fetch`/beacon em componentes. Imagens remotas por padrão: `knockout-bracket/knockout-wheel` (flagcdn.com) e `wallet-card/utils.ts` (api.dicebear.com), ambos descartados.
- **CSP:** `liquid.tsx` cria elementos SVG com `createElementNS` e `setAttribute` de atributos de geometria + `style.transformBox` por CSSOM (ok sob `style-src 'self'`); os três `<style>` inline (TextShimmer, ReasoningText, ThemeToggle) continuam sendo os únicos bloqueados.
- **Peso escondido:** `use-slider` e `button/base` importam `useSound`/`pressSound` (motor de áudio entra no bundle mesmo desligado); `message.tsx` e `message-scroller.tsx` importam Tooltip/floating-ui por import estático.
- **Compatibilidade iOS (não testado):** `inert` (Collapsible, MorphingModal, AgentDisclosure, use-modal-scope) exige Safari ≥15.5; `scroll lock` sem `fixed` no MorphingModal/use-modal-scope não segura no iOS.
- **Dados/metadados:** `lib/native/catalog.json` referencia `qr.expo.dev`, `media.beui.dev`, `docs.expo.dev` e um projectId do Expo (só dados de documentação). Nenhum segredo encontrado; a `data-project-key` do Tracwell segue como na v1.
