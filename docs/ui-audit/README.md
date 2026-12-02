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
