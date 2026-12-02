import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { NavBar } from '../ui';
import { BackupReminder } from './BackupReminder';
import { ErrorBoundary } from './ErrorBoundary';

/** Acompanha o teclado virtual: o shell passa a ter a altura visível e a barra inferior some enquanto se digita. */
function useVisualViewport() {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const root = document.documentElement;
    const update = () => {
      root.style.setProperty('--vvh', `${vv.height}px`);
      const open = window.innerHeight - vv.height > 120;
      root.classList.toggle('kb-open', open);
      if (open) window.scrollTo(0, 0);
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
      root.style.removeProperty('--vvh');
      root.classList.remove('kb-open');
    };
  }, []);
}

export function Shell() {
  useVisualViewport();
  const { pathname } = useLocation();
  const chat = pathname === '/chat';
  return (
    <div className="shell">
      <main className={`shell__main ${chat ? 'shell__main--chat' : ''}`}>
        <div className={`screen ${chat ? 'screen--chat' : ''}`}>
          {!chat && <BackupReminder />}
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </div>
      </main>
      <NavBar />
    </div>
  );
}
