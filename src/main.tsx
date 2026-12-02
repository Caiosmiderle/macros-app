import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import './styles/theme.css';
import './styles/base.css';
import './styles/ui.css';
import './styles/app.css';
import { App } from './App';
import { installNativeLocks } from './nativeLocks';
import { applyStoredTextSize } from './lib/textSize';
import { SnackbarProvider } from './ui';
import { getSetting } from './db/settings';
import { applyTextSize } from './lib/textSize';

applyStoredTextSize();
installNativeLocks();

// Pede armazenamento persistente para reduzir o risco de o navegador apagar os dados.
void navigator.storage?.persist?.().catch(() => undefined);
// O valor oficial do tamanho do texto fica no IndexedDB; o localStorage só evita piscar.
void getSetting('textSize').then(applyTextSize).catch(() => undefined);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <SnackbarProvider>
        <App />
      </SnackbarProvider>
    </HashRouter>
  </StrictMode>,
);
