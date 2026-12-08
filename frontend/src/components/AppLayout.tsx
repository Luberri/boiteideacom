import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Navbar, type NavSection } from '@/components/ui/Navbar';
import { AdminUserMenu } from '@/components/ui/AdminUserMenu';

function detecterSectionActive(pathname: string): NavSection {
  if (pathname.startsWith('/calendrier')) {
    return 'calendrier';
  }
  if (pathname === '/admin/idees/nouvelle') {
    return 'nouvelle-idee';
  }
  return 'idees-eleves';
}

export function AppLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [sidebarRetractee, setSidebarRetractee] = useState(false);

  const activeSection = detecterSectionActive(pathname);

  const handleSelectSection = (section: NavSection) => {
    if (section === 'nouvelle-idee') {
      navigate('/admin/idees/nouvelle');
    } else if (section === 'calendrier') {
      navigate('/calendrier');
    } else {
      navigate('/admin/idees');
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-[#FFFFFF] text-brand-primary font-sans">
      {/* <div style={{position:'fixed',top:0,right:0,zIndex:9999,background:'red',color:'#fff',padding:4}}>LAYOUT OK</div> */}
      <Navbar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        collapsed={sidebarRetractee}
        onToggleCollapse={() => setSidebarRetractee((prev) => !prev)}
      />

      <div className="flex-1 flex flex-col min-w-0 px-6 py-6 sm:px-10 lg:px-14">
        {/* Barre supérieure : bouton rétracter à gauche + menu Admin à droite */}
        <div className="flex items-center justify-between mb-4 print:hidden">
          <button
            type="button"
            onClick={() => setSidebarRetractee((prev) => !prev)}
            aria-label={
              sidebarRetractee
                ? 'Afficher la barre latérale'
                : 'Rétracter la barre latérale'
            }
            title={
              sidebarRetractee
                ? 'Afficher la barre latérale'
                : 'Rétracter la barre latérale'
            }
            // className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-brand-primary/25 px-3 py-1.5 text-sm font-medium text-brand-primary hover:bg-brand-primary/5 transition-colors cursor-pointer"
          >
            {/* {sidebarRetractee ? (
              <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {sidebarRetractee ? 'Déployer' : 'Rétracter'}
            </span> */}
          </button>

          <AdminUserMenu />
        </div>

        {/* Contenu de la route enfant */}
        <main className="flex-1 flex flex-col min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AppLayout;