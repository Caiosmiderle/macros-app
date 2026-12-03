import type { Profile } from '../../db/schemas';
import type { ProfileCalc } from '../../domain/profileCalc';
import { phaseFromCalories, PHASE_LABEL } from '../../domain/goal';
import { fmt, fmtSigned } from '../../lib/format';
import { Badge, Card, CardTitle, Notice } from '../../ui';

function Step({ label, formula, value }: { label: string; formula?: string; value: string }) {
  return (
    <div className="calc-step">
      <div className="grow">
        <p className="calc-step__label">{label}</p>
        {formula && <p className="calc-step__formula num">{formula}</p>}
      </div>
      <p className="calc-step__value num">{value}</p>
    </div>
  );
}

export function CalcCard({ profile: p, calc }: { profile: Profile; calc: ProfileCalc }) {
  const { basal, training, expenditure, pace, macros } = calc;
  const basalFormula =
    basal.method === 'katch-mcardle'
      ? `370 + 21,6 × ${fmt(basal.leanMassKg ?? 0, 1)} kg de massa magra`
      : `10 × ${fmt(p.weightKg, 1)} + 6,25 × ${fmt(p.heightCm)} − 5 × ${p.age} ${p.sex === 'M' ? '+ 5' : '− 161'}`;
  const bulk = calc.goal === 'bulk';
  const maintain = calc.goal === 'maintain';
  const carbFormula = `(${fmt(pace.target)} − 4 × ${fmt(macros.proteinG)} − 9 × ${fmt(macros.fatG)}) ÷ 4`;

  return (
    <Card>
      <div className="stack">
        <CardTitle hint="Cada número vem de uma conta determinística, nunca da IA.">Seu cálculo, passo a passo</CardTitle>

        <div>
          <Step
            label={`1. Basal (${basal.method === 'katch-mcardle' ? 'Katch-McArdle' : 'Mifflin-St Jeor'})`}
            formula={basalFormula}
            value={`${fmt(basal.bmr)} kcal`}
          />
          <Step
            label="2. Rotina (basal × fator base)"
            formula={`${fmt(basal.bmr)} × ${fmt(p.baseFactor, 2)}`}
            value={`${fmt(expenditure.routine)} kcal`}
          />
          <Step
            label="3. Treino líquido × desconto"
            formula={`${fmt(training.avgPerDay)} kcal/dia × ${fmt(p.trainingDiscount, 2)} · ${training.sessionsInWindow} treinos em ${training.windowDays} dias`}
            value={`${fmt(expenditure.training)} kcal`}
          />
          <Step label="4. Gasto total estimado" formula="rotina + treino" value={`${fmt(expenditure.total)} kcal`} />
          <Step
            label={maintain ? '5. Manutenção (sem déficit nem superávit)' : bulk ? '5. Superávit pelo ritmo' : '5. Déficit pelo ritmo'}
            formula={maintain ? 'objetivo: manter o peso' : `${fmt(p.weightKg, 1)} kg × ${fmt(p.weeklyPacePct, 2)}% × 7700 ÷ 7 · ${fmt(Math.abs(pace.weeklyKg), 2)} kg/sem`}
            value={`${fmtSigned(-pace.deficit)} kcal`}
          />
          <Step label="6. Meta de kcal do dia" formula={bulk ? 'gasto total + superávit' : 'gasto total − déficit'} value={`${fmt(pace.target)} kcal`} />
          <Step label="7. Proteína" formula={`${fmt(p.proteinPerKg, 1)} g/kg × ${fmt(p.weightKg, 1)} kg`} value={`${fmt(macros.proteinG)} g`} />
          <Step label="8. Gordura (piso)" formula={`${fmt(p.fatFloorPerKg, 1)} g/kg × ${fmt(p.weightKg, 1)} kg`} value={`${fmt(macros.fatG)} g`} />
          <Step label="9. Carboidrato (o resto)" formula={carbFormula} value={`${fmt(macros.carbG)} g`} />
        </div>

        <div className="grid-3">
          <div className="macro-stat macro-stat--protein">
            <span className="macro-stat__name"><span className="macro-stat__dot" />Proteína</span>
            <span className="mid-num num">{fmt(macros.proteinG)} g</span>
          </div>
          <div className="macro-stat macro-stat--carb">
            <span className="macro-stat__name"><span className="macro-stat__dot" />Carbo</span>
            <span className="mid-num num">{fmt(macros.carbG)} g</span>
          </div>
          <div className="macro-stat macro-stat--fat">
            <span className="macro-stat__name"><span className="macro-stat__dot" />Gordura</span>
            <span className="mid-num num">{fmt(macros.fatG)} g</span>
          </div>
        </div>

        <div className="row">
          <Badge tone={calc.paceAssessment.level === 'moderate' || calc.paceAssessment.level === 'conservative' ? 'accent' : 'warn'}>
            {maintain ? 'Manutenção' : `Ritmo ${calc.paceAssessment.label.toLowerCase()}`}
          </Badge>
          <span className="muted">{maintain ? 'peso estável' : `≈ ${fmt(Math.abs(pace.weeklyKg), 2)} kg ${bulk ? 'de ganho' : 'de perda'} por semana`}</span>
        </div>

        {calc.warnings.map((w) => (
          <Notice key={w} tone="warn">
            {w}
          </Notice>
        ))}
      </div>
    </Card>
  );
}

export function DietCompareCard({ calc, dietKcal }: { calc: ProfileCalc; dietKcal: number }) {
  const d = calc.diet;
  if (!d) return null;
  const tdee = calc.expenditure.total;
  const { phase } = phaseFromCalories(dietKcal, tdee);
  const abs = Math.abs(d.diff);
  const sentence =
    phase === 'maintain'
      ? `Sua dieta atual (${fmt(dietKcal)} kcal) está praticamente no seu gasto estimado de ${fmt(tdee)} kcal: manutenção.`
      : `Sua dieta atual (${fmt(dietKcal)} kcal) está ${fmt(abs)} kcal ${d.diff < 0 ? 'abaixo' : 'acima'} do seu gasto estimado de ${fmt(tdee)} kcal: ${phase === 'cut' ? 'déficit' : 'superávit'}, cerca de ${fmt(Math.abs(d.weeklyKg), 2)} kg por semana (${fmt(Math.abs(d.weeklyPct), 2)}% do peso).`;
  const vsTarget = dietKcal - calc.pace.target;
  const mismatch = phase !== calc.goal;
  return (
    <Card>
      <div className="stack">
        <div className="row row--spread">
          <CardTitle hint="A fase vem das calorias: dieta comparada ao gasto estimado, não do objetivo escolhido.">Fase atual pelas calorias</CardTitle>
          <Badge tone={phase === 'maintain' ? 'accent' : 'neutral'}>{PHASE_LABEL[phase]}</Badge>
        </div>
        <p>{sentence}</p>
        <p className="muted">
          Em relação à meta do ritmo escolhido ({fmt(calc.pace.target)} kcal): {fmtSigned(vsTarget)} kcal.
        </p>
        {mismatch && (
          <Notice tone="info">
            {`Objetivo escolhido: ${PHASE_LABEL[calc.goal]}. Pelas calorias da dieta atual você está em ${PHASE_LABEL[phase]}. ${
              calc.goal === 'bulk' ? `Para estar em bulk a dieta precisa passar do gasto (a meta do seu ritmo é ${fmt(calc.pace.target)} kcal).` : calc.goal === 'cut' ? `Para estar em cut a dieta precisa ficar abaixo do gasto (a meta do seu ritmo é ${fmt(calc.pace.target)} kcal).` : `Para manter, a dieta precisa ficar perto do gasto (${fmt(tdee)} kcal).`
            }`}
          </Notice>
        )}
      </div>
    </Card>
  );
}

/** Resumo no topo do Perfil: a meta do dia e os macros, antes dos detalhes. */
export function SummaryCard({ calc }: { calc: ProfileCalc }) {
  const { pace, macros } = calc;
  return (
    <Card>
      <div className="stack">
        <div className="row row--spread">
          <div>
            <p className="muted">Meta do dia</p>
            <p className="big-num num">{fmt(pace.target)}<span className="muted"> kcal</span></p>
          </div>
          <div className="align-right">
            <p className="muted">Gasto estimado</p>
            <p className="mid-num num">{fmt(calc.expenditure.total)}</p>
          </div>
        </div>
        <div className="grid-3">
          <div className="macro-stat macro-stat--protein">
            <span className="macro-stat__name"><span className="macro-stat__dot" />Proteína</span>
            <span className="strong num">{fmt(macros.proteinG)} g</span>
          </div>
          <div className="macro-stat macro-stat--carb">
            <span className="macro-stat__name"><span className="macro-stat__dot" />Carbo</span>
            <span className="strong num">{fmt(macros.carbG)} g</span>
          </div>
          <div className="macro-stat macro-stat--fat">
            <span className="macro-stat__name"><span className="macro-stat__dot" />Gordura</span>
            <span className="strong num">{fmt(macros.fatG)} g</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
