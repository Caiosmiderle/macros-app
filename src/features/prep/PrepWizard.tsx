import { useEffect, useState } from 'react';
import { fmt, fmtWeight } from '../../lib/format';
import { BottomSheet, Button, Checkbox, DigitSwap, Notice } from '../../ui';

export interface WizardStep {
  key: string;
  name: string;
  rawG: number;
  servedG: number;
  /** true = não cozinha (cru e servido são iguais). */
  noCook: boolean;
  factorText: string;
  missingFactor: boolean;
}

export interface WizardPot {
  title: string;
  count: number;
  lines: string[];
}

interface Props {
  open: boolean;
  onClose: () => void;
  steps: WizardStep[];
  separated: Set<string>;
  onToggle: (key: string, v: boolean) => void;
  pots: WizardPot[];
  onCook: () => void;
  canCook: boolean;
}

/** Passo a passo da panela: um ingrediente por tela, depois o peso de cada pote. A mesma marcação da ficha. */
export function PrepWizard({ open, onClose, steps, separated, onToggle, pots, onCook, canCook }: Props) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (open) setI(0);
  }, [open]);
  const total = steps.length + 1; // + passo dos potes
  const last = i >= steps.length;
  const step = last ? null : steps[Math.min(i, steps.length - 1)];

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Passo a passo"
      footer={
        <>
          <Button onClick={() => setI((n) => Math.max(0, n - 1))} disabled={i === 0}>
            Voltar
          </Button>
          {last ? (
            <Button
              variant="primary"
              disabled={!canCook}
              onClick={() => {
                onClose();
                onCook();
              }}
            >
              Cozinhei
            </Button>
          ) : (
            <Button variant="primary" onClick={() => setI((n) => Math.min(total - 1, n + 1))}>
              Próximo
            </Button>
          )}
        </>
      }
    >
      <div className="stack">
        <p className="muted num">
          Passo <DigitSwap value={i + 1} /> de {total}
        </p>
        <div className="wizard__bar" aria-hidden="true">
          <span style={{ width: `${((i + 1) / total) * 100}%` }} />
        </div>
        <div key={i} className="wizard__step stack">
          {step ? (
            <>
              <h3 className="wizard__title">{step.name}</h3>
              <p className="big-num num">{fmtWeight(step.rawG)}</p>
              <p className="muted">{step.noCook ? 'Pese direto, não cozinha.' : `de ingrediente cru. Rende ${fmtWeight(step.servedG)} cozido (${step.factorText}).`}</p>
              {step.missingFactor && <Notice tone="warn">Sem fator de cocção para este ingrediente: confira o peso cozido ao final.</Notice>}
              <div className="row">
                <Checkbox checked={separated.has(step.key)} label={`${separated.has(step.key) ? 'Desmarcar' : 'Marcar'} ${step.name} como separado`} onChange={(v) => onToggle(step.key, v)} />
                <span className={separated.has(step.key) ? 'struck' : ''}>Já separei</span>
              </div>
            </>
          ) : (
            <>
              <h3 className="wizard__title">Peso de cada pote</h3>
              <p className="muted">Pese cada pote: é isso que mantém os macros reais iguais aos do plano.</p>
              {pots.map((p) => (
                <div key={p.title} className="stack stack--tight">
                  <p className="strong">
                    {p.title} <span className="muted">× {fmt(p.count)}</span>
                  </p>
                  {p.lines.map((l) => (
                    <p key={l} className="num">
                      {l}
                    </p>
                  ))}
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}
