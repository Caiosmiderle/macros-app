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

## Status de implementação (v2, seções 6 e 7)

Feito: BottomSheet (trava de rolagem, foco preso, arrastar para fechar, acompanha o teclado), reordenar itens e
opções do plano (botões subir/descer + desfazer), SwipeRow (diário e estoque de marmitas, com o botão visível como
alternativa), Checkbox 48 px (lista de compras e ficha de preparo), Sparkline (semana), contador animado (plano,
anel do Hoje, ficha de preparo), hold (excluir e adicionar rápido).

Descartado de propósito: segurar no "Comi" (o toque já faz a ação), stepper de quantidade no estoque e nas compras
(marmita e embalagem são unidades inteiras, não há o que ajustar), tabela virtualizada (20 a 100 linhas).

Pendente: assistente passo a passo do Preparo (MorphingModal), deslizar nas refeições do plano.
