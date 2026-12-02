import { Outlet } from 'react-router-dom';
import { NavBar } from '../ui';
import { BackupReminder } from './BackupReminder';
import { ErrorBoundary } from './ErrorBoundary';

export function Shell() {
  return (
    <div className="shell">
      <main className="shell__main">
        <div className="screen">
          <BackupReminder />
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </div>
      </main>
      <NavBar />
    </div>
  );
}
