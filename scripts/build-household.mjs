// Gera src/data/household.json (taco_id -> [[medida, gramas], ...]) a partir de data/household/household-map.json.
import { readFileSync, writeFileSync } from 'node:fs';

const src = JSON.parse(readFileSync('data/household/household-map.json', 'utf8'));
const map = {};
for (const f of src.foods) {
  const list = f.measures.filter((m) => Number.isFinite(m.grams) && m.grams > 0).map((m) => [m.measure, m.grams]);
  if (list.length) map[f.taco_id] = list;
}
writeFileSync('src/data/household.json', JSON.stringify(map));
console.log(`Medidas caseiras: ${Object.keys(map).length} alimentos`);
