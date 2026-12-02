import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, NotebookPen, UserRound } from 'lucide-react';
import { addDays, todayISO } from '../domain/dates';
import { formatDateLong, fmt } from '../lib/format';
import { useProfileData } from '../lib/useProfileData';
import { Bar, Button, Card, EmptyState, Ring } from '../ui';

export function Today() {
  const [day, setDay] = useState(todayISO());
  const { loading, calc } = useProfileData();
  const navigate = useNavigate();
  const isToday = day === todayISO();
  const label = formatDateLong(day);

  return (
    <>
      <div className="day-selector">
        <Button variant="ghost" icon={ChevronLeft} aria-label="Dia anterior" onClick={() => setDay(addDays(day, -1))} />
        <div className="day-selector__label">
          <h1 className="page-head__title">{isToday ? 'Hoje' : label.split(',')[0]}</h1>
          <p className="muted">{label}</p>
        </div>
        <Button variant="ghost" icon={ChevronRight} aria-label="Próximo dia" onClick={() => setDay(addDays(day, 1))} />
      </div>

      {!loading && !calc && (
        <Card>
          <EmptyState
            icon={UserRound}
            title="Comece pelo seu perfil"
            text="Informe seus dados para calcular a meta de kcal e macros do dia."
            action={
              <Button variant="primary" size="lg" onClick={() => navigate('/perfil')}>
                Abrir perfil
              </Button>
            }
          />
        </Card>
      )}

      {calc && (
        <>
          <Card>
            <div className="stack stack--loose">
              <Ring value={0} max={calc.pace.target} ariaLabel={`Meta de ${fmt(calc.pace.target)} kcal`}>
                <span className="big-num num">{fmt(calc.pace.target)}</span>
                <span className="muted">kcal restantes</span>
              </Ring>
              <div className="grid-2">
                <div className="macro-stat">
                  <span className="macro-stat__name">Meta</span>
                  <span className="strong num">{fmt(calc.pace.target)} kcal</span>
                </div>
                <div className="macro-stat">
                  <span className="macro-stat__name">Comido</span>
                  <span className="strong num">0 kcal</span>
                </div>
              </div>
              <div className="stack">
                <Bar kind="protein" label="Proteína" value={0} max={calc.macros.proteinG} />
                <Bar kind="carb" label="Carboidrato" value={0} max={calc.macros.carbG} />
                <Bar kind="fat" label="Gordura" value={0} max={calc.macros.fatG} />
              </div>
            </div>
          </Card>
          <Card>
            <EmptyState
              icon={NotebookPen}
              title="Diário em breve"
              text="Marcar refeições e adicionar alimentos chega na próxima fase. As metas acima já vêm do seu perfil."
            />
          </Card>
        </>
      )}
    </>
  );
}
