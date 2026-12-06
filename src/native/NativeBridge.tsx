import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { exportBackupJson } from '../db/backup';
import { useActivePlan, resolveDayMeal, useDayMeals } from '../db/planRepo';
import { todayISO } from '../domain/dates';
import { dayTotals } from '../domain/diary';
import { useDay, useMeals } from '../features/diary/useDiary';
import { useProfileData } from '../lib/useProfileData';
import { isNativeApp, liveActivityEnabled, postNative } from './bridge';
import { nextMeal, type TodaySummary } from './nextMeal';

const BACKUP_KEY = 'imacros.nativeBackupDate';

/** Manda ao app de iPhone o resumo de hoje (Live Activity) e um backup por dia. Não desenha nada. */
export function NativeBridge() {
  return isNativeApp() ? <Bridge /> : null;
}

function Bridge() {
  const [now, setNow] = useState(() => new Date());
  const [live, setLive] = useState(liveActivityEnabled);
  const today = todayISO(now);
  const data = useDay(today);
  const meals = useMeals();
  const { plan } = useActivePlan();
  const dayMeals = useDayMeals(today);
  const { calc } = useProfileData();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // A barra de abas nativa marca a aba certa e manda trocar de tela por aqui.
  useEffect(() => {
    postNative({ type: 'route', path: pathname });
  }, [pathname]);
  useEffect(() => {
    const w = window as unknown as { imacrosNavigate?: (to: unknown) => void };
    w.imacrosNavigate = (to) => {
      if (typeof to !== 'string' || !to.startsWith('/')) return;
      if (to === window.location.hash.slice(1) || (to === '/' && !window.location.hash.slice(1))) {
        document.querySelector('.shell__main')?.scrollTo({ top: 0, behavior: 'smooth' });
      } else navigate(to);
    };
    return () => {
      delete w.imacrosNavigate;
    };
  }, [navigate]);

  // O horário anda: a próxima refeição muda sem nenhum toque.
  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = window.setInterval(tick, 60_000);
    const onVisible = () => document.visibilityState === 'visible' && tick();
    const onLive = () => setLive(liveActivityEnabled());
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('imacros-live-activity', onLive);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('imacros-live-activity', onLive);
    };
  }, []);

  const summary = useMemo<TodaySummary | null>(() => {
    if (!data || !meals) return null;
    const eaten = dayTotals(data.entries);
    const done = new Set(data.entries.map((e) => e.mealId));
    if (plan) {
      for (const pm of plan.meals) {
        const r = resolveDayMeal(pm, dayMeals.get(pm.id));
        if (r.eaten || r.skipped) done.add(pm.id);
      }
    }
    const next = nextMeal(meals, done, now.getHours() * 60 + now.getMinutes());
    return {
      date: today,
      kcalEaten: Math.round(eaten.kcal),
      kcalTarget: calc ? Math.round(calc.pace.target) : null,
      proteinEaten: Math.round(eaten.proteinG),
      proteinTarget: calc ? Math.round(calc.macros.proteinG) : null,
      next: next ? { id: next.id, name: next.name, time: next.time } : null,
    };
  }, [data, meals, plan, dayMeals, calc, now, today]);

  const key = JSON.stringify(summary) + live;
  useEffect(() => {
    if (summary) postNative({ type: 'today', summary, liveActivity: live });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Um backup por dia guardado pelo app (Arquivos > C.A.I.): protege os dados se o iOS limpar a WebView.
  useEffect(() => {
    if (localStorage.getItem(BACKUP_KEY) === today) return;
    void exportBackupJson().then((text) => {
      postNative({ type: 'backup', filename: `macros-backup-${today}.json`, text });
      localStorage.setItem(BACKUP_KEY, today);
    });
  }, [today]);

  return null;
}
