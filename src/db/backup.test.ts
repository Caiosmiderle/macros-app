import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { backupReminderDue, buildBackup, daysSinceBackup, exportBackupJson, parseBackup, restoreBackup } from './backup';
import { db } from './db';
import { deleteApiKey, getApiKey, isPlausibleApiKey, maskApiKey, saveApiKey } from './secrets';
import { SCHEMA_VERSION } from './schemas';
import { getSetting, setSetting } from './settings';

const profile = {
  id: 'me' as const, sex: 'M' as const, age: 30, heightCm: 180, weightKg: 80, baseFactor: 1.2,
  trainingDiscount: 0.75, trainingWindowDays: 28, weeklyPacePct: 0.6, proteinPerKg: 2, fatFloorPerKg: 0.8,
  currentDietKcal: null, updatedAt: '2026-12-01T10:00:00.000Z',
};
const KEY = 'sk-ant-api03-ABCDEFGHIJKLMNOPQRSTUVWXYZ-1234';

beforeEach(async () => {
  for (const t of db.tables) await t.clear();
});

describe('backup', () => {
  it('exporta e restaura ida e volta', async () => {
    await db.profile.put(profile);
    await db.weights.put({ date: '2026-12-01', weightKg: 80 });
    await db.workouts.add({ date: '2026-12-01', type: 'Musculação', durationMin: 50, kcalBand: 300, distanceKm: null, source: 'manual' });
    const json = await exportBackupJson(new Date('2026-12-02T12:00:00Z'));
    for (const t of db.tables) await t.clear();
    const parsed = parseBackup(json);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    await restoreBackup(parsed.file);
    expect(await db.profile.get('me')).toMatchObject({ age: 30 });
    expect(await db.weights.count()).toBe(1);
    expect(await db.workouts.count()).toBe(1);
  });

  it('a chave da IA nunca entra no backup e sobrevive à restauração', async () => {
    await saveApiKey(KEY);
    await db.profile.put(profile);
    const json = await exportBackupJson();
    expect(json).not.toContain(KEY);
    expect(json).not.toContain('sk-ant');
    expect(Object.keys((await buildBackup()).tables)).not.toContain('secrets');
    const parsed = parseBackup(json);
    if (!parsed.ok) throw new Error('parse');
    await restoreBackup(parsed.file);
    expect(await getApiKey()).toBe(KEY);
  });

  it('exportar registra a data do último backup', async () => {
    await exportBackupJson(new Date('2026-12-02T12:00:00Z'));
    expect(await getSetting('lastBackupAt')).toBe('2026-12-02T12:00:00.000Z');
  });

  it('rejeita JSON inválido, outro app e versão futura', () => {
    expect(parseBackup('{{{').ok).toBe(false);
    expect(parseBackup(JSON.stringify({ foo: 1 })).ok).toBe(false);
    const future = { app: 'macros-app', schemaVersion: SCHEMA_VERSION + 1, exportedAt: 'x', tables: {} };
    const r = parseBackup(JSON.stringify(future));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/mais nova/);
  });

  it('rejeita linha inválida e tabela desconhecida, sem gravar nada', async () => {
    await db.profile.put(profile);
    const bad = { app: 'macros-app', schemaVersion: 1, exportedAt: 'x', tables: { profile: [{ id: 'me', sex: 'X' }] } };
    const r = parseBackup(JSON.stringify(bad));
    expect(r.ok).toBe(false);
    const unk = { app: 'macros-app', schemaVersion: 1, exportedAt: 'x', tables: { secrets: [] } };
    expect(parseBackup(JSON.stringify(unk)).ok).toBe(false);
    expect(await db.profile.get('me')).toBeTruthy();
  });

  it('aceita backup parcial (tabelas ausentes viram vazias)', () => {
    const r = parseBackup(JSON.stringify({ app: 'macros-app', schemaVersion: 1, exportedAt: 'x', tables: { weights: [{ date: '2026-12-01', weightKg: 80 }] } }));
    expect(r.ok).toBe(true);
  });

  it('restaurar substitui tudo (não mistura com dados antigos)', async () => {
    await db.weights.put({ date: '2026-01-01', weightKg: 99 });
    const r = parseBackup(JSON.stringify({ app: 'macros-app', schemaVersion: 1, exportedAt: 'x', tables: { weights: [{ date: '2026-12-01', weightKg: 80 }] } }));
    if (!r.ok) throw new Error('parse');
    await restoreBackup(r.file);
    expect((await db.weights.toArray()).map((w) => w.date)).toEqual(['2026-12-01']);
  });
});

describe('lembrete de backup', () => {
  const now = new Date('2026-12-10T12:00:00Z');
  it('conta dias', () => {
    expect(daysSinceBackup('2026-12-03T12:00:00Z', now)).toBe(7);
    expect(daysSinceBackup(null, now)).toBeNull();
  });
  it('não avisa sem dados', () => expect(backupReminderDue(null, false, now)).toBe(false));
  it('avisa se nunca fez backup e há dados', () => expect(backupReminderDue(null, true, now)).toBe(true));
  it('7 dias ainda não avisa; 8 dias avisa', () => {
    expect(backupReminderDue('2026-12-03T12:00:00Z', true, now)).toBe(false);
    expect(backupReminderDue('2026-12-02T12:00:00Z', true, now)).toBe(true);
  });
});

describe('chave da IA', () => {
  it('valida formato e mascara sem expor o valor', () => {
    expect(isPlausibleApiKey(KEY)).toBe(true);
    expect(isPlausibleApiKey('abc')).toBe(false);
    const m = maskApiKey(KEY);
    expect(m.endsWith('1234')).toBe(true);
    expect(m).not.toContain('ABCDEFGH');
  });
  it('recusa salvar formato inválido; apagar remove', async () => {
    await expect(saveApiKey('xx')).rejects.toThrow();
    await saveApiKey(KEY);
    await deleteApiKey();
    expect(await getApiKey()).toBeNull();
  });
  it('configurações têm padrão', async () => {
    expect(await getSetting('model')).toBe('claude-haiku-5-5');
    await setSetting('model', 'claude-sonnet-5-5');
    expect(await getSetting('model')).toBe('claude-sonnet-5-5');
  });
});
