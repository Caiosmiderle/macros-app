import type { LucideIcon } from 'lucide-react';

/** Conjunto único de ícones de traço (Lucide, empacotado no build): 24px, traço 1,75. */
export function Icon({ icon: I, size = 24, className }: { icon: LucideIcon; size?: number; className?: string }) {
  return <I size={size} strokeWidth={1.75} aria-hidden="true" className={className} />;
}
