import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import type { ChatMessage, Preference, Proposal } from './schemas';
import { setSetting } from './settings';

export async function addMessage(m: Omit<ChatMessage, 'id' | 'createdAt'>): Promise<number> {
  return (await db.chatMessages.add({ ...m, createdAt: new Date().toISOString() })) as number;
}

export function useMessages(): ChatMessage[] {
  return useLiveQuery(() => db.chatMessages.orderBy('id').toArray(), []) ?? [];
}

/** "Nova conversa": apaga o histórico e o resumo. As preferências ficam (memória do agente). */
export async function clearChat(): Promise<void> {
  await db.chatMessages.clear();
  await setSetting('chatSummary', '');
  await setSetting('chatSummarizedUpTo', 0);
}

export function usePreferences(): Preference[] {
  return useLiveQuery(() => db.preferences.orderBy('id').toArray(), []) ?? [];
}

/** Salva uma preferência (sem duplicar o mesmo texto). */
export async function savePreference(p: Pick<Preference, 'kind' | 'text'>): Promise<{ saved: boolean; id: number }> {
  const text = p.text.trim();
  const same = (await db.preferences.where('kind').equals(p.kind).toArray()).find((x) => x.text.toLowerCase() === text.toLowerCase());
  if (same?.id != null) return { saved: false, id: same.id };
  const id = (await db.preferences.add({ kind: p.kind, text, createdAt: new Date().toISOString() })) as number;
  return { saved: true, id };
}

export async function removePreference(id: number): Promise<void> {
  await db.preferences.delete(id);
}

export function useProposals(ids: string[]): Map<string, Proposal> {
  const rows = useLiveQuery(async (): Promise<(Proposal | undefined)[]> => (ids.length ? await db.proposals.bulkGet(ids) : []), [ids.join(',')]) ?? [];
  return new Map(rows.filter((r): r is Proposal => !!r).map((r) => [r.id, r]));
}
