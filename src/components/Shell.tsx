import { Outlet } from 'react-router-dom';
import { NavBar } from '../ui';
import { BackupReminder } from './BackupReminder';

export function Shell() {
  return (
    <div className="shell">
      <main className="shell__main">
        <div className="screen">
          <BackupReminder />
          <Outlet />
        </div>
      </main>
      <NavBar />
    </div>
  );
}
