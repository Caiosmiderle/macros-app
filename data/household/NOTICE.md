# Medidas caseiras

Pesos em gramas das medidas caseiras (colher, unidade, fatia, concha…) do IBGE,
*Pesquisa de Orçamentos Familiares 2008-2009 — Tabela de Medidas Referidas para os Alimentos Consumidos no Brasil* (2011).
O IBGE permite reuso das tabelas citando a fonte.

O mapeamento TACO → POF (204 alimentos, 732 medidas) foi curado à mão pelo projeto
https://github.com/ianhudsonai/taco-br-mcp (`taco-br-mcp@0.2.0`, licença MIT), que usa os CSVs processados de
https://github.com/brolesi/taco (commit `b800c910dfc9d2e8e6bab45dd42e5b8f5167b466`). Erros de mapeamento são desse
projeto, não do IBGE. Os gramas são do IBGE, sem alteração.

`household-map.json` guarda só `taco_id` → `[{measure, grams}]`. `npm run household` gera `src/data/household.json`.
Medidas caseiras são aproximações: o app sempre calcula a partir dos gramas.
