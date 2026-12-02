import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';

const KEY = 'anthropicApiKey';

/** Formato esperado de uma chave da Anthropic. */
export function isPlausibleApiKey(value: string): boolean {
  return /^sk-ant-[A-Za-z0-9_-]{20,}$/.test(value.trim());
}

/** Máscara para exibição: nunca devolve a chave inteira. */
export function maskApiKey(value: string): string {
  const v = value.trim();
  return `sk-ant-••••••••${v.slice(-4)}`;
}

export async function saveApiKey(value: string): Promise<void> {
  const v = value.trim();
  if (!isPlausibleApiKey(v)) throw new Error('Formato de chave inválido');
  await db.secrets.put({ key: KEY, value: v });
}

export async function getApiKey(): Promise<string | null> {
  return (await db.secrets.get(KEY))?.value ?? null;
}

export async function deleteApiKey(): Promise<void> {
  await db.secrets.delete(KEY);
}

/** Estado exibível da chave: só a máscara, nunca o valor. */
export function useApiKeyMask(): { loading: boolean; mask: string | null } {
  const r = useLiveQuery(async () => {
    const k = await getApiKey();
    return { mask: k ? maskApiKey(k) : null };
  }, []);
  return r ? { loading: false, mask: r.mask } : { loading: true, mask: null };
}
