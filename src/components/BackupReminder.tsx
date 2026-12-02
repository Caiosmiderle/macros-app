import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { backupReminderDue, daysSinceBackup } from '../db/backup';
import { useSetting } from '../db/settings';
import { Button, Notice } from '../ui';

/** Lembrete discreto: só aparece com dados salvos e mais de 7 dias sem backup. */
export function BackupReminder() {
  const last = useSetting('lastBackupAt');
  const hasData = useLiveQuery(async () => (await db.profile.count()) > 0, [], false);
  const [hidden, setHidden] = useState(false);
  const navigate = useNavigate();

  if (hidden || !backupReminderDue(last, !!hasData)) return null;
  const days = daysSinceBackup(last);
  return (
    <Notice
      tone="info"
      action={
        <div className="row">
          <Button variant="ghost" onClick={() => setHidden(true)}>
            Depois
          </Button>
          <Button variant="primary" onClick={() => navigate('/config')}>
            Backup
          </Button>
        </div>
      }
    >
      <p>{days == null ? 'Você ainda não fez backup.' : `Último backup há ${days} dias.`}</p>
    </Notice>
  );
}
