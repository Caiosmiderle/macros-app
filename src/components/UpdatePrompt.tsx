import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useSnackbar } from '../ui';

const HOUR = 60 * 60 * 1000;

/** Avisa de versão nova ("atualizar") em vez de deixar o app preso no cache antigo. */
export function UpdatePrompt() {
  const snack = useSnackbar();
  const {
    needRefresh: [needRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      setInterval(() => void reg.update(), HOUR);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void reg.update();
      });
    },
  });

  useEffect(() => {
    if (needRefresh) {
      snack.show({
        message: 'Nova versão disponível.',
        actionLabel: 'Atualizar',
        onAction: () => void updateServiceWorker(true),
        duration: 60_000,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needRefresh]);

  useEffect(() => {
    if (offlineReady) {
      snack.show({ message: 'Pronto para usar offline.', duration: 4000 });
      setOfflineReady(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offlineReady]);

  return null;
}
