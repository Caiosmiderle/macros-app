// Gera src/data/taco.json a partir de data/taco/taco_composicao.csv (TACO 4ª ed., NEPA/UNICAMP, 2011).
// Valores por 100 g de parte comestível. Célula vazia vira null ("sem dado"), nunca zero.
import { readFileSync, writeFileSync } from 'node:fs';

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const [header, ...body] = parseCsv(readFileSync('data/taco/taco_composicao.csv', 'utf8'));
const col = Object.fromEntries(header.map((h, i) => [h, i]));
const num = (v, d) => {
  if (v === undefined || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  const m = 10 ** d;
  const r = Math.round(Math.max(n, 0) * m) / m; // negativos minúsculos viram 0
  return r;
};

const foods = body.map((r) => ({
  id: Number(r[col.numero_alimento]),
  n: r[col.descricao],
  g: r[col.categoria],
  k: num(r[col.energia_kcal], 0),
  p: num(r[col.proteina_g], 1),
  f: num(r[col.lipideos_g], 1),
  c: num(r[col.carboidrato_g], 1),
  fi: num(r[col.fibra_g], 1),
  na: num(r[col.sodio_mg], 0),
}));

const out = {
  source: 'TACO 4ª ed. ampliada e revisada (NEPA/UNICAMP, 2011)',
  basis: 'por 100 g de parte comestível; null = sem dado na tabela',
  count: foods.length,
  foods,
};
writeFileSync('src/data/taco.json', JSON.stringify(out));
console.log(`TACO: ${foods.length} alimentos`);
