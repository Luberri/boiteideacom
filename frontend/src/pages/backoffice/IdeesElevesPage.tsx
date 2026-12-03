import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lightbulb, Search } from 'lucide-react';
import { BoutonCouleur } from '@/components/ui/BoutonCouleur';
import { useCommunityId } from '@/lib/adminSession';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import {
  ideasService,
  promotionsService,
  ServiceError,
  statusesService,
} from '@/lib/supabaseClient';
import type {
  IdeaStatusCode,
  IdeaStatusRow,
  PromotionRow,
  VIdeaRow,
} from '@/types/database';

const BADGE_STATUT_CLASS: Record<IdeaStatusCode, string> = {
  nouvelle: 'bg-table-bg text-brand-primary',
  retenue: 'bg-brand-accent/70 text-brand-primary',
  publiee: 'bg-brand-primary text-white',
  rejetee: 'bg-reject text-[#991B1B]',
};

const BOUTON_ACTION_BASE =
  'box-border !h-8 !px-3 !py-0 !rounded-md !text-xs !leading-none ' +
  'inline-flex items-center justify-center border font-medium whitespace-nowrap';

function formaterDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function IdeesElevesPage() {
  const navigate = useNavigate();
  const communityId = useCommunityId();

  const [idees, setIdees] = useState<VIdeaRow[]>([]);
  const [promotions, setPromotions] = useState<PromotionRow[]>([]);
  const [statuts, setStatuts] = useState<IdeaStatusRow[]>([]);

  const [recherche, setRecherche] = useState('');
  const [promotionId, setPromotionId] = useState<number | ''>('');
  const [statusCode, setStatusCode] = useState<IdeaStatusCode | ''>('');

  const [chargement, setChargement] = useState(true);
  const [actionEnCoursId, setActionEnCoursId] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const chargerReferentiels = useCallback(async () => {
    try {
      const [promos, listeStatuts] = await Promise.all([
        promotionsService.listByCommunity(communityId),
        statusesService.list(),
      ]);
      setPromotions(promos);
      setStatuts(listeStatuts);
    } catch (err) {
      setErreur(
        err instanceof ServiceError
          ? err.message
          : 'Impossible de charger les filtres.',
      );
    }
  }, [communityId]);

  const chargerIdees = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const page = await ideasService.list(communityId, {
        search: recherche || undefined,
        promotionId: promotionId === '' ? undefined : promotionId,
        statusCode: statusCode === '' ? undefined : statusCode,
        page: 1,
        pageSize: 50,
        ascending: false,
      });
      setIdees(page.data);
    } catch (err) {
      setErreur(
        err instanceof ServiceError
          ? err.message
          : 'Erreur lors du chargement des idées.',
      );
      console.error('Error fetching ideas:', err);
    } finally {
      setChargement(false);
    }
  }, [communityId, recherche, promotionId, statusCode]);

  useEffect(() => {
    void chargerReferentiels();
  }, [chargerReferentiels]);

  useEffect(() => {
    void chargerIdees();
  }, [chargerIdees]);

  const handleInserer = (idee: VIdeaRow) => {
    if (idee.status_code !== 'nouvelle') return;
    navigate(`/calendrier?idee=${idee.id}`);
  };

  const handleRejeter = async (idee: VIdeaRow) => {
    if (idee.status_code !== 'nouvelle') return;
    const saisie = window.prompt('Raison du rejet (optionnelle) :', '');
    if (saisie === null) return;
    setActionEnCoursId(idee.id);
    setErreur(null);
    try {
      await ideasService.rejeter(
        idee.id,
        saisie.trim() || 'Refusée',
        idee.version,
      );
      await chargerIdees();
    } catch (err) {
      setErreur(
        err instanceof ServiceError
          ? err.message
          : 'Impossible de rejeter cette idée.',
      );
    } finally {
      setActionEnCoursId(null);
    }
  };

  return (
    <>
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 sm:mb-7">
        <div className="flex items-center gap-3 sm:gap-3.5">
          <Lightbulb
            className="w-8 h-8 sm:w-10 sm:h-10 text-brand-accent shrink-0"
            aria-hidden="true"
          />
          <h1 className="font-title text-3xl sm:text-5xl font-normal text-brand-primary leading-none">
            Liste des Idées
          </h1>
        </div>

        <BoutonCouleur
          couleur="#78B72A"
          apparence="solid"
          onClick={() => navigate('/admin/idees/nouvelle')}
          className="w-full sm:w-auto justify-center rounded-xl px-5 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base font-medium gap-2"
        >
          <span aria-hidden="true">+</span>
          <span>Insérer</span>
        </BoutonCouleur>
      </header>

      <section
        aria-label="Filtres des idées"
        className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-6 mb-5 sm:mb-7"
      >
        <div className="relative">
          <input
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Rechercher une idée..."
            aria-label="Rechercher une idée"
            className="w-full rounded-xl border-[1.5px] border-brand-primary bg-white pl-4 pr-10 py-2.5 text-sm text-brand-primary placeholder:text-brand-primary/50 focus:outline-none focus:ring-2 focus:ring-brand-hover"
          />
          <Search
            className="w-4 h-4 text-brand-primary pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
        </div>

        <select
          value={promotionId}
          onChange={(e) =>
            setPromotionId(e.target.value ? Number(e.target.value) : '')
          }
          aria-label="Filtrer par promotion"
          className="w-full rounded-xl border-[1.5px] border-brand-primary bg-white px-4 py-2.5 text-sm text-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-hover cursor-pointer"
        >
          <option value="">Toutes les promotions</option>
          {promotions.map((promo) => (
            <option key={promo.id} value={promo.id}>
              {promo.code}
            </option>
          ))}
        </select>

        <select
          value={statusCode}
          onChange={(e) =>
            setStatusCode((e.target.value as IdeaStatusCode) || '')
          }
          aria-label="Filtrer par statut"
          className="w-full rounded-xl border-[1.5px] border-brand-primary bg-white px-4 py-2.5 text-sm text-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-hover cursor-pointer"
        >
          <option value="">Tous les status</option>
          {statuts.map((st) => (
            <option key={st.id} value={st.code}>
              {st.label}
            </option>
          ))}
        </select>
      </section>

      {erreur ? (
        <div
          role="alert"
          className="mb-5 rounded-xl bg-reject px-4 py-3 text-sm font-medium text-[#991B1B]"
        >
          {erreur}
        </div>
      ) : null}

      {/* Vue cartes sur téléphone */}
      <div className="flex flex-col gap-3 md:hidden">
        {chargement ? (
          <div className="rounded-2xl border-[1.5px] border-brand-primary/20 bg-white py-10 px-4 text-center text-sm text-brand-primary/70">
            Chargement des idées...
          </div>
        ) : idees.length === 0 ? (
          <div className="rounded-2xl border-[1.5px] border-brand-primary/20 bg-white py-10 px-4 text-center text-sm text-brand-primary/70">
            Aucune idée trouvée.
          </div>
        ) : (
          idees.map((idee) => {
            const estNouvelle = idee.status_code === 'nouvelle';
            const estDejaInseree =
              idee.status_code === 'retenue' || idee.status_code === 'publiee';
            const estEnCours = actionEnCoursId === idee.id;
            const actionActive = estNouvelle && !estEnCours;
            const codeStatut = idee.status_code as IdeaStatusCode;

            return (
              <article
                key={idee.id}
                onClick={
                  estDejaInseree
                    ? () => navigate(`/admin/idees/${idee.id}`)
                    : undefined
                }
                className={`rounded-2xl border-[1.5px] border-brand-primary/25 bg-white p-4 flex flex-col gap-3 transition-colors ${
                  estDejaInseree
                    ? 'cursor-pointer hover:bg-brand-primary/[0.03]'
                    : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-sans text-base font-semibold text-brand-primary break-words">
                    {idee.theme}
                  </h2>

                  <span
                    className={`inline-flex items-center justify-center rounded-md px-3 py-1 text-xs font-medium shrink-0 ${
                      BADGE_STATUT_CLASS[codeStatut] ??
                      'bg-table-bg text-brand-primary'
                    }`}
                  >
                    {idee.status_label}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-brand-primary/75">
                  <span>Soumis le {formaterDate(idee.created_at)}</span>
                  <span className="font-medium text-brand-primary">
                    Promo : {idee.promotion_code ?? '-'}
                  </span>
                </div>

                <div
                  onClick={(e) => e.stopPropagation()}
                  className="grid grid-cols-2 gap-2 pt-1"
                >
                  <BoutonCouleur
                    couleur={actionActive ? '#78B72A' : '#BDBDBD'}
                    apparence="solid"
                    disabled={!actionActive}
                    onClick={() => handleInserer(idee)}
                    className={`${BOUTON_ACTION_BASE} !w-full disabled:!opacity-100 disabled:!pointer-events-auto disabled:!cursor-not-allowed`}
                  >
                    Insérer
                  </BoutonCouleur>

                  <button
                    type="button"
                    disabled={!actionActive}
                    onClick={() => void handleRejeter(idee)}
                    className={`
                      ${BOUTON_ACTION_BASE} !w-full transition-colors
                      ${
                        actionActive
                          ? 'border-[#FE0101] text-[#FE0101] bg-white hover:bg-reject cursor-pointer'
                          : 'border-gray-200 text-gray-300 bg-white cursor-not-allowed'
                      }
                    `}
                  >
                    Rejeter
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Vue tableau sur tablette et ordinateur */}
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="text-left pl-6">
                Date de
                <br />
                soumission
              </TableHead>
              <TableHead>Promotion</TableHead>
              <TableHead>Thème</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {chargement ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-brand-primary/70">
                  Chargement des idées...
                </TableCell>
              </TableRow>
            ) : idees.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-brand-primary/70">
                  Aucune idée trouvée.
                </TableCell>
              </TableRow>
            ) : (
              idees.map((idee) => {
                const estNouvelle = idee.status_code === 'nouvelle';
                const estDejaInseree =
                  idee.status_code === 'retenue' ||
                  idee.status_code === 'publiee';
                const estEnCours = actionEnCoursId === idee.id;
                const actionActive = estNouvelle && !estEnCours;
                const codeStatut = idee.status_code as IdeaStatusCode;

                return (
                  <TableRow
                    key={idee.id}
                    onClick={
                      estDejaInseree
                        ? () => navigate(`/admin/idees/${idee.id}`)
                        : undefined
                    }
                    className={estDejaInseree ? 'cursor-pointer' : undefined}
                  >
                    <TableCell className="text-left pl-6">
                      {formaterDate(idee.created_at)}
                    </TableCell>
                    <TableCell>{idee.promotion_code ?? '-'}</TableCell>
                    <TableCell>{idee.theme}</TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex items-center justify-center rounded-md px-4 py-1 text-xs font-medium min-w-[88px] ${
                          BADGE_STATUT_CLASS[codeStatut] ??
                          'bg-table-bg text-brand-primary'
                        }`}
                      >
                        {idee.status_label}
                      </span>
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex flex-col items-center gap-1.5 w-24">
                        <BoutonCouleur
                          couleur={actionActive ? '#78B72A' : '#BDBDBD'}
                          apparence="solid"
                          disabled={!actionActive}
                          onClick={() => handleInserer(idee)}
                          className={`${BOUTON_ACTION_BASE} !w-full disabled:!opacity-100 disabled:!pointer-events-auto disabled:!cursor-not-allowed`}
                        >
                          Insérer
                        </BoutonCouleur>

                        <button
                          type="button"
                          disabled={!actionActive}
                          onClick={() => void handleRejeter(idee)}
                          className={`
                            ${BOUTON_ACTION_BASE} !w-full transition-colors
                            ${
                              actionActive
                                ? 'border-[#FE0101] text-[#FE0101] bg-white hover:bg-reject cursor-pointer'
                                : 'border-gray-200 text-gray-300 bg-white cursor-not-allowed'
                            }
                          `}
                        >
                          Rejeter
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </>
  );
}

export default IdeesElevesPage;