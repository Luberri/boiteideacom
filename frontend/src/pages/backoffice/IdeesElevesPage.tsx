import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lightbulb, Search, User } from 'lucide-react';
import { Navbar, type NavSection } from '@/components/ui/navbar';
import { BoutonCouleur } from '@/components/ui/BoutonCouleur';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import {
  authService,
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

interface IdeesElevesPageProps {
  communityId: number;
}

const BADGE_STATUT_CLASS: Record<IdeaStatusCode, string> = {
  nouvelle: 'bg-table-bg text-brand-primary',
  retenue: 'bg-brand-accent/70 text-brand-primary',
  publiee: 'bg-brand-primary text-white',
  rejetee: 'bg-reject text-[#991B1B]',
};

function formaterDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function IdeesElevesPage({ communityId }: IdeesElevesPageProps) {
  const navigate = useNavigate();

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
      console.log('Fetching ideas with filters')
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

  const handleInserer = async (idee: VIdeaRow) => {
    if (idee.status_code !== 'nouvelle') return;
    setActionEnCoursId(idee.id);
    setErreur(null);
    try {
      const adminId = await authService.getUserId();
      await ideasService.retenir(idee.id, adminId);
      await chargerIdees();
    } catch (err) {
      setErreur(
        err instanceof ServiceError
          ? err.message
          : "Impossible d'insérer cette idée.",
      );
    } finally {
      setActionEnCoursId(null);
    }
  };

  const handleRejeter = async (idee: VIdeaRow) => {
    if (idee.status_code !== 'nouvelle') return;
    const raison =
      window.prompt('Raison du rejet (optionnelle) :', '') ?? undefined;
    setActionEnCoursId(idee.id);
    setErreur(null);
    try {
      const adminId = await authService.getUserId();
      await ideasService.rejeter(idee.id, raison?.trim() || 'Refusée', adminId);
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

  const handleSelectNav = (section: NavSection) => {
    if (section === 'nouvelle-idee') {
      navigate('/admin/idees/nouvelle');
    } else if (section === 'calendrier') {
      navigate('/calendrier');
    } else {
      navigate('/admin');
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-[#FFFFFF] text-brand-primary font-sans">
      <Navbar
        activeSection="idees-eleves"
        onSelectSection={handleSelectNav}
      />

      <div className="flex-1 flex flex-col min-w-0 px-6 py-6 sm:px-10 lg:px-14">
        <div className="flex justify-end mb-2">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="inline-flex items-center gap-2 text-base font-medium text-brand-primary hover:opacity-80 cursor-pointer"
          >
            <User className="w-5 h-5" aria-hidden="true" />
            <span>Admin</span>
          </button>
        </div>

        <header className="flex flex-wrap items-center justify-between gap-4 mb-7">
          <div className="flex items-center gap-3.5">
            <Lightbulb
              className="w-10 h-10 text-brand-accent shrink-0"
              aria-hidden="true"
            />
            <h1 className="font-title text-4xl sm:text-5xl font-normal text-brand-primary leading-none">
              Liste des idees
            </h1>
          </div>

          <BoutonCouleur
            couleur="#78B72A"
            apparence="solid"
            onClick={() => navigate('/admin/idees/nouvelle')}
            className="rounded-xl px-6 py-3 text-base font-medium gap-2"
          >
            <span aria-hidden="true">+</span>
            <span>Insérer</span>
          </BoutonCouleur>
        </header>

        <section
          aria-label="Filtres des idées"
          className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-7"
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
                          onClick={() => void handleInserer(idee)}
                          className="w-full rounded-md px-3 py-1.5 text-xs font-medium disabled:opacity-100 disabled:cursor-not-allowed"
                        >
                          Insérer
                        </BoutonCouleur>

                        <button
                          type="button"
                          disabled={!actionActive}
                          onClick={() => void handleRejeter(idee)}
                          className={`
                            w-full rounded-md border px-3 py-1 text-xs font-medium transition-colors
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
    </div>
  );
}

export default IdeesElevesPage;