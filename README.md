# Macros

App pessoal de dieta e controle de macros (PWA, pt-BR, mobile first). Plano alimentar com opções por
refeição, diário, substituições e um agente nutricionista por chat (chave da IA trazida por você).
Tudo roda no navegador e os dados ficam **só no seu aparelho** (IndexedDB). Sem backend, sem contas,
sem analytics.

> Repositório público: **nenhum dado pessoal vai para o git**. Plano, perfil e treinos ficam em
> `private/` (ignorado) e entram no app por "Importar"/"Restaurar".

## 1. Ativar o GitHub Pages

No repositório: **Settings → Pages → Source: GitHub Actions**. A cada push na `main` o workflow
`Deploy no GitHub Pages` instala, roda os testes, faz o build e publica. Se um teste falhar, nada é publicado.

O app fica em `https://<usuario>.github.io/macros-app/`.

## 2. Instalar no celular

- **iPhone (Safari):** abrir o endereço → Compartilhar → **Adicionar à Tela de Início**. Use sempre o app instalado:
  é assim que o iOS trata os dados como permanentes.
- **Android (Chrome):** menu ⋮ → **Instalar app** (ou "Adicionar à tela inicial").

Quando sair versão nova, o app mostra "Nova versão disponível" com o botão **Atualizar**.

## 3. Chave da IA (opcional, só para o chat)

1. No [Console da Anthropic](https://console.anthropic.com), crie uma chave **dedicada a este app**.
2. Defina um **limite de gasto baixo** para ela.
3. No app: **Perfil → ⚙ Configurações → Chave da IA** e cole a chave.

A chave fica só no armazenamento local do aparelho, aparece mascarada, **nunca entra no backup** e pode ser
apagada ali mesmo. O modelo é configurável (padrão: o mais barato).

## 4. Backup e restauração

- **Exportar:** Configurações → *Exportar backup (JSON)*. O app lembra de fazer backup se passarem 7 dias.
- **Restaurar:** Configurações → *Restaurar de arquivo*. O arquivo é validado (app, versão e cada linha) antes
  de substituir os dados; a chave da IA é preservada.
- Guarde o arquivo em local seguro: ele contém seus dados de saúde.

## Plano alimentar

Na aba **Plano** você pode **criar do zero** (refeições, opções, itens, macros ao vivo, "ajustar quantidades à meta")
ou **importar** um plano que já tem. A importação é sempre revisada item por item antes de salvar: o app casa cada
alimento com a TACO, compara os macros de cada opção com os do PDF (alerta acima de 10%) e, para itens de marca, pede o
rótulo ou deduz pela diferença. O formato do arquivo está em `src/plan/importSchema.ts`. Seu plano pessoal fica em
`private/` (ignorado pelo git).

## Agente nutricionista (chat)

O chat usa a **sua** chave da Anthropic, direto do navegador. O agente lê perfil e plano por ferramentas, calcula tudo
pelo código do app (a IA não calcula nada) e **só propõe**: cada mudança aparece como card com antes/depois e total do
dia, e só altera o plano se você aprovar (com Desfazer). Mensagens antigas viram resumo em vez de serem reenviadas, o
teto de tokens por requisição é configurável e o texto da IA nunca é renderizado como HTML. As mensagens, o perfil e o
plano vão para a Anthropic pela sua chave; use uma chave dedicada, com limite de gasto baixo.

Em **Plano → Importar de texto ou PDF (IA)** a IA só estrutura o plano no formato do app; a revisão item a item é
obrigatória antes de salvar.

## Progresso, marmitas e código de barras

- **Progresso:** peso com média móvel de 7 dias (a bioimpedância antiga aparece marcada como "desatualizada"), calorias e
  proteína por dia contra a meta, sugestão de ajuste pela **tendência** (nunca pelo peso de um dia) e **gasto real
  estimado** (diário completo de 14 dias + pesagens) ao lado do teórico, com opção de corrigir o fator base.
- **Marmitas:** planeje a semana, veja a ficha de preparo (cru × cozido, peso de cada pote), controle o estoque com validade
  (geladeira/freezer) e gere a lista de compras por corredor, com custo opcional. "Comi" baixa a marmita mais antiga.
- **Código de barras:** no "Adicionar alimento", leia ou digite o código. O Open Food Facts preenche os valores, mas você
  confere e edita antes de salvar; depois o produto funciona offline.

## Desenvolvimento

```bash
npm install
npm run dev      # http://localhost:5173/macros-app/
npm test         # testes unitários (Vitest)
npm run build    # typecheck + build de produção em dist/
npm run preview  # servir o build (CSP e service worker ativos)
```

- Base de alimentos: TACO 4ª ed. (NEPA/UNICAMP) em `data/taco/`, ver `data/taco/NOTICE.md`. `npm run taco` regenera `src/data/taco.json`.
- Segurança: CSP restritiva por meta tag (`connect-src` só `self`, `api.anthropic.com` e `world.openfoodfacts.org`),
  sem scripts de terceiros, dependências empacotadas.
- Números (basal, gasto, macros, substituições) vêm de código determinístico testado; a IA nunca inventa valores.
