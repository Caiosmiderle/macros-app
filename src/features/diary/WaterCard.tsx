import { addWater } from '../../db/diaryRepo';
import { Bar, Card, Chip, useSnackbar } from '../../ui';

export function WaterCard({ date, ml, target }: { date: string; ml: number; target: number }) {
  const snack = useSnackbar();

  async function add(delta: number) {
    await addWater(date, delta);
    snack.show({ message: `Água +${delta} ml`, actionLabel: 'Desfazer', onAction: () => void addWater(date, -delta) });
  }

  return (
    <Card>
      <div className="stack">
        <Bar kind="water" label="Água" value={ml} max={target} unit="ml" />
        <div className="chip-row">
          {[200, 300, 500].map((n) => (
            <Chip key={n} onClick={() => void add(n)}>
              + {n} ml
            </Chip>
          ))}
        </div>
      </div>
    </Card>
  );
}
