import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';

export type TextSize = 'small' | 'normal' | 'large';

export interface SettingsShape {
  model: string;
  lastBackupAt: string | null;
  textSize: TextSize;
}

export const DEFAULT_MODEL = 'claude-haiku-5-5';

export const SETTING_DEFAULTS: SettingsShape = {
  model: DEFAULT_MODEL,
  lastBackupAt: null,
  textSize: 'normal',
};

export async function getSetting<K extends keyof SettingsShape>(key: K): Promise<SettingsShape[K]> {
  const row = await db.settings.get(key);
  return (row ? row.value : SETTING_DEFAULTS[key]) as SettingsShape[K];
}

export async function setSetting<K extends keyof SettingsShape>(key: K, value: SettingsShape[K]): Promise<void> {
  await db.settings.put({ key, value });
}

/** Valor reativo de uma configuração (usa o padrão enquanto carrega). */
export function useSetting<K extends keyof SettingsShape>(key: K): SettingsShape[K] {
  const v = useLiveQuery(async () => {
    const row = await db.settings.get(key);
    return { value: (row ? row.value : SETTING_DEFAULTS[key]) as SettingsShape[K] };
  }, [key]);
  return v ? v.value : SETTING_DEFAULTS[key];
}
