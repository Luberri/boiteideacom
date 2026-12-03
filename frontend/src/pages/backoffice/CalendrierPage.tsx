import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  ChevronDown,
  Clock,
  Download,
  Plus,
} from 'lucide-react';
import { BoutonCouleur } from '@/components/ui/BoutonCouleur';
import { Modal } from '@/components/ui/Modal';
import { useCommunityId } from '@/lib/adminSession';
import { publicationsService, ServiceError } from '@/lib/supabaseClient';
import type { VPublicationRow } from '@/types/database';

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

interface JourSelectionne {
  cle: string;
  date: Date;
  pubs: VPublicationRow[];
}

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

function formaterHeure(isoDate: string | null | undefined): string {
  if (!isoDate) return '--:--';
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return '--:--';
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(dt);
}

function formaterDateComplete(date: Date): string {
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function CalendrierPage() {
  const navigate = useNavigate();
  const communityId = useCommunityId();
  const maintenant = useMemo(() => new Date(), []);
  const cleAujourdhui = useMemo(
    () => getCleJourLocal(maintenant),
    [maintenant],
  );

  const [mois, setMois] = useState<number>(maintenant.getMonth());
  const [annee, setAnnee] = useState<number>(maintenant.getFullYear());
  const [publications, setPublications] = useState<VPublicationRow[]>([]);
  const [jourSelectionne, setJourSelectionne] =
    useState<JourSelectionne | null>(null);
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

  const casesCalendrier = useMemo(() => {
    const premierJour = new Date(annee, mois, 1);
    const decalageLundi = (premierJour.getDay() + 6) % 7;
    const nbJoursDansMois = new Date(annee, mois + 1, 0).getDate();

    const cases: Array<{
      cle: string;
      jour: number | null;
      date: Date | null;
      pubs: VPublicationRow[];
    }> = [];

    for (let i = 0; i < decalageLundi; i++) {
      cases.push({
        cle: `vide-avant-${i}`,
        jour: null,
        date: null,
        pubs: [],
      });
    }

    for (let jour = 1; jour <= nbJoursDansMois; jour++) {
      const dateCourante = new Date(annee, mois, jour);
      const cle = getCleJourLocal(dateCourante);
      cases.push({
        cle,
        jour,
        date: dateCourante,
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
          date: null,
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

  return (
    <>
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 sm:mb-6">
        <div className="flex items-center gap-3">
          <CalendarIcon
            className="w-8 h-8 sm:w-10 sm:h-10 text-brand-accent shrink-0"
            aria-hidden="true"
          />
          <h1 className="font-title text-3xl sm:text-5xl font-normal text-brand-primary leading-none">
            Calendrier
          </h1>
        </div>

        <div className="flex items-center gap-3 print:hidden w-full sm:w-auto">
          <BoutonCouleur
            couleur="#78B72A"
            apparence="solid"
            onClick={handleExporterExcelCsv}
            className="w-full sm:w-auto justify-center rounded-xl px-4 sm:px-5 py-2.5 sm:py-3 text-sm sm:text-base font-medium gap-2"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Exporter en PDF/Excel</span>
          </BoutonCouleur>
        </div>
      </header>

      {/* Sélecteurs Mois & Année */}
      <section
        aria-label="Sélection du mois et de l'année"
        className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-3 sm:gap-4 mb-5 sm:mb-6"
      >
        <div className="relative sm:min-w-[175px]">
          <select
            aria-label="Mois"
            value={mois}
            onChange={(e) => setMois(Number(e.target.value))}
            className="w-full appearance-none rounded-2xl border-[1.5px] border-brand-primary bg-white pl-4 sm:pl-5 pr-9 sm:pr-10 py-2.5 sm:py-3 text-sm sm:text-base font-medium text-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-hover cursor-pointer"
          >
            {MOIS_FR.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3.5 sm:right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-primary"
            aria-hidden="true"
          />
        </div>

        <div className="relative sm:min-w-[130px]">
          <select
            aria-label="Année"
            value={annee}
            onChange={(e) => setAnnee(Number(e.target.value))}
            className="w-full appearance-none rounded-2xl border-[1.5px] border-brand-primary bg-white pl-4 sm:pl-5 pr-9 sm:pr-10 py-2.5 sm:py-3 text-sm sm:text-base font-medium text-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-hover cursor-pointer"
          >
            {anneesDisponibles.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3.5 sm:right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-primary"
            aria-hidden="true"
          />
        </div>

        {chargement ? (
          <span className="col-span-2 sm:col-span-1 text-xs sm:text-sm text-brand-primary/70">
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
      <div className="w-full rounded-2xl sm:rounded-3xl border-[1.5px] border-brand-primary overflow-hidden bg-white">
        <div className="grid grid-cols-7 bg-table-bg border-b-[1.5px] border-brand-primary">
          {JOURS_SEMAINE.map((jourNom) => (
            <div
              key={jourNom}
              className="py-2.5 sm:py-3.5 text-center font-sans text-xs sm:text-base font-semibold text-brand-primary"
            >
              {jourNom}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-brand-primary/25">
          {casesCalendrier.map((cellule) => {
            const estCliquable = cellule.jour !== null && cellule.date !== null;
            const estAujourdhui = cellule.cle === cleAujourdhui;

            return (
              <div
                key={cellule.cle}
                role={estCliquable ? 'button' : undefined}
                tabIndex={estCliquable ? 0 : undefined}
                onClick={
                  estCliquable && cellule.date
                    ? () =>
                        setJourSelectionne({
                          cle: cellule.cle,
                          date: cellule.date!,
                          pubs: cellule.pubs,
                        })
                    : undefined
                }
                onKeyDown={
                  estCliquable && cellule.date
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setJourSelectionne({
                            cle: cellule.cle,
                            date: cellule.date!,
                            pubs: cellule.pubs,
                          });
                        }
                      }
                    : undefined
                }
                className={`min-h-[62px] sm:min-h-[96px] p-1.5 sm:p-2.5 flex flex-col justify-between transition-colors ${
                  estAujourdhui ? 'bg-brand-accent/10' : 'bg-white'
                } ${
                  estCliquable
                    ? 'cursor-pointer hover:bg-brand-primary/[0.04] active:bg-brand-primary/[0.08] focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-hover'
                    : 'bg-brand-primary/[0.015]'
                }`}
              >
                {cellule.jour !== null ? (
                  <>
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`font-sans text-xs sm:text-base font-semibold leading-none inline-flex items-center justify-center ${
                          estAujourdhui
                            ? 'w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-brand-primary text-white'
                            : 'text-brand-primary'
                        }`}
                      >
                        {cellule.jour}
                      </span>

                      {cellule.pubs.length > 0 ? (
                        <span className="sm:hidden text-[10px] font-semibold text-brand-primary/80">
                          {cellule.pubs.length}
                        </span>
                      ) : null}
                    </div>

                    {cellule.pubs.length > 0 ? (
                      <div className="mt-1 flex flex-col gap-1">
                        {/* Indicateur compact sur téléphone */}
                        <div className="flex sm:hidden flex-wrap items-center gap-1">
                          {cellule.pubs.slice(0, 3).map((pub) => {
                            const estPubliee =
                              pub.status_code === 'publiee' ||
                              Boolean(pub.published_at);
                            return (
                              <span
                                key={pub.id}
                                className={`w-2 h-2 rounded-full ${
                                  estPubliee
                                    ? 'bg-brand-accent'
                                    : 'bg-brand-primary'
                                }`}
                              />
                            );
                          })}
                        </div>

                        {/* Libellés sur écran moyen et grand */}
                        <div className="hidden sm:flex flex-col gap-1">
                          {cellule.pubs.map((pub) => {
                            const estPubliee =
                              pub.status_code === 'publiee' ||
                              Boolean(pub.published_at);
                            const libelle =
                              pub.title || pub.idea_theme || 'Publication';

                            return (
                              <span
                                key={pub.id}
                                title={libelle}
                                className={`
                                  w-full truncate rounded-md px-2 py-0.5 text-left text-[11px] font-medium block
                                  ${
                                    estPubliee
                                      ? 'bg-brand-accent/80 text-brand-primary'
                                      : 'bg-table-bg text-brand-primary'
                                  }
                                `}
                              >
                                {libelle}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal des publications du jour sélectionné */}
      <Modal
        open={jourSelectionne !== null}
        onClose={() => setJourSelectionne(null)}
        title="Publications du jour"
        subtitle={
          jourSelectionne ? formaterDateComplete(jourSelectionne.date) : undefined
        }
      >
        {jourSelectionne && jourSelectionne.pubs.length === 0 ? (
          <p className="py-6 text-center text-sm text-brand-primary/70">
            Aucune publication prévue pour cette date.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {jourSelectionne?.pubs.map((pub) => {
              const nomPublication =
                pub.title || pub.idea_theme || 'Publication sans titre';
              const heurePublication = formaterHeure(pub.scheduled_at);

              return (
                <li
                  key={pub.id}
                  className="flex items-center justify-between gap-3 rounded-xl border-[1.5px] border-brand-primary/25 bg-white px-3.5 sm:px-4 py-3"
                >
                  <div className="min-w-0 flex flex-col gap-1">
                    <span className="font-sans text-sm sm:text-base font-semibold text-brand-primary break-words">
                      {nomPublication}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-primary/80">
                      <Clock
                        className="w-3.5 h-3.5 text-brand-accent shrink-0"
                        aria-hidden="true"
                      />
                      <span>{heurePublication}</span>
                    </span>
                  </div>

                  {pub.idea_id ? (
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = pub.idea_id!;
                        setJourSelectionne(null);
                        navigate(`/admin/idees/${targetId}`);
                      }}
                      aria-label={`Voir plus de détails sur ${nomPublication}`}
                      title="Voir les détails"
                      className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-brand-accent text-white hover:opacity-90 transition-opacity cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Modal>
    </>
  );
}

export default CalendrierPage;