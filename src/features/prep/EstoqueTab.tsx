import { Snowflake, Refrigerator, Trash2, Check } from 'lucide-react';
import { setMarmitaStatus } from '../../db/prepRepo';
import type { Marmita } from '../../db/schemas';
import { todayISO } from '../../domain/dates';
import { dayLabel, fmtTrim } from '../../lib/format';
import { fifoPick, freshness } from '../../prep/shelf';
import { Badge, Button, Card, CopyButton, DigitSwap, EmptyState, Icon, SwipeRow, useSnackbar } from '../../ui';
import { Package } from 'lucide-react';
import type { Prep } from './usePrep';

const FRESH_LABEL = { vencida: 'vencida', hoje: 'vence hoje', amanha: 'vence amanhã', ok: '' } as const;

export function EstoqueTab({ prep }: { prep: Prep }) {
  const { plan, stock } = prep;
  const snack = useSnackbar();
  if (!plan) return null;
  const today = todayISO();
  const ready = stock.filter((u) => u.status === 'pronta').sort((a, b) => a.expiresAt.localeCompare(b.expiresAt) || a.forDate.localeCompare(b.forDate));
  const mealName = (id: string) => plan.meals.find((m) => m.id === id)?.name ?? id;
  const optName = (m: Marmita) => plan.meals.find((x) => x.id === m.mealId)?.options.find((o) => o.id === m.optionId)?.label ?? '';
  const next = ready[0] ? fifoPick(ready, { mealId: ready[0].mealId, optionId: ready[0].optionId }, today) : null;
  const label = (m: Marmita) => `Marmita · ${mealName(m.mealId)} (${optName(m)}) · pronta ${dayLabel(m.cookedAt)} · vence ${dayLabel(m.expiresAt)}`;

  if (ready.length === 0) {
    return (
      <Card>
        <EmptyState icon={Package} title="Estoque vazio" text="Quando você tocar em “Cozinhei” na aba Preparo, as marmitas aparecem aqui, da que vence primeiro para a última." />
      </Card>
    );
  }

  async function mark(m: Marmita, status: 'consumida' | 'descartada') {
    await setMarmitaStatus(m.id as number, status);
    snack.show({ message: status === 'consumida' ? 'Marmita consumida.' : 'Marmita descartada.', actionLabel: 'Desfazer', onAction: () => void setMarmitaStatus(m.id as number, 'pronta') });
  }

  return (
    <>
      <Card>
        <p className="muted"><DigitSwap value={ready.length} /> marmita(s) no estoque</p>
        <p className="muted">Para registrar no diário e baixar do estoque ao mesmo tempo, use o botão "Comi" na tela Hoje.</p>
      </Card>
      {ready.map((m) => {
        const f = freshness(m.expiresAt, today);
        return (
          <Card key={m.id}>
            <SwipeRow actionLabel="Descartar" onAction={() => void mark(m, 'descartada')}>
            <div className="stack">
              <div className="row row--spread">
                <div>
                  <p className="strong">{mealName(m.mealId)}</p>
                  <p className="muted num">{optName(m)} · para {dayLabel(m.forDate)}</p>
                </div>
                <div className="chip-row">
                  <Badge tone={m.storage === 'freezer' ? 'neutral' : 'accent'}>
                    <Icon icon={m.storage === 'freezer' ? Snowflake : Refrigerator} size={14} /> {m.storage}
                  </Badge>
                  {FRESH_LABEL[f.state] && <Badge tone={f.state === 'vencida' ? 'error' : 'warn'}>{FRESH_LABEL[f.state]}</Badge>}
                </div>
              </div>
              <p className="muted num">Vence {dayLabel(m.expiresAt)}{next?.id === m.id ? ' · próxima a sair' : ''}</p>
              <p className="muted num clamp-2">{m.items.filter((i) => i.grams != null).map((i) => `${i.name} ${fmtTrim(i.grams as number)} g`).join(' · ')}</p>
              <div className="row">
                <Button icon={Check} onClick={() => void mark(m, 'consumida')}>Consumida</Button>
                <Button variant="quiet" icon={Trash2} aria-label="Descartar marmita" onClick={() => void mark(m, 'descartada')} />
                <CopyButton getText={() => label(m)} label="Etiqueta" />
              </div>
            </div>
            </SwipeRow>
          </Card>
        );
      })}
    </>
  );
}
