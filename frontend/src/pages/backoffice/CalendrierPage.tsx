import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  ChevronDown,
  Download,
  User,
} from 'lucide-react';
import { Navbar, type NavSection } from '@/components/ui/navbar';
import { BoutonCouleur } from '@/components/ui/BoutonCouleur';
import { publicationsService, ServiceError } from '@/lib/supabaseClient';
import type { VPublicationRow } from '@/types/database';

interface CalendrierPageProps {
  communityId: number;
}

const JOURS_SEMAINE = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'] as const;

const MOIS_FR = [
  { value: 0, label: 'Janvier' },
  { value: 1, label: 'Février' },
  { value: 2, label: 'Mars' },
  { value: 3, label: 'Avril' },
  { value: 4, label: 'Mai' },
  { value: 5, label: 'Juin' },
  { value: 6, label: 'Juillet' },
  { value: 7, label: 'Août' },
  { value: 8, label: 'Septembre' },
  { value: 9, label: 'Octobre' },
  { value: 10, label: 'Novembre' },
  { value: 11, label: 'Décembre' },
] as const;

function getBornesMoisIso(annee: number, moisIndex: number): {
  from: string;
  to: string;
} {
  const debut = new Date(annee, moisIndex, 1, 0, 0, 0, 0);
  const fin = new Date(annee, moisIndex + 1, 0, 23, 59, 59, 999);
  return {
    from: debut.toISOString(),
    to: fin.toISOString(),
  };
}

function getCleJourLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function CalendrierPage({ communityId }: CalendrierPageProps) {
  const navigate = useNavigate();
  const maintenant = useMemo(() => new Date(), []);

  const [mois, setMois] = useState<number>(maintenant.getMonth());
  const [annee, setAnnee] = useState<number>(maintenant.getFullYear());
  const [publications, setPublications] = useState<VPublicationRow[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  const anneesDisponibles = useMemo(() => {
    const anneeCourante = maintenant.getFullYear();
    return [
      anneeCourante - 1,
      anneeCourante,
      anneeCourante + 1,
      anneeCourante + 2,
    ];
  }, [maintenant]);

  const chargerPublications = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const { from, to } = getBornesMoisIso(annee, mois);
      const page = await publicationsService.list(communityId, {
        from,
        to,
        page: 1,
        pageSize: 100,
      });
      setPublications(page.data);
    } catch (err) {
      setErreur(
        err instanceof ServiceError
          ? err.message
          : 'Impossible de charger les publications du mois.',
      );
    } finally {
      setChargement(false);
    }
  }, [communityId, annee, mois]);

  useEffect(() => {
    void chargerPublications();
  }, [chargerPublications]);

  // Regroupement des publications par jour (YYYY-MM-DD)
  const publicationsParJour = useMemo(() => {
    const map = new Map<string, VPublicationRow[]>();
    for (const pub of publications) {
      if (!pub.scheduled_at) continue;
      const dt = new Date(pub.scheduled_at);
      if (Number.isNaN(dt.getTime())) continue;
      const cle = getCleJourLocal(dt);
      const existantes = map.get(cle) ?? [];
      existantes.push(pub);
      map.set(cle, existantes);
    }
    return map;
  }, [publications]);

  // Construction des cases du mois (début semaine Lundi = 0)
  const casesCalendrier = useMemo(() => {
    const premierJour = new Date(annee, mois, 1);
    const decalageLundi = (premierJour.getDay() + 6) % 7;
    const nbJoursDansMois = new Date(annee, mois + 1, 0).getDate();

    const cases: Array<{
      cle: string;
      jour: number | null;
      pubs: VPublicationRow[];
    }> = [];

    for (let i = 0; i < decalageLundi; i++) {
      cases.push({
        cle: `vide-avant-${i}`,
        jour: null,
        pubs: [],
      });
    }

    for (let jour = 1; jour <= nbJoursDansMois; jour++) {
      const dateCourante = new Date(annee, mois, jour);
      const cle = getCleJourLocal(dateCourante);
      cases.push({
        cle,
        jour,
        pubs: publicationsParJour.get(cle) ?? [],
      });
    }

    const resteLigne = cases.length % 7;
    if (resteLigne !== 0) {
      const manquants = 7 - resteLigne;
      for (let i = 0; i < manquants; i++) {
        cases.push({
          cle: `vide-apres-${i}`,
          jour: null,
          pubs: [],
        });
      }
    }

    return cases;
  }, [annee, mois, publicationsParJour]);

  const handleExporterExcelCsv = () => {
    const labelMois =
      MOIS_FR.find((m) => m.value === mois)?.label ?? String(mois + 1);
    const lignes = [
      ['Date prévue', 'Titre', 'Statut', 'Promotion', 'Idée liée'].join(';'),
      ...publications.map((p) => {
        const dt = p.scheduled_at ? new Date(p.scheduled_at) : null;
        const dateFormatee =
          dt && !Number.isNaN(dt.getTime())
            ? dt.toLocaleString('fr-FR')
            : '';
        const titre = (p.title || p.idea_theme || '').replaceAll(';', ',');
        return [
          dateFormatee,
          titre,
          p.status_label ?? p.status_code ?? '',
          p.promotion_code ?? '',
          p.idea_id ?? '',
        ].join(';');
      }),
    ];

    const blob = new Blob(['\uFEFF' + lignes.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = `calendrier-${labelMois.toLowerCase()}-${annee}.csv`;
    lien.click();
    URL.revokeObjectURL(url);
  };

  const handleSelectNav = (section: NavSection) => {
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
      <Navbar activeSection="calendrier" onSelectSection={handleSelectNav} />

      <div className="flex-1 flex flex-col min-w-0 px-6 py-6 sm:px-10 lg:px-14">
        {/* Barre supérieure : lien Admin */}
        <div className="flex justify-end mb-2 print:hidden">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="inline-flex items-center gap-2 text-base font-medium text-brand-primary hover:opacity-80 cursor-pointer"
          >
            <User className="w-5 h-5" aria-hidden="true" />
            <span>Admin</span>
          </button>
        </div>

        {/* En-tête : Titre + bouton Exporter en PDF/Excel */}
        <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3.5">
            <CalendarIcon
              className="w-10 h-10 text-brand-accent shrink-0"
              aria-hidden="true"
            />
            <h1 className="font-title text-4xl sm:text-5xl font-normal text-brand-primary leading-none">
              Calendrier
            </h1>
          </div>

          <div className="flex items-center gap-3 print:hidden">
            <BoutonCouleur
              couleur="#78B72A"
              apparence="solid"
              onClick={handleExporterExcelCsv}
              className="rounded-xl px-5 py-3 text-base font-medium gap-2.5"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Exporter en PDF/Excel</span>
            </BoutonCouleur>
          </div>
        </header>

        {/* Sélecteurs Mois & Année */}
        <section
          aria-label="Sélection du mois et de l'année"
          className="flex flex-wrap items-center gap-4 mb-6"
        >
          <div className="relative min-w-[175px]">
            <select
              aria-label="Mois"
              value={mois}
              onChange={(e) => setMois(Number(e.target.value))}
              className="w-full appearance-none rounded-2xl border-[1.5px] border-brand-primary bg-white pl-5 pr-10 py-3 text-base font-medium text-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-hover cursor-pointer"
            >
              {MOIS_FR.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-primary"
              aria-hidden="true"
            />
          </div>

          <div className="relative min-w-[130px]">
            <select
              aria-label="Année"
              value={annee}
              onChange={(e) => setAnnee(Number(e.target.value))}
              className="w-full appearance-none rounded-2xl border-[1.5px] border-brand-primary bg-white pl-5 pr-10 py-3 text-base font-medium text-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-hover cursor-pointer"
            >
              {anneesDisponibles.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-primary"
              aria-hidden="true"
            />
          </div>

          {chargement ? (
            <span className="text-sm text-brand-primary/70">
              Chargement des publications...
            </span>
          ) : null}
        </section>

        {erreur ? (
          <div
            role="alert"
            className="mb-5 rounded-xl bg-reject px-4 py-3 text-sm font-medium text-[#991B1B]"
          >
            {erreur}
          </div>
        ) : null}

        {/* Grille du calendrier */}
        <div className="w-full rounded-3xl border-[1.5px] border-brand-primary overflow-hidden bg-white">
          {/* Jours de la semaine */}
          <div className="grid grid-cols-7 bg-table-bg border-b-[1.5px] border-brand-primary">
            {JOURS_SEMAINE.map((jourNom) => (
              <div
                key={jourNom}
                className="py-3.5 text-center font-sans text-base font-semibold text-brand-primary"
              >
                {jourNom}
              </div>
            ))}
          </div>

          {/* Cases des jours */}
          <div className="grid grid-cols-7 divide-x divide-y divide-brand-primary/25">
            {casesCalendrier.map((cellule) => (
              <div
                key={cellule.cle}
                className="min-h-[86px] sm:min-h-[96px] p-2.5 flex flex-col justify-between bg-white"
              >
                {cellule.jour !== null ? (
                  <>
                    <span className="font-sans text-base font-semibold text-brand-primary leading-none">
                      {cellule.jour}
                    </span>

                    {cellule.pubs.length > 0 ? (
                      <div className="mt-1.5 flex flex-col gap-1">
                        {cellule.pubs.map((pub) => {
                          const estPubliee =
                            pub.status_code === 'publiee' ||
                            Boolean(pub.published_at);
                          const libelle =
                            pub.title || pub.idea_theme || 'Publication';

                          return (
                            <button
                              key={pub.id}
                              type="button"
                              onClick={() => {
                                if (pub.idea_id) {
                                  navigate(`/admin/idees/${pub.idea_id}`);
                                }
                              }}
                              title={libelle}
                              className={`
                                w-full truncate rounded-md px-2 py-0.5 text-left text-[11px] font-medium transition-opacity
                                ${pub.idea_id ? 'cursor-pointer hover:opacity-85' : 'cursor-default'}
                                ${
                                  estPubliee
                                    ? 'bg-brand-accent/80 text-brand-primary'
                                    : 'bg-table-bg text-brand-primary'
                                }
                              `}
                            >
                              {libelle}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CalendrierPage;