import { setSetting } from '../../db/settings';
import { setSlotSource } from '../../db/prepRepo';
import { addDays, todayISO } from '../../domain/dates';
import { dayLabel } from '../../lib/format';
import { datesFrom, slotSource, splitSlots, uncoveredSlots, type Source } from '../../prep/plan';
import { Badge, Card, CardTitle, Chip, Notice, Switch } from '../../ui';
import type { Prep } from './usePrep';

const SOURCES: { value: Source; label: string }[] = [
  { value: 'marmita', label: 'Marmita' },
  { value: 'fresco', label: 'Fresco' },
  { value: 'fora', label: 'Fora' },
];

export function SemanaTab({ prep }: { prep: Prep }) {
  const { plan, eligible, sources, stock } = prep;
  if (!plan) return null;
  const today = todayISO();
  const dates = datesFrom(today, 7);
  const isOn = (mealId: string, optionId: string) => eligible.some((e) => e.mealId === mealId && e.optionId === optionId);
  const toggle = (mealId: string, optionId: string) =>
    void setSetting('marmitaSlots', isOn(mealId, optionId) ? eligible.filter((e) => !(e.mealId === mealId && e.optionId === optionId)) : [...eligible, { mealId, optionId }]);

  const slots = splitSlots(dates, eligible, sources).marmita;
  const missing = uncoveredSlots(slots, stock);
  const mealName = (id: string) => plan.meals.find((m) => m.id === id)?.name ?? id;

  return (
    <>
      <Card>
        <div className="stack">
          <CardTitle hint="O que não for marmita entra na lista de compras como alimento fresco.">Quais refeições viram marmita?</CardTitle>
          {plan.meals.map((m) => (
            <div key={m.id} className="stack stack--tight">
              <p className="strong">{m.name}</p>
              {m.options.map((o) => (
                <div className="row row--spread" key={o.id}>
                  <span>{o.label}</span>
                  <Switch checked={isOn(m.id, o.id)} label={`${m.name}: ${o.label} vira marmita`} onChange={() => toggle(m.id, o.id)} />
                </div>
              ))}
            </div>
          ))}
          {eligible.length === 0 && <Notice tone="info">Marque pelo menos uma opção para planejar a semana.</Notice>}
        </div>
      </Card>

      {eligible.length > 0 && (
        <>
          <Card>
            <div className="stack">
              <CardTitle hint="Cada refeição pode ser marmita, comida fresca ou fora de casa.">Próximos 7 dias</CardTitle>
              <div className="row row--spread">
                <Badge tone="accent">{missing.length} para cozinhar</Badge>
                <Badge>{slots.length - missing.length} já prontas</Badge>
              </div>
              <p className="field__label">Marcar os 7 dias de uma vez</p>
              <div className="chip-row">
                {SOURCES.map((s) => (
                  <Chip
                    key={s.value}
                    onClick={async () => {
                      for (const d of dates) for (const e of eligible) await setSlotSource(d, e.mealId, s.value);
                    }}
                  >
                    Tudo {s.label.toLowerCase()}
                  </Chip>
                ))}
              </div>
            </div>
          </Card>

          {dates.map((d) => (
            <Card key={d}>
              <div className="stack stack--tight">
                <p className="strong num">{dayLabel(d)}{d === today ? ' · hoje' : ''}</p>
                {[...new Set(eligible.map((e) => e.mealId))].map((mealId) => {
                  const cur = slotSource(sources, d, mealId);
                  const ready = stock.some((u) => u.status === 'pronta' && u.mealId === mealId && u.forDate === d);
                  return (
                    <div key={mealId} className="stack stack--tight">
                      <div className="row row--spread">
                        <p className="muted">{mealName(mealId)}</p>
                        {ready && <Badge tone="accent">marmita pronta</Badge>}
                      </div>
                      <div className="chip-row" role="group" aria-label={`${mealName(mealId)} em ${dayLabel(d)}`}>
                        {SOURCES.map((s) => (
                          <Chip key={s.value} selected={cur === s.value} onClick={() => void setSlotSource(d, mealId, s.value)}>
                            {s.label}
                          </Chip>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </>
      )}
      <p className="muted">Janela de {dayLabel(today)} a {dayLabel(addDays(today, 6))}.</p>
    </>
  );
}
