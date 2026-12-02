# Aba Marmitas — arquitetura

> **Estado:** implementada (semana, preparo, estoque FIFO, compras, custo opcional, "Comi" baixa do estoque). Fora desta versão: controle de despensa (só lista de compras) e o agente propor a semana.

Objetivo: planejar a semana, cozinhar em lote com pesos exatos e **comprar só o que precisa**, sem quebrar os
macros do plano. Regra de ouro mantida: **número não vem da IA**. Tudo aqui é código determinístico com testes.

## 1. Princípio central: cozido ≠ cru

O plano prescreve **gramas cozidas** (175 g de arroz cozido). O mercado vende **cru**. Se a compra usasse o peso
cozido, faltaria ou sobraria comida. Por isso o módulo gira em torno de um **fator de rendimento** por ingrediente:

```
cru necessário = cozido necessário ÷ rendimento      (arroz: ~2,5× · feijão: ~2,3× · frango: ~0,75×)
```

- Os macros **sempre** usam a linha "cozido" da TACO (ou o item do plano). O cru só entra na lista de compras.
- Rendimentos iniciais são uma tabela curada e rotulada "aproximado". O usuário **calibra**: pesa cru e cozido uma
  vez ("coloquei 500 g, deu 1.240 g") e o app guarda o fator dele (`origem: calibrado`). Sem fator = alerta
  "sem fator de cocção, confira", nunca um chute silencioso.
- Itens "à vontade" não entram. Óleo/azeite compra em ml (garrafa), com margem de perda configurável (padrão 5%).

## 2. Como a aba se organiza (4 abas internas, componente `Tabs`)

| Aba interna | Pergunta que responde | Ação de 1 toque |
|---|---|---|
| **Semana** | O que como em cada refeição de cada dia? | tocar no slot → origem *Marmita / Fresco / Fora* e opção do plano |
| **Preparo** | O que cozinho e quanto peso em cada pote? | **Cozinhei** (gera as marmitas do estoque) |
| **Estoque** | Quais marmitas tenho e o que vence primeiro? | **Comi** / descartar |
| **Compras** | O que comprar, em que quantidade e quanto custa? | marcar comprado → entra na despensa |

Navegação: vira a 6ª aba da barra inferior (Hoje, Plano, **Marmitas**, Chat, Progresso, Perfil). 390 px ÷ 6 = 65 px
por aba, acima do alvo de 48 px; valido por screenshot. Plano B se ficar apertado: Perfil vira ícone no topo.

## 3. Modelo de dados (Dexie v3, depende do plano da fase 3)

- `yieldFactors` `{foodKey, factor, rawFoodKey?, origem: padrão|calibrado|manual}`
- `pantry` `{foodKey, grams}` — despensa (opcional; sem ela a lista só desconta zero)
- `priceBook` `{foodKey, pricePerKg | packGrams+packPrice}` — preços digitados pelo usuário (opcional, sem rede)
- `weekPlan` `{date, mealId, optionId, source: marmita|fresco|fora}` — a "combinação do dia" de cada dia
- `prepBatches` `{id, cookDate, horizonFrom, horizonTo, status: planejado|cozinhado}`
- `batchLines` `{batchId, optionRef, count, fridge, freezer, overrides[]}` — `overrides` = trocas de alimento
  aplicadas àquele lote (vêm do motor de substituições, prescritas primeiro)
- `marmitas` `{id, batchId, optionRef, cookedAt, storage, expiresAt, status, itemsSnapshot}` — unidade física;
  `itemsSnapshot` congela gramas e valores por 100 g (histórico não muda se a base mudar)

A lista de compras **não é armazenada**: é derivada de `weekPlan + batchLines + pantry` a cada abertura. Só o
estado "marcado/comprado" é salvo. Tudo entra no backup (versão de esquema sobe para 3).

## 4. Domínio puro (testável, sem interface)

1. `cookedToRaw(g, rendimento)` e `rawToCooked`.
2. `aggregateDemand(linhas)` → `Map<foodKey, gramasCozidas>`; arroz do almoço e do jantar viram **um** cozimento.
3. `purchasePlan(demanda, rendimentos, despensa, embalagens, margem)` → `{cruNecessário, aComprar, embalagens (teto), sobra}`.
4. `shelfLife(dataCozimento, armazenamento, regras)` → validade. Padrões conservadores e editáveis: geladeira até 3 dias,
   freezer até 90 dias. Aviso "orientação geral, não é aconselhamento".
5. `splitStorage(diasAcobrir, limiteGeladeira, capacidadeFreezer)` → quantas marmitas ficam na geladeira e quantas
   congelam, na ordem em que serão comidas.
6. `fifoPick(marmitas)` → a que vence primeiro.
7. `calibrateYield(cruG, cozidoG)`.
8. `costPerMarmita`, `costPerGramProtein` (R$/g de proteína).
9. `bestHorizon(3..7 dias)` → o horizonte com menor sobra de embalagem dentro da validade.

Testes de borda: rendimento ausente, despensa maior que a necessidade, embalagem que não fecha, lote que cruza
a validade da geladeira, ingrediente repetido em refeições diferentes, `0` marmitas, itens "à vontade".

## 5. Otimização de compra (todas determinísticas)

- **Consolidação:** soma por ingrediente em todos os lotes e refeições frescas da semana, arredonda para embalagens
  uma vez só, desconta a despensa e mostra a **sobra** que vira estoque.
- **Horizonte ideal:** compara 3 a 7 dias e sugere o que gera menos desperdício sem estourar validade.
- **Proteína mais barata dentro da dieta:** usa as listas de substituição prescritas primeiro (frango × patinho × atum…)
  e ordena por R$/g de proteína. A quantidade e os macros do substituto saem do motor de substituições da fase 4,
  mostrando o desvio. Preço é opcional; sem preço, a ordenação some em vez de inventar.
- **Variedade:** o motor alterna opções entre os dias e respeita o que você marcou como "marmitável" (ex.: o jantar
  com pão não vai para o pote).

## 6. Integração com o resto do app

- **Hoje:** no card da refeição aparece "Marmita disponível · vence em 2 dias". **Comi marmita** consome a que vence
  primeiro e lança no diário os itens e gramas do `itemsSnapshot` (`source: 'plan'`). É o mesmo botão "Comi" do plano.
- **Plano/Substituições:** trocar o frango por patinho num lote reaproveita o motor da fase 4 e a lista de compras
  acompanha a troca.
- **Chat (fase 5):** o agente propõe a semana como cards com antes/depois e totais do dia; você aprova. Ele chama
  funções do app para quantidades, rendimentos e compras; nunca escreve número.
- **Backup:** novas tabelas entram no JSON versionado; backups antigos continuam restaurando.

## 7. Fluxos de 1 toque e fricção mínima

1. Semana → **Sugerir marmitas** preenche almoço e jantar dos próximos dias úteis (você ajusta).
2. Preparo → o lote já vem com horizonte, contagem e divisão geladeira/freezer; você revisa e toca em **Cozinhei**.
3. Ficha de preparo agrupada por panela: peso cru a separar, peso cozido total esperado e **peso de cada pote**
   ("pese 175 g de arroz") — é isso que mantém os macros reais iguais aos do plano.
4. Compras → lista por corredor (hortifruti, carnes, grãos, laticínios, mercearia), marcável offline, com **Copiar**
   e compartilhar como texto. "Comprei tudo" atualiza a despensa.
5. Estoque → ordenado por validade, etiqueta em texto copiável ("Marmita 7 · Almoço · vence 06/12").

## 8. Riscos e decisões em aberto

| Tema | Risco | Decisão proposta |
|---|---|---|
| Rendimentos | Tabela padrão pode errar 10 a 20% | rótulo "aproximado" + calibração por pesagem; alerta sem fator |
| Validade | Segurança alimentar | padrões conservadores, editáveis, texto de orientação geral |
| Preços | Digitar dá trabalho | opcional; sem preço, esconde custo e ranking |
| Despensa | Manter estoque atualizado cansa | opcional; modo "só lista" funciona sem ela |
| Dependência | Precisa do plano (fase 3) e do motor de trocas (fase 4) | módulo entra **depois da fase 4** |
| Barra de abas | 6 abas apertam o iPhone | validar por screenshot em 390×844; plano B descrito acima |

Perguntas que mudam o desenho (com o padrão que eu usaria se você não responder):

1. Quantos dias você cozinha de uma vez e tem freezer? *(padrão: 4 dias na geladeira + resto congelado se houver freezer)*
2. Quais refeições viram marmita? *(padrão: almoço e jantar opção 1)*
3. Quer controlar custo em R$? *(padrão: sim, opcional por ingrediente)*
4. Quer controlar a despensa ou só marcar a lista de compras? *(padrão: só lista no começo, despensa depois)*

## 9. Entregas sugeridas (após a fase 4)

- **M1** domínio + testes (rendimento, compra, validade, estoque FIFO).
- **M2** Semana + Compras (valor imediato: já gera a lista da semana).
- **M3** Preparo + Estoque (ficha por panela, "Cozinhei", validade).
- **M4** "Comi marmita" no Hoje.
- **M5** custo, horizonte ideal e proteína mais barata.
- **M6** propostas do agente (junto com a fase 5).
