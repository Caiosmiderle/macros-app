import { Component, type ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Button, Card, EmptyState } from '../ui';

interface State {
  failed: boolean;
}

/** Evita tela em branco: mostra uma mensagem curta e uma ação. Não registra dados pessoais. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Card>
        <EmptyState
          icon={TriangleAlert}
          title="Algo deu errado"
          text="Seus dados continuam salvos neste aparelho. Tente recarregar a tela."
          action={
            <Button variant="primary" onClick={() => window.location.reload()}>
              Recarregar
            </Button>
          }
        />
      </Card>
    );
  }
}
