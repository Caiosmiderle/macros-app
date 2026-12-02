import { NavLink, useLocation } from 'react-router-dom';
import { ClipboardList, House, MessageCircle, Soup, TrendingUp, User, type LucideIcon } from 'lucide-react';
import { Icon } from './Icon';

const ITEMS: { to: string; label: string; icon: LucideIcon; also?: string[] }[] = [
  { to: '/', label: 'Hoje', icon: House },
  { to: '/plano', label: 'Plano', icon: ClipboardList },
  { to: '/marmitas', label: 'Marmitas', icon: Soup },
  { to: '/chat', label: 'Chat', icon: MessageCircle },
  { to: '/progresso', label: 'Progresso', icon: TrendingUp },
  { to: '/perfil', label: 'Perfil', icon: User, also: ['/config'] },
];

export function NavBar() {
  const { pathname } = useLocation();
  return (
    <nav className="nav" aria-label="Navegação principal">
      {ITEMS.map((it) => {
        const active = it.to === '/' ? pathname === '/' : pathname.startsWith(it.to) || !!it.also?.some((a) => pathname.startsWith(a));
        return (
          <NavLink
            key={it.to}
            to={it.to}
            end={it.to === '/'}
            className={`nav__item ${active ? 'nav__item--active' : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            <Icon icon={it.icon} />
            <span>{it.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
