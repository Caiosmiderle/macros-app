import { Trash2 } from 'lucide-react';
import { removePreference, usePreferences } from '../../db/chatRepo';
import { BottomSheet, Button, EmptyState, Badge } from '../../ui';
import { Brain } from 'lucide-react';

const KIND = { like: 'gosta', dislike: 'não gosta', restriction: 'restrição', routine: 'rotina', goal: 'objetivo', note: 'nota' } as const;

/** O que o agente lembra de você (memória de preferências), com opção de apagar. */
export function PreferencesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const prefs = usePreferences();
  return (
    <BottomSheet open={open} onClose={onClose} title="O que lembro de você">
      {prefs.length === 0 ? (
        <EmptyState icon={Brain} title="Nada ainda" text="Conforme conversamos, guardo o que você gosta, o que evita e a sua rotina. Você pode apagar qualquer item." />
      ) : (
        <div>
          {prefs.map((p) => (
            <div className="list-item" key={p.id}>
              <div className="grow">
                <Badge>{KIND[p.kind]}</Badge>
                <p className="clamp-2">{p.text}</p>
              </div>
              <Button variant="quiet" icon={Trash2} aria-label={`Apagar: ${p.text}`} onClick={() => void removePreference(p.id as number)} />
            </div>
          ))}
        </div>
      )}
    </BottomSheet>
  );
}
