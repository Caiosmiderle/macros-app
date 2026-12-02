import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Soup } from 'lucide-react';
import { Button, Card, EmptyState, PageHeader, Tabs } from '../../ui';
import { ComprasTab } from './ComprasTab';
import { EstoqueTab } from './EstoqueTab';
import { PreparoTab } from './PreparoTab';
import { SemanaTab } from './SemanaTab';
import { usePrep } from './usePrep';

type Tab = 'semana' | 'preparo' | 'estoque' | 'compras';

export function MarmitasPage() {
  const prep = usePrep();
  const [tab, setTab] = useState<Tab>('semana');
  const navigate = useNavigate();

  if (!prep.loading && !prep.plan) {
    return (
      <>
        <PageHeader title="Marmitas" />
        <Card>
          <EmptyState
            icon={Soup}
            title="Primeiro, o plano"
            text="As marmitas são montadas a partir das refeições do seu plano. Crie ou importe um plano e volte aqui."
            action={
              <Button variant="primary" size="lg" onClick={() => navigate('/plano')}>
                Ir para o Plano
              </Button>
            }
          />
        </Card>
      </>
    );
  }
  if (!prep.plan) return null;

  return (
    <>
      <PageHeader title="Marmitas" subtitle="Planejar, cozinhar e comprar sem desperdício" />
      <Tabs<Tab>
        ariaLabel="Seções de marmitas"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'semana', label: 'Semana' },
          { value: 'preparo', label: 'Preparo' },
          { value: 'estoque', label: 'Estoque' },
          { value: 'compras', label: 'Compras' },
        ]}
      />
      {tab === 'semana' && <SemanaTab prep={prep} />}
      {tab === 'preparo' && <PreparoTab prep={prep} onCooked={() => setTab('estoque')} />}
      {tab === 'estoque' && <EstoqueTab prep={prep} />}
      {tab === 'compras' && <ComprasTab prep={prep} />}
    </>
  );
}
