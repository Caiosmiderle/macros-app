import { useEffect, useState } from 'react';
import { Download, Share } from 'lucide-react';
import { isNativeApp } from '../native/bridge';
import { Badge, Button, Card, CardTitle, Icon, Notice } from '../ui';

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const isStandalone = () => isNativeApp() || window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

/** Instalar na tela inicial: botão no Android/Chrome; passo a passo no iPhone (o Safari não tem botão). */
export function InstallCard() {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(isStandalone());

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  return (
    <Card>
      <div className="stack">
        <div className="row row--spread">
          <CardTitle hint="Instalado, o app abre em tela cheia e os dados ficam mais protegidos.">Instalar no celular</CardTitle>
          {installed && <Badge tone="accent">instalado</Badge>}
        </div>
        {installed ? (
          <p className="muted">Você está usando o app instalado.</p>
        ) : evt ? (
          <Button
            variant="primary"
            icon={Download}
            block
            onClick={async () => {
              await evt.prompt();
              await evt.userChoice;
              setEvt(null);
            }}
          >
            Instalar o app
          </Button>
        ) : isIos() ? (
          <Notice tone="info">
            No Safari, toque em <Icon icon={Share} size={16} /> <strong>Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong>. Abra sempre pelo ícone: é assim que o iPhone trata os dados como permanentes.
          </Notice>
        ) : (
          <Notice tone="info">No Chrome, abra o menu ⋮ e escolha <strong>Instalar app</strong> (ou "Adicionar à tela inicial").</Notice>
        )}
      </div>
    </Card>
  );
}
