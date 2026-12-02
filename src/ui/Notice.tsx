import type { ReactNode } from 'react';
import { Info, TriangleAlert, CircleAlert, type LucideIcon } from 'lucide-react';
import { Icon } from './Icon';

const ICONS: Record<'info' | 'warn' | 'error', LucideIcon> = { info: Info, warn: TriangleAlert, error: CircleAlert };

export function Notice({ tone = 'info', children, action }: { tone?: 'info' | 'warn' | 'error'; children: ReactNode; action?: ReactNode }) {
  return (
    <div className={`notice notice--${tone} ${action ? 'notice--with-action' : ''}`} role={tone === 'error' ? 'alert' : undefined}>
      <span className="notice__icon">
        <Icon icon={ICONS[tone]} size={20} />
      </span>
      <div className="notice__body">{children}</div>
      {action && <div className="notice__action">{action}</div>}
    </div>
  );
}
