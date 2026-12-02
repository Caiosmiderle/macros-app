import { setSetting, useSetting } from '../../db/settings';
import type { Restrictions } from '../../plan/substitution';
import { Card, CardTitle, Chip, Notice } from '../../ui';

/** Filtros das opções calculadas de substituição. As opções prescritas nunca são filtradas. */
export function RestrictionsCard() {
  const r = useSetting('restrictions');
  const toggle = (k: keyof Restrictions) => void setSetting('restrictions', { ...r, [k]: !r[k] });
  return (
    <Card>
      <div className="stack">
        <CardTitle hint="Valem só para as opções CALCULADAS do botão Substituir.">Restrições e preferências</CardTitle>
        <div className="chip-row">
          <Chip selected={r.noLactose} onClick={() => toggle('noLactose')}>Preferir sem lactose</Chip>
          <Chip selected={r.noGluten} onClick={() => toggle('noGluten')}>Sem glúten</Chip>
          <Chip selected={r.noRedMeat} onClick={() => toggle('noRedMeat')}>Sem carne vermelha</Chip>
        </div>
        <Notice tone="info">A TACO não separa lactose nem glúten: o app usa o nome do alimento. Confira o rótulo em caso de intolerância ou alergia.</Notice>
      </div>
    </Card>
  );
}
