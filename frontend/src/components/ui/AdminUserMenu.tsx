import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, User } from 'lucide-react';
import { useAdminSession } from '@/lib/adminSession';

/** Remplace le bouton « Admin » : nom, communauté (sélecteur si plusieurs) et déconnexion. */
export function AdminUserMenu() {
  const navigate = useNavigate();
  const { admin, community, communities, choisirCommunaute, deconnecter } = useAdminSession();
  const [ouvert, setOuvert] = useState(false);
  const racine = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ouvert) return;
    const fermer = (e: MouseEvent) => {
      if (racine.current && !racine.current.contains(e.target as Node)) setOuvert(false);
    };
    document.addEventListener('mousedown', fermer);
    return () => document.removeEventListener('mousedown', fermer);
  }, [ouvert]);

  const handleDeconnexion = async () => {
    setOuvert(false);
    await deconnecter();
    navigate('/login', { replace: true });
  };

  return (
    <div ref={racine} className="relative">
      <button
        type="button"
        onClick={() => setOuvert((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={ouvert}
        className="inline-flex items-center gap-2 text-base font-medium text-brand-primary hover:opacity-80 cursor-pointer"
      >
        <User className="w-5 h-5" aria-hidden="true" />
        <span>{admin?.name ?? 'Admin'}</span>
        <ChevronDown className="w-4 h-4" aria-hidden="true" />
      </button>

      {ouvert ? (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-2 w-64 rounded-xl border-[1.5px] border-brand-primary bg-white p-3 flex flex-col gap-3 text-sm text-brand-primary"
        >
          <div>
            <p className="text-xs text-brand-primary/70">Communauté</p>
            {communities.length > 1 ? (
              <select
                value={community?.id ?? ''}
                onChange={(e) => choisirCommunaute(Number(e.target.value))}
                aria-label="Communauté active"
                className="mt-1 w-full rounded-lg border-[1.5px] border-brand-primary bg-white px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-hover cursor-pointer"
              >
                {communities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            ) : (
              <p className="font-medium">{community?.name ?? '-'}</p>
            )}
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => void handleDeconnexion()}
            className="w-full rounded-lg border border-brand-primary px-3 py-1.5 text-left font-medium hover:bg-table-bg cursor-pointer"
          >
            Se déconnecter
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default AdminUserMenu;
