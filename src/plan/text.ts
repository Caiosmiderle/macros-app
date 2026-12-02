import type { Plan } from '../db/schemas';
import { fmtTrim } from '../lib/format';
import { defaultOption, itemMacros, optionTotals } from './totals';

/** Resumo do plano em texto (botão Copiar): refeições, opção padrão e totais. */
export function planSummaryText(plan: Plan): string {
  const lines: string[] = [`${plan.name}`];
  let kcal = 0;
  for (const m of plan.meals) {
    const def = defaultOption(m);
    const t = optionTotals(def);
    kcal += t.kcal;
    lines.push('', `${m.time} ${m.name} — ${def.label}: ${Math.round(t.kcal)} kcal (P ${Math.round(t.proteinG)} · C ${Math.round(t.carbG)} · G ${Math.round(t.fatG)})`);
    for (const it of def.items) {
      const qty = it.free ? 'à vontade' : `${fmtTrim(it.grams ?? 0)} ${it.unit}`;
      const kc = it.free || it.grams == null ? '' : ` — ${Math.round(itemMacros(it).kcal)} kcal`;
      lines.push(`  • ${it.name}: ${qty}${it.qty ? ` (${it.qty})` : ''}${kc}`);
    }
  }
  lines.push('', `Total do dia (combinação padrão): ${Math.round(kcal)} kcal`);
  return lines.join('\n');
}
