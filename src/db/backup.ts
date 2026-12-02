import { z } from 'zod';
import { db } from './db';
import { BACKUP_TABLES, SCHEMA_VERSION, type BackupTableName } from './schemas';
import { setSetting } from './settings';

export const BACKUP_APP_ID = 'macros-app';
export const BACKUP_REMINDER_DAYS = 7;

const TABLE_NAMES = Object.keys(BACKUP_TABLES) as BackupTableName[];

export interface BackupFile {
  app: typeof BACKUP_APP_ID;
  schemaVersion: number;
  exportedAt: string;
  tables: Record<BackupTableName, unknown[]>;
}

/** Monta o backup com todas as tabelas (exceto segredos). */
export async function buildBackup(now = new Date()): Promise<BackupFile> {
  const tables = {} as Record<BackupTableName, unknown[]>;
  for (const name of TABLE_NAMES) {
    tables[name] = await db.table(name).toArray();
  }
  return { app: BACKUP_APP_ID, schemaVersion: SCHEMA_VERSION, exportedAt: now.toISOString(), tables };
}

export async function exportBackupJson(now = new Date()): Promise<string> {
  const data = await buildBackup(now);
  await setSetting('lastBackupAt', now.toISOString());
  return JSON.stringify(data, null, 2);
}

const EnvelopeSchema = z.object({
  app: z.literal(BACKUP_APP_ID),
  schemaVersion: z.number().int().min(1),
  exportedAt: z.string(),
  tables: z.record(z.string(), z.array(z.unknown())),
});

export type ParseResult = { ok: true; file: BackupFile } | { ok: false; error: string };

/** Valida JSON de backup: app, versão e cada linha de cada tabela. Não grava nada. */
export function parseBackup(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'O arquivo não é um JSON válido.' };
  }
  const env = EnvelopeSchema.safeParse(raw);
  if (!env.success) return { ok: false, error: 'Arquivo não reconhecido: não é um backup do Macros.' };
  if (env.data.schemaVersion > SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Backup de versão mais nova (${env.data.schemaVersion}) que este app (${SCHEMA_VERSION}). Atualize o app e tente de novo.`,
    };
  }
  const tables = {} as Record<BackupTableName, unknown[]>;
  for (const name of Object.keys(env.data.tables)) {
    if (!(name in BACKUP_TABLES)) return { ok: false, error: `Tabela desconhecida no backup: "${name}".` };
  }
  for (const name of TABLE_NAMES) {
    const rows = env.data.tables[name] ?? [];
    const schema = BACKUP_TABLES[name];
    const out: unknown[] = [];
    for (let i = 0; i < rows.length; i++) {
      const r = schema.safeParse(rows[i]);
      if (!r.success) {
        return { ok: false, error: `Dados inválidos em "${name}" (linha ${i + 1}): ${r.error.issues[0]?.message ?? 'erro'}.` };
      }
      out.push(r.data);
    }
    tables[name] = out;
  }
  return { ok: true, file: { ...env.data, app: BACKUP_APP_ID, tables } };
}

/** Substitui TODOS os dados locais pelo conteúdo do backup (atômico). A chave da IA é preservada. */
export async function restoreBackup(file: BackupFile): Promise<void> {
  await db.transaction('rw', db.tables.filter((t) => t.name !== 'secrets'), async () => {
    for (const name of TABLE_NAMES) {
      const table = db.table(name);
      await table.clear();
      if (file.tables[name].length) await table.bulkPut(file.tables[name]);
    }
  });
}

/** Dias desde o último backup (null se nunca). */
export function daysSinceBackup(lastBackupAt: string | null, now = new Date()): number | null {
  if (!lastBackupAt) return null;
  const ms = now.getTime() - new Date(lastBackupAt).getTime();
  return Math.floor(ms / 86_400_000);
}

export function backupReminderDue(lastBackupAt: string | null, hasData: boolean, now = new Date()): boolean {
  if (!hasData) return false;
  const d = daysSinceBackup(lastBackupAt, now);
  return d == null || d > BACKUP_REMINDER_DAYS;
}
