import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MOIS_FR, analyserCle, grilleDuMois } from '@/lib/calendrier';

const JOURS_MINI = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const JOURS_COMPLET = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'] as const;

export interface CalendrierProps {
  /** `mini` : sélecteur de date compact. `complet` : grille pleine page. */
  variante?: 'mini' | 'complet';
  /** Mois affiché (0-11) et année : si fournis, le composant est contrôlé par le parent. */
  annee?: number;
  mois?: number;
  onChangeMois?: (annee: number, mois: number) => void;
  /** Date sélectionnée (YYYY-MM-DD). */
  value?: string;
  /** Appelé avec la clé YYYY-MM-DD du jour cliqué. */
  onSelect?: (cle: string) => void;
  /** Contenu additionnel d'une case (ex. publications du jour) — variante `complet`. */
  renderJour?: (cle: string, jour: number) => ReactNode;
}

export function Calendrier({
  variante = 'mini',
  annee: anneeProp,
  mois: moisProp,
  onChangeMois,
  value,
  onSelect,
  renderJour,
}: CalendrierProps) {
  const [interne, setInterne] = useState(() => {
    const depuisValue = value ? analyserCle(value) : null;
    if (depuisValue) return depuisValue;
    const now = new Date();
    return { annee: now.getFullYear(), mois: now.getMonth() };
  });

  const controle = anneeProp !== undefined && moisProp !== undefined;
  const annee = controle ? anneeProp : interne.annee;
  const mois = controle ? moisProp : interne.mois;

  const courant = useRef({ annee, mois });
  courant.current = { annee, mois };

  const changerMois = (a: number, m: number) => {
    setInterne({ annee: a, mois: m });
    onChangeMois?.(a, m);
  };

  // Le mois affiché suit `value` quand elle change depuis l'extérieur.
  useEffect(() => {
    const cible = value ? analyserCle(value) : null;
    if (cible && (cible.annee !== courant.current.annee || cible.mois !== courant.current.mois)) {
      setInterne(cible);
      onChangeMois?.(cible.annee, cible.mois);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const naviguer = (delta: number) => {
    const d = new Date(annee, mois + delta, 1);
    changerMois(d.getFullYear(), d.getMonth());
  };

  if (variante === 'complet') {
    const cases = grilleDuMois(annee, mois, true);
    return (
      <div className="w-full rounded-3xl border-[1.5px] border-brand-primary overflow-hidden bg-white">
        <div className="grid grid-cols-7 bg-table-bg border-b-[1.5px] border-brand-primary">
          {JOURS_COMPLET.map((jourNom) => (
            <div
              key={jourNom}
              className="py-3.5 text-center font-sans text-base font-semibold text-brand-primary"
            >
              {jourNom}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-brand-primary/25">
          {cases.map((cellule) => (
            <div
              key={cellule.cle}
              onClick={cellule.jour !== null ? () => onSelect?.(cellule.cle) : undefined}
              className={`min-h-[86px] sm:min-h-[96px] p-2.5 flex flex-col justify-between bg-white ${
                cellule.jour !== null ? 'cursor-pointer hover:bg-table-bg/50' : ''
              }`}
            >
              {cellule.jour !== null ? (
                <>
                  <span className="font-sans text-base font-semibold text-brand-primary leading-none">
                    {cellule.jour}
                  </span>
                  {renderJour?.(cellule.cle, cellule.jour)}
                </>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    );
  }

  const cases = grilleDuMois(annee, mois);
  return (
    <div className="w-full rounded-2xl border-[1.5px] border-brand-primary bg-white p-4">
      <div className="mb-3 flex items-center justify-between text-brand-primary">
        <button type="button" onClick={() => naviguer(-1)} aria-label="Mois précédent" className="cursor-pointer hover:opacity-70">
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <span className="font-sans text-base font-semibold">
          {MOIS_FR[mois].label} {annee}
        </span>
        <button type="button" onClick={() => naviguer(1)} aria-label="Mois suivant" className="cursor-pointer hover:opacity-70">
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-brand-primary/70">
        {JOURS_MINI.map((j, i) => (
          <span key={i} className="py-1">{j}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cases.map((c) =>
          c.jour === null ? (
            <span key={c.cle} />
          ) : (
            <button
              key={c.cle}
              type="button"
              onClick={() => onSelect?.(c.cle)}
              className={`rounded-lg py-1.5 text-sm cursor-pointer transition-colors ${
                c.cle === value
                  ? 'bg-brand-primary text-white font-semibold'
                  : 'text-brand-primary hover:bg-table-bg'
              }`}
            >
              {c.jour}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

export default Calendrier;
