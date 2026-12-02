import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  ChevronDown,
  Download,
} from 'lucide-react';
import { Navbar, type NavSection } from '@/components/ui/navbar';
import { BoutonCouleur } from '@/components/ui/BoutonCouleur';
import { AdminUserMenu } from '@/components/ui/AdminUserMenu';
import { useCommunityId } from '@/lib/adminSession';
import { Calendrier } from '@/components/ui/Calendrier';
import { usePublicationsDuMois } from '@/hooks/usePublicationsDuMois';
import { MOIS_FR } from '@/lib/calendrier';

export function CalendrierPage() {
  const navigate = useNavigate();
  const communityId = useCommunityId();
  const [searchParams] = useSearchParams();
  const ideeId = searchParams.get('idee');
  const maintenant = useMemo(() => new Date(), []);

  const [mois, setMois] = useState<number>(maintenant.getMonth());
  const [annee, setAnnee] = useState<number>(maintenant.getFullYear());
  const { publications, publicationsParJour, chargement, erreur } = usePublicationsDuMois(
    communityId,
    annee,
    mois,
  );

  const anneesDisponibles = useMemo(() => {
    const anneeCourante = maintenant.getFullYear();
    return [
      anneeCourante - 1,
      anneeCourante,
      anneeCourante + 1,
      anneeCourante + 2,
    ];
  }, [maintenant]);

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

  const handleSelectJour = (cleJour: string) => {
    navigate(
      ideeId
        ? `/admin/idees/${ideeId}?date=${cleJour}`
        : `/admin/idees/nouvelle?date=${cleJour}`,
    );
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
          <AdminUserMenu />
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

        {ideeId ? (
          <p className="mb-5 text-sm font-medium text-brand-primary">
            Cliquez sur un jour pour planifier la publication de l’idée sélectionnée.
          </p>
        ) : null}

        {erreur ? (
          <div
            role="alert"
            className="mb-5 rounded-xl bg-reject px-4 py-3 text-sm font-medium text-[#991B1B]"
          >
            {erreur}
          </div>
        ) : null}

        {/* Grille du calendrier */}
        <Calendrier
          variante="complet"
          annee={annee}
          mois={mois}
          onSelect={handleSelectJour}
          renderJour={(cle) => {
            const pubs = publicationsParJour.get(cle) ?? [];
            if (pubs.length === 0) return null;
            return (
              <div className="mt-1.5 flex flex-col gap-1">
                {pubs.map((pub) => {
                  const estPubliee =
                    pub.status_code === 'publiee' ||
                    Boolean(pub.published_at);
                  const libelle =
                    pub.title || pub.idea_theme || 'Publication';

                  return (
                    <button
                      key={pub.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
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
            );
          }}
        />
      </div>
    </div>
  );
}

export default CalendrierPage;
