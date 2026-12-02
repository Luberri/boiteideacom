import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Calendar, CalendarDays, Clock, Lightbulb } from 'lucide-react';
import { Navbar, type NavSection } from '@/components/ui/navbar';
import { BoutonCouleur } from '@/components/ui/BoutonCouleur';
import { MiniCalendrier } from '@/components/ui/MiniCalendrier';
import { AdminUserMenu } from '@/components/ui/AdminUserMenu';
import { useCommunityId } from '@/lib/adminSession';
import { BoutonVariante } from '@/components/ui/BoutonVariante';
import {
  ChampInput,
  ChampSelect,
  ChampTextarea,
} from '@/components/ui/FormFields';
import {
  ideasService,
  promotionsService,
  publicationsService,
  ServiceError,
} from '@/lib/supabaseClient';
import type {
  PromotionRow,
  VIdeaRow,
  VPublicationRow,
} from '@/types/database';

function getDateParDefaut(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function IdeeDetailPublicationPage() {
  const navigate = useNavigate();
  const communityId = useCommunityId();
  const { id } = useParams<{ id?: string }>();
  const estModeCreation = !id || id === 'nouvelle';
  const [searchParams] = useSearchParams();
  const dateParam = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.get('date') ?? '')
    ? (searchParams.get('date') as string)
    : null;
  const [calendrierOuvert, setCalendrierOuvert] = useState(false);

  const [idee, setIdee] = useState<VIdeaRow | null>(null);
  const [pubExistante, setPubExistante] = useState<VPublicationRow | null>(
    null,
  );
  const [promotions, setPromotions] = useState<PromotionRow[]>([]);
  const [promotionId, setPromotionId] = useState<string>('');

  const [theme, setTheme] = useState('');
  const [description, setDescription] = useState('');
  const [datePublication, setDatePublication] = useState(() => dateParam ?? getDateParDefaut());
  const [heurePublication, setHeurePublication] = useState('11:45');

  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    let actif = true;

    async function chargerDonnees() {
      setChargement(true);
      setErreur(null);

      try {
        const promos = await promotionsService.listByCommunity(
          communityId,
          true,
        );
        if (!actif) return;
        setPromotions(promos);
        if (promos.length > 0) {
          setPromotionId((prev) => prev || String(promos[0].id));
        }

        if (estModeCreation || !id) {
          setIdee(null);
          setPubExistante(null);
          setTheme('');
          setDescription('');
          setDatePublication(dateParam ?? getDateParDefaut());
          setHeurePublication('11:45');
          return;
        }

        const [dataIdee, pub] = await Promise.all([
          ideasService.getById(id),
          publicationsService.getByIdeaId(id),
        ]);

        if (!actif) return;

        if (!dataIdee) {
          setErreur('Idée introuvable.');
          return;
        }

        setIdee(dataIdee);
        setPubExistante(pub);
        setTheme(pub?.title ?? dataIdee.theme);
        setDescription(dataIdee.description);

        if (!pub && dateParam) setDatePublication(dateParam);

        if (pub?.scheduled_at) {
          const dt = new Date(pub.scheduled_at);
          if (!Number.isNaN(dt.getTime())) {
            const y = dt.getFullYear();
            const m = String(dt.getMonth() + 1).padStart(2, '0');
            const d = String(dt.getDate()).padStart(2, '0');
            const hh = String(dt.getHours()).padStart(2, '0');
            const mm = String(dt.getMinutes()).padStart(2, '0');
            setDatePublication(`${y}-${m}-${d}`);
            setHeurePublication(`${hh}:${mm}`);
          }
        }
      } catch (err) {
        if (!actif) return;
        setErreur(
          err instanceof ServiceError
            ? err.message
            : 'Erreur lors du chargement.',
        );
      } finally {
        if (actif) setChargement(false);
      }
    }

    void chargerDonnees();

    return () => {
      actif = false;
    };
  }, [communityId, estModeCreation, id, dateParam]);

  const handleNouvelAjout = () => {
    setErreur(null);
    setIdee(null);
    setPubExistante(null);
    setTheme('');
    setDescription('');
    setDatePublication(getDateParDefaut());
    setHeurePublication('11:45');
    if (promotions.length > 0) {
      setPromotionId(String(promotions[0].id));
    }
    navigate('/admin/idees/nouvelle');
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setErreur(null);
    setEnregistrement(true);

    try {
      const scheduledIso = new Date(
        `${datePublication}T${heurePublication}:00`,
      ).toISOString();
      const titrePropre = theme.trim();
      const descriptionPropre = description.trim();

      if (!titrePropre) {
        throw new ServiceError('Le thème est requis.', 'VALIDATION');
      }

      if (idee) {
        // Mise à jour d'une publication existante ou création depuis une idée retenue
        if (pubExistante && pubExistante.version !== undefined) {
          await publicationsService.update(
            pubExistante.id,
            pubExistante.version,
            {
              title: titrePropre,
              scheduled_at: scheduledIso,
            },
          );
        } else {
          // Idée encore « nouvelle » : on la retient avant de planifier sa publication
          if (idee.status_code === 'nouvelle') {
            await ideasService.retenir(idee.id, idee.version);
          }
          await publicationsService.create({
            community_id: communityId,
            idea_id: idee.id,
            title: titrePropre,
            scheduled_at: scheduledIso,
          });
        }
      } else {
        // Ajout complet : création d'une nouvelle idée puis planification de sa publication
        const promoChoisie = Number(promotionId) || promotions[0]?.id;
        if (!promoChoisie) {
          throw new ServiceError(
            'Veuillez sélectionner une promotion.',
            'VALIDATION',
          );
        }

        await publicationsService.createWithNewIdea({
          community_id: communityId,
          promotion_id: promoChoisie,
          theme: titrePropre,
          description: descriptionPropre,
          title: titrePropre,
          scheduled_at: scheduledIso,
        });
      }

      navigate('/calendrier');
    } catch (err) {
      setErreur(
        err instanceof ServiceError
          ? err.message
          : 'Impossible d’enregistrer la publication.',
      );
    } finally {
      setEnregistrement(false);
    }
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
      <Navbar activeSection="nouvelle-idee" onSelectSection={handleSelectNav} />

      <div className="flex-1 flex flex-col min-w-0 px-6 py-6 sm:px-10 lg:px-14">
        {/* Barre supérieure : lien Admin */}
        <div className="flex justify-end mb-2">
          <AdminUserMenu />
        </div>

        {/* En-tête : Titre + bouton + Insérer */}
        <header className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3.5">
            <Lightbulb
              className="w-10 h-10 text-brand-accent shrink-0"
              aria-hidden="true"
            />
            <h1 className="font-title text-4xl sm:text-5xl font-normal text-brand-primary leading-none">
              Idées détail
            </h1>
          </div>

          <BoutonCouleur
            couleur="#78B72A"
            apparence="solid"
            type="button"
            onClick={handleNouvelAjout}
            disabled={chargement || enregistrement}
            className="rounded-xl px-6 py-3 text-base font-medium gap-2"
          >
            <span aria-hidden="true">+</span>
            <span>Insérer</span>
          </BoutonCouleur>
        </header>

        {erreur ? (
          <div
            role="alert"
            className="mb-6 rounded-xl bg-reject px-4 py-3 text-sm font-medium text-[#991B1B]"
          >
            {erreur}
          </div>
        ) : null}

        {chargement ? (
          <p className="text-sm text-brand-primary/70 py-8">
            Chargement des détails...
          </p>
        ) : (
          <div className="flex flex-col lg:flex-row items-start gap-8">
          <form
            id="form-detail-publication"
            onSubmit={handleSubmit}
            className="w-full max-w-4xl flex-1 flex flex-col gap-7"
          >
            {/* Thème (+ Promotion uniquement en mode ajout libre) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl">
              <ChampInput
                id="detail-theme"
                label="Thème"
                type="text"
                placeholder="Ex. : astuces d’études"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                required
              />

              {!idee ? (
                <ChampSelect
                  id="detail-promotion"
                  label="Promotion"
                  value={promotionId}
                  onChange={(e) => setPromotionId(e.target.value)}
                  options={promotions.map((p) => ({
                    value: String(p.id),
                    label: p.code,
                  }))}
                  required
                />
              ) : null}
            </div>

            {/* Description */}
            <ChampTextarea
              id="detail-description"
              label="Description"
              rows={5}
              placeholder="Décrivez le contenu de la publication..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />

            {/* Date de publication + Heure */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-lg">
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="date-publication"
                  className="font-sans text-lg font-semibold text-brand-primary leading-tight"
                >
                  Date de publication
                </label>
                <div className="relative">
                  <Calendar
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-primary"
                    aria-hidden="true"
                  />
                  <input
                    id="date-publication"
                    type="date"
                    value={datePublication}
                    onChange={(e) => setDatePublication(e.target.value)}
                    required
                    className="w-full rounded-xl border-[1.5px] border-brand-primary bg-white pl-10 pr-4 py-2.5 font-sans text-sm text-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-hover"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="heure-publication"
                  className="font-sans text-lg font-semibold text-brand-primary leading-tight"
                >
                  Heure
                </label>
                <div className="relative">
                  <Clock
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-primary"
                    aria-hidden="true"
                  />
                  <input
                    id="heure-publication"
                    type="time"
                    value={heurePublication}
                    onChange={(e) => setHeurePublication(e.target.value)}
                    required
                    className="w-full rounded-xl border-[1.5px] border-brand-primary bg-white pl-10 pr-4 py-2.5 font-sans text-sm text-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-hover"
                  />
                </div>
              </div>
            </div>

            <div>
              <BoutonVariante
                variante="transparent"
                type="button"
                onClick={() => setCalendrierOuvert((o) => !o)}
                aria-expanded={calendrierOuvert}
                className="rounded-xl px-5 py-2.5 text-base font-medium gap-2"
              >
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                <span>{calendrierOuvert ? 'Masquer le calendrier' : 'Afficher le calendrier'}</span>
              </BoutonVariante>
            </div>

            {/* Boutons Annuler / Valider en bas à droite */}
            <div className="flex flex-wrap items-center justify-end gap-4 pt-6">
              <BoutonVariante
                variante="transparent"
                onClick={() => navigate('/admin/idees')}
                className="rounded-2xl px-8 py-3.5 text-lg font-medium"
              >
                Annuler
              </BoutonVariante>

              <BoutonVariante
                variante="primary"
                type="submit"
                disabled={enregistrement}
                className="rounded-2xl px-9 py-3.5 text-lg font-medium"
              >
                {enregistrement ? 'Validation...' : 'Valider'}
              </BoutonVariante>
            </div>
          </form>

          {calendrierOuvert ? (
            <div className="w-full lg:w-80 shrink-0">
              <MiniCalendrier value={datePublication} onSelect={setDatePublication} />
            </div>
          ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

export default IdeeDetailPublicationPage;