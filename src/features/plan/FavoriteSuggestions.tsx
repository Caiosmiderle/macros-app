import { useState } from 'react';
import { Search, X } from 'lucide-react';
import { toggleFavorite } from '../../db/diaryRepo';
import { setSetting, useSetting } from '../../db/settings';
import { db } from '../../db/db';
import { BottomSheet, Button, Card, CardTitle, useSnackbar } from '../../ui';
import { FoodPicker } from '../diary/FoodPicker';

/** "Alimentos que costumo comer": sugestões que entram nos favoritos só se você aprovar, item a item. */
export function FavoriteSuggestions() {
  const list = useSetting('favoriteSuggestions');
  const [picking, setPicking] = useState<string | null>(null);
  const snack = useSnackbar();
  if (list.length === 0) return null;
  const drop = (name: string) => void setSetting('favoriteSuggestions', list.filter((x) => x !== name));

  return (
    <Card>
      <div className="stack">
        <CardTitle hint="Itens de uma lista de compras antiga. Procure na base e favorite só os que ainda valem.">Sugestões de favoritos</CardTitle>
        {list.map((name) => (
          <div className="list-item" key={name}>
            <p className="grow clamp-2">{name}</p>
            <Button variant="quiet" icon={Search} aria-label={`Procurar ${name} na base`} onClick={() => setPicking(name)} />
            <Button variant="quiet" icon={X} aria-label={`Dispensar ${name}`} onClick={() => drop(name)} />
          </div>
        ))}
      </div>
      <BottomSheet open={!!picking} title={`Favoritar: ${picking ?? ''}`} onClose={() => setPicking(null)}>
        {picking && (
          <FoodPicker
            hideRecipes
            initialQuery={picking}
            onCreateFood={() => snack.show({ message: 'Cadastre pelo rótulo em Configurações → Meus alimentos.' })}
            onPick={async (f) => {
              const exists = await db.favorites.get(f.key);
              if (!exists) await toggleFavorite(f.key, f.name);
              drop(picking);
              setPicking(null);
              snack.show({ message: `${f.name} nos favoritos.` });
            }}
          />
        )}
      </BottomSheet>
    </Card>
  );
}
