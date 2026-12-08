import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ConciergeBell,
  Lightbulb,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import logoImg from '@/assets/logo.png';
import bottomImage from '@/assets/Image1.png';

export type NavSection = 'idees-eleves' | 'calendrier' | 'nouvelle-idee';

interface NavbarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  Icon: typeof Lightbulb;
}> = [
  { id: 'idees-eleves', label: 'Idées des élèves', Icon: Lightbulb },
  { id: 'calendrier', label: 'Calendrier', Icon: Calendar },
  { id: 'nouvelle-idee', label: 'Nouvelle idée', Icon: ConciergeBell },
];

export function Navbar({
  activeSection,
  onSelectSection,
  collapsed = false,
  onToggleCollapse,
}: NavbarProps) {
  return (
    <aside
      className={`
        bg-brand-primary text-white flex flex-col justify-between shrink-0
        sticky top-0 h-screen self-start overflow-y-auto overflow-x-hidden
        transition-all duration-200 ease-in-out select-none print:hidden
        ${collapsed ? 'w-20' : 'w-64'}
      `}
    >
      <div>
        {/* Haut : Logo + bouton pour rétracter / déployer */}
        <div
          className={`flex items-center pt-6 pb-8 ${
            collapsed ? 'flex-col gap-4 px-2' : 'justify-between px-6'
          }`}
        >
          <Link to="/" className="inline-flex items-center">
            <img
              src={logoImg}
              alt="Logo"
              className="h-9 w-auto object-contain"
            />
          </Link>

          {onToggleCollapse ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Déployer le menu' : 'Rétracter le menu'}
              title={collapsed ? 'Déployer le menu' : 'Rétracter le menu'}
              className="inline-flex items-center justify-center rounded-lg p-1.5 text-white/85 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
            >
              {collapsed ? (
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              ) : (
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          ) : null}
        </div>

        {/* Liens verticaux */}
        <nav
          aria-label="Navigation principale"
          className="flex flex-col gap-2 px-3"
        >
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const estActif = activeSection === id;

            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectSection(id)}
                title={collapsed ? label : undefined}
                aria-current={estActif ? 'page' : undefined}
                className={`
                  flex items-center rounded-2xl transition-colors cursor-pointer font-sans text-sm font-medium
                  ${
                    collapsed
                      ? 'justify-center px-0 py-3.5'
                      : 'gap-3.5 px-4 py-3.5 text-left'
                  }
                  ${
                    estActif
                      ? 'bg-brand-accent text-white shadow-xs'
                      : 'text-white/90 hover:bg-white/10'
                  }
                `}
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                {!collapsed ? <span className="truncate">{label}</span> : null}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Illustration en bas (toujours en bas de la fenêtre) */}
      {!collapsed ? (
        <div className="px-3 pt-6 flex items-end justify-center overflow-hidden">
          <img
            src={bottomImage}
            alt="Illustration boîte à idées"
            className="w-full max-w-[210px] object-contain object-bottom block pointer-events-none"
          />
        </div>
      ) : null}
    </aside>
  );
}

export default Navbar;