# Fonte dos dados de alimentos

**TACO — Tabela Brasileira de Composição de Alimentos, 4ª edição ampliada e revisada.**
NEPA/UNICAMP, 2011. Valores por 100 g de parte comestível.
A publicação permite a reprodução total ou parcial do material, desde que citada a fonte.

`taco_composicao.csv` é a versão processada (CSV) do projeto https://github.com/brolesi/taco
(código sob licença MIT; os dados pertencem à fonte original), no commit
`b800c910dfc9d2e8e6bab45dd42e5b8f5167b466`, arquivo `data/processed/taco/taco_composicao.csv`.

`npm run taco` gera `src/data/taco.json`: células vazias viram `null` ("sem dado", nunca zero),
valores arredondados à precisão impressa na TACO (kcal e sódio sem casa decimal, demais com uma).

Este app não é aconselhamento médico ou nutricional.
