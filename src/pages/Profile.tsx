import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings as SettingsIcon } from 'lucide-react';
import { db } from '../db/db';
import { ProfileSchema, type Profile as ProfileT } from '../db/schemas';
import { daysBetween, todayISO } from '../domain/dates';
import { assessPace } from '../domain/macros';
import { BULK_BF_NOTE_PCT, goalOf, GOAL_LABEL, PACE_PRESETS, type Goal } from '../domain/goal';
import { BODY_COMP_MAX_AGE_DAYS } from '../domain/energy';
import { fmt } from '../lib/format';
import { useProfileData } from '../lib/useProfileData';
import { Button, Card, CardTitle, Chip, NumberInput, Notice, PageHeader, Tabs, useSnackbar } from '../ui';
import { RestoreFlow } from '../components/RestoreFlow';
import { RestrictionsCard } from '../features/plan/RestrictionsCard';
import { FavoriteSuggestions } from '../features/plan/FavoriteSuggestions';
import { BodyCompCard } from './profile/BodyCompCard';
import { CalcCard, DietCompareCard, SummaryCard } from './profile/CalcCard';
import { WorkoutsCard } from './profile/WorkoutsCard';

interface Draft {
  goal: Goal;
  sex: 'M' | 'F';
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  baseFactor: number | null;
  trainingDiscount: number | null;
  trainingWindowDays: number | null;
  weeklyPacePct: number | null;
  proteinPerKg: number | null;
  fatFloorPerKg: number | null;
  currentDietKcal: number | null;
}

const EMPTY: Draft = {
  goal: 'cut',
  sex: 'M',
  age: null,
  heightCm: null,
  weightKg: null,
  baseFactor: 1.25,
  trainingDiscount: 0.75,
  trainingWindowDays: 28,
  weeklyPacePct: 0.6,
  proteinPerKg: 2,
  fatFloorPerKg: 0.8,
  currentDietKcal: null,
};

const MESSAGES: Record<string, string> = {
  age: 'Idade entre 14 e 100 anos.',
  heightCm: 'Altura entre 120 e 230 cm.',
  weightKg: 'Peso entre 30 e 300 kg.',
  baseFactor: 'Fator base entre 1,0 e 2,0.',
  trainingDiscount: 'Desconto entre 0 e 1 (0,75 = 25% a menos).',
  trainingWindowDays: 'Janela entre 7 e 90 dias.',
  weeklyPacePct: 'Ritmo entre 0 e 2% por semana.',
  proteinPerKg: 'Proteína entre 0,5 e 4 g/kg.',
  fatFloorPerKg: 'Gordura entre 0,3 e 2 g/kg.',
};

function fromProfile(p: ProfileT): Draft {
  return {
    goal: goalOf(p),
    sex: p.sex,
    age: p.age,
    heightCm: p.heightCm,
    weightKg: p.weightKg,
    baseFactor: p.baseFactor,
    trainingDiscount: p.trainingDiscount,
    trainingWindowDays: p.trainingWindowDays,
    weeklyPacePct: p.weeklyPacePct,
    proteinPerKg: p.proteinPerKg,
    fatFloorPerKg: p.fatFloorPerKg,
    currentDietKcal: p.currentDietKcal,
  };
}

export function Profile() {
  const { loading, profile, calc, workouts, bodyComps } = useProfileData();
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const loaded = useRef(false);
  const snack = useSnackbar();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && profile && !loaded.current) {
      setDraft(fromProfile(profile));
      loaded.current = true;
    }
    // Restaurar backup troca o perfil: recarrega o formulário.
    if (!loading && profile && loaded.current) setDraft(fromProfile(profile));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, profile?.updatedAt]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  async function save() {
    const candidate = {
      id: 'me' as const,
      goal: draft.goal,
      sex: draft.sex,
      age: draft.age ?? NaN,
      heightCm: draft.heightCm ?? NaN,
      weightKg: draft.weightKg ?? NaN,
      baseFactor: draft.baseFactor ?? NaN,
      trainingDiscount: draft.trainingDiscount ?? NaN,
      trainingWindowDays: draft.trainingWindowDays ?? NaN,
      weeklyPacePct: draft.weeklyPacePct ?? NaN,
      proteinPerKg: draft.proteinPerKg ?? NaN,
      fatFloorPerKg: draft.fatFloorPerKg ?? NaN,
      currentDietKcal: draft.currentDietKcal && draft.currentDietKcal > 0 ? draft.currentDietKcal : null,
      updatedAt: new Date().toISOString(),
    };
    const r = ProfileSchema.safeParse(candidate);
    if (!r.success) {
      const e: Record<string, string> = {};
      for (const issue of r.error.issues) {
        const key = String(issue.path[0]);
        e[key] = MESSAGES[key] ?? 'Valor inválido.';
      }
      setErrors(e);
      snack.show({ message: 'Revise os campos destacados.' });
      return;
    }
    setErrors({});
    await db.profile.put(r.data);
    await db.weights.put({ date: todayISO(), weightKg: r.data.weightKg, source: 'manual' });
    loaded.current = true;
    snack.show({ message: 'Perfil salvo.' });
  }

  const pace = draft.weeklyPacePct ?? 0;
  const level = assessPace(pace, draft.goal).level;
  const weeklyKg = ((draft.weightKg ?? 0) * pace) / 100;
  const bulk = draft.goal === 'bulk';
  const recentFat = bodyComps.find((b) => b.bodyFatPct != null && daysBetween(b.date, todayISO()) < BODY_COMP_MAX_AGE_DAYS)?.bodyFatPct ?? null;
  const highFatForBulk = bulk && recentFat != null && recentFat >= BULK_BF_NOTE_PCT[draft.sex];
  const presetIndex = pace <= 0 ? -1 : level === 'conservative' ? 0 : level === 'moderate' ? 1 : 2;

  function setGoal(g: Goal) {
    // Ao trocar de objetivo o ritmo de partida muda (0,6% de perda não faz sentido como ganho).
    setDraft((d) => ({ ...d, goal: g, weeklyPacePct: g === 'bulk' ? 0.3 : g === 'cut' ? 0.6 : d.weeklyPacePct }));
  }

  return (
    <>
      <PageHeader
        title="Perfil"
        subtitle="Dados, ritmo e metas"
        action={<Button variant="secondary" icon={SettingsIcon} aria-label="Configurações" onClick={() => navigate('/config')} />}
      />

      {profile && calc && (
        <>
          <SummaryCard calc={calc} />
          {profile.currentDietKcal != null && <DietCompareCard calc={calc} dietKcal={profile.currentDietKcal} />}
        </>
      )}

      {!loading && !profile && (
        <Card>
          <div className="stack">
            <CardTitle hint="Preencha abaixo, ou restaure um backup que você já tenha.">Primeiros passos</CardTitle>
            <RestoreFlow label="Restaurar backup / importar perfil" />
          </div>
        </Card>
      )}

      <Card>
        <div className="stack">
          <CardTitle>Seus dados</CardTitle>
          <Tabs
            ariaLabel="Sexo"
            value={draft.sex}
            onChange={(v) => set('sex', v)}
            options={[
              { value: 'M', label: 'Masculino' },
              { value: 'F', label: 'Feminino' },
            ]}
          />
          <div className="grid-2">
            <NumberInput label="Idade" unit="anos" value={draft.age} onChange={(v) => set('age', v)} error={errors.age} />
            <NumberInput label="Altura" unit="cm" value={draft.heightCm} onChange={(v) => set('heightCm', v)} error={errors.heightCm} />
          </div>
          <NumberInput label="Peso atual" unit="kg" value={draft.weightKg} onChange={(v) => set('weightKg', v)} error={errors.weightKg} />
        </div>
      </Card>

      <Card>
        <div className="stack">
          <CardTitle hint={draft.goal === 'maintain' ? 'Meta de calorias igual ao gasto estimado.' : bulk ? 'Ganho semanal em % do peso corporal. É uma faixa, não uma promessa.' : 'Perda semanal em % do peso corporal. É uma faixa, não uma promessa.'}>Objetivo e ritmo</CardTitle>
          <Tabs<Goal>
            ariaLabel="Objetivo"
            value={draft.goal}
            onChange={setGoal}
            options={(['cut', 'maintain', 'bulk'] as Goal[]).map((g) => ({ value: g, label: GOAL_LABEL[g] }))}
          />
          {draft.goal !== 'maintain' && (
            <>
              <div className="chip-row">
                {PACE_PRESETS[draft.goal].map((c, i) => (
                  <Chip key={c.pct} selected={i === presetIndex} onClick={() => set('weeklyPacePct', c.pct)}>
                    {c.label}
                  </Chip>
                ))}
              </div>
              <NumberInput
                label="Ritmo exato"
                unit="% / sem"
                value={draft.weeklyPacePct}
                onChange={(v) => set('weeklyPacePct', v)}
                error={errors.weeklyPacePct}
                hint={weeklyKg > 0 ? `≈ ${fmt(weeklyKg, 2)} kg ${bulk ? 'de ganho' : 'de perda'} por semana com o peso informado.` : undefined}
              />
              {highFatForBulk && <Notice tone="info">Seu % de gordura mais recente é {fmt(recentFat as number, 1)}%. Com gordura mais alta, ganhar massa tende a render mais gordura junto; com gordura mais baixa e um superávit pequeno o ganho fica mais limpo. A escolha é sua.</Notice>}
              {level === 'too-aggressive' && <Notice tone="warn">{bulk ? 'Acima de 0,5% por semana a maior parte do ganho tende a ser gordura.' : 'Acima de 1% por semana o risco de perder massa magra é alto.'}</Notice>}
            </>
          )}
        </div>
      </Card>

      <Card>
        <div className="stack">
          <CardTitle hint="Valores de partida editáveis.">Ajustes do cálculo</CardTitle>
          <NumberInput
            label="Fator base de rotina"
            value={draft.baseFactor}
            onChange={(v) => set('baseFactor', v)}
            error={errors.baseFactor}
            hint="1,2 a 1,3: o treino entra separado."
          />
          <div className="grid-2">
            <NumberInput label="Proteína" unit="g/kg" value={draft.proteinPerKg} onChange={(v) => set('proteinPerKg', v)} error={errors.proteinPerKg} />
            <NumberInput label="Gordura (piso)" unit="g/kg" value={draft.fatFloorPerKg} onChange={(v) => set('fatFloorPerKg', v)} error={errors.fatFloorPerKg} />
          </div>
          <div className="grid-2">
            <NumberInput
              label="Desconto da pulseira"
              value={draft.trainingDiscount}
              onChange={(v) => set('trainingDiscount', v)}
              error={errors.trainingDiscount}
              hint="0,75 = 25% a menos."
            />
            <NumberInput label="Janela de treino" unit="dias" value={draft.trainingWindowDays} onChange={(v) => set('trainingWindowDays', v)} error={errors.trainingWindowDays} />
          </div>
          <NumberInput
            label="Total da dieta atual (opcional)"
            unit="kcal"
            value={draft.currentDietKcal}
            onChange={(v) => set('currentDietKcal', v)}
            hint="Quando o plano for importado, este valor virá dele."
          />
          <Button variant="primary" size="lg" block onClick={() => void save()}>
            Salvar perfil
          </Button>
        </div>
      </Card>

      {profile && calc && <CalcCard profile={profile} calc={calc} />}

      <RestrictionsCard />
      <FavoriteSuggestions />
      {(profile || workouts.length > 0) && <WorkoutsCard workouts={workouts} calc={calc} weightKg={profile?.weightKg ?? null} />}
      {(profile || bodyComps.length > 0) && <BodyCompCard bodyComps={bodyComps} />}
    </>
  );
}
