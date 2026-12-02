import { ChartLine, type LucideIcon } from 'lucide-react';
import { Card, EmptyState, PageHeader } from '../ui';

function Soon({ title, icon, text }: { title: string; icon: LucideIcon; text: string }) {
  return (
    <>
      <PageHeader title={title} />
      <Card>
        <EmptyState icon={icon} title="Em breve" text={text} />
      </Card>
    </>
  );
}

export const Progress = () => (
  <Soon title="Progresso" icon={ChartLine} text="Gráficos de peso, kcal e proteína chegam na fase final." />
);
