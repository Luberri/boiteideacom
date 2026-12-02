import { Bell, Calendar, Lightbulb } from 'lucide-react';
import logoImg from '@/assets/logo.png';
import bottomImage from '@/assets/Image1.png';
import { NavItemBouton } from './NavItemBouton';

export type NavSection = 'idees-eleves' | 'calendrier' | 'nouvelle-idee';

interface NavbarProps {
  activeSection?: NavSection;
  onSelectSection?: (section: NavSection) => void;
  className?: string;
}

export function Navbar({
  activeSection = 'idees-eleves',
  onSelectSection,
  className = '',
}: NavbarProps) {
  return (
    <aside
      aria-label="Navigation principale"
      className={`
        w-64 shrink-0 h-screen sticky top-0 self-start overflow-y-auto
        bg-brand-primary text-white
        flex flex-col justify-between
        px-4 pt-6 pb-2 select-none
        ${className}
      `}
    >
      {/* Partie haute : Logo + liens de navigation */}
      <div className="flex flex-col gap-8">
        <div className="px-2">
          <img
            src={logoImg}
            alt="Logo"
            className="h-11 w-auto object-contain"
          />
        </div>

        <nav className="flex flex-col gap-3">
          <NavItemBouton
            label="Idées des élèves"
            icon={<Lightbulb className="w-6 h-6" />}
            active={activeSection === 'idees-eleves'}
            onClick={() => onSelectSection?.('idees-eleves')}
            className="w-full justify-start px-5 py-3.5"
          />

          <NavItemBouton
            label="Calendrier"
            icon={<Calendar className="w-6 h-6" />}
            active={activeSection === 'calendrier'}
            onClick={() => onSelectSection?.('calendrier')}
            className="w-full justify-start px-5 py-3.5"
          />

          <NavItemBouton
            label="Nouvelle idée"
            icon={<Bell className="w-6 h-6" />}
            active={activeSection === 'nouvelle-idee'}
            onClick={() => onSelectSection?.('nouvelle-idee')}
            className="w-full justify-start px-5 py-3.5"
          />
        </nav>
      </div>

      {/* Partie basse : illustration ancrée en bas */}
      <div className="mt-8 flex items-end justify-center">
        <img
          src={bottomImage}
          alt="Illustration boîte à idées"
          className="w-full max-h-56 object-contain object-bottom"
        />
      </div>
    </aside>
  );
}