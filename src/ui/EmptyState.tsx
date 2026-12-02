import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Icon } from './Icon';

/** Estado vazio: texto curto e uma ação. */
export function EmptyState({ icon, title, text, action }: { icon: LucideIcon; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <span className="empty__icon">
        <Icon icon={icon} size={40} />
      </span>
      <h2 className="empty__title">{title}</h2>
      <p>{text}</p>
      {action}
    </div>
  );
}
