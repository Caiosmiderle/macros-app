import { ChartLine, ClipboardList, MessageCircle, type LucideIcon } from 'lucide-react';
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

export const Plan = () => (
  <Soon title="Plano" icon={ClipboardList} text="Refeições, opções e substituições da sua dieta chegam nas próximas fases." />
);
export const Chat = () => (
  <Soon title="Chat" icon={MessageCircle} text="O agente nutricionista chega depois do plano. Ele vai propor mudanças e você aprova." />
);
export const Progress = () => (
  <Soon title="Progresso" icon={ChartLine} text="Gráficos de peso, kcal e proteína chegam na fase final." />
);
