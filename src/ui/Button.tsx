import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Icon } from './Icon';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'quiet';
  size?: 'md' | 'lg';
  block?: boolean;
  icon?: LucideIcon;
  children?: ReactNode;
}

export function Button({ variant = 'secondary', size = 'md', block, icon, children, className = '', ...rest }: Props) {
  const cls = ['btn', `btn--${variant}`, size === 'lg' && 'btn--lg', block && 'btn--block', !children && 'btn--icon', className]
    .filter(Boolean)
    .join(' ');
  return (
    <button type="button" className={cls} {...rest}>
      {icon && <Icon icon={icon} />}
      {children}
    </button>
  );
}
