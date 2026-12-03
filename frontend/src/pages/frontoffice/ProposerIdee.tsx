import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import logoImg from '@/assets/logo.png';
import bottomImage from '@/assets/Image1.png';
import { BoutonAction } from '@/components/ui/BoutonAction';
import {
  communitiesService,
  ideasService,
  promotionsService,
  validerIdee,
} from '@/lib/supabaseClient';

interface OptionPromotion {
  value: string;
  label: string;
}

const COMMUNITY_SLUG = import.meta.env.VITE_COMMUNITY_SLUG as
  | string
  | undefined;

export function ProposerIdee() {
  const [communityId, setCommunityId] = useState<number | null>(null);
  const [promotions, setPromotions] = useState<OptionPromotion[]>([]);
  const [promotion, setPromotion] = useState('');
  const [theme, setTheme] = useState('');
  const [description, setDescription] = useState('');

  const [chargementInitial, setChargementInitial] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState(false);

  useEffect(() => {
    let annule = false;

    (async () => {
      try {
        const communaute = COMMUNITY_SLUG
          ? await communitiesService.getBySlug(COMMUNITY_SLUG)
          : (await communitiesService.list())[0] ?? null;

        if (!communaute) throw new Error('Aucune communauté disponible.');

        const liste = await promotionsService.listByCommunity(
          communaute.id,
          true,
        );
        if (annule) return;

        setCommunityId(communaute.id);
        setPromotions(
          liste.map((p) => ({ value: String(p.id), label: p.code })),
        );
      } catch {
        if (!annule) {
          setErreur(
            'Impossible de charger le formulaire. Réessayez plus tard.',
          );
        }
      } finally {
        if (!annule) setChargementInitial(false);
      }
    })();

    return () => {
      annule = true;
    };
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErreur(null);
    setSucces(false);

    if (communityId === null) {
      setErreur('Communauté introuvable. Rechargez la page.');
      return;
    }

    const erreurs = validerIdee({ theme, description });
    if (erreurs.length) {
      setErreur(erreurs.join(' '));
      return;
    }

    setEnvoi(true);
    try {
      await ideasService.create({
        community_id: communityId,
        promotion_id: Number(promotion),
        theme,
        description,
      });
      setSucces(true);
      setPromotion('');
      setTheme('');
      setDescription('');
    } catch (err) {
      setErreur(
        err instanceof Error
          ? err.message
          : 'Une erreur est survenue lors de l’envoi.',
      );
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#FFFFFF] font-sans overflow-x-hidden">
      {/* Colonne gauche bleue (#283D90) */}
      <aside className="lg:col-span-5 bg-brand-primary text-white flex flex-col justify-between overflow-hidden pt-6 px-6 pb-5 sm:pt-9 sm:px-10 lg:pt-11 lg:px-12 lg:pb-0">
        <div className="flex flex-col gap-6 sm:gap-10 lg:gap-14">
          <Link
            to="/"
            aria-label="Retour à l'accueil"
            className="inline-flex items-center w-fit focus:outline-none"
          >
            <img
              src={logoImg}
              alt="Logo"
              className="h-8 sm:h-10 w-auto object-contain select-none"
            />
          </Link>

          <h1 className="font-title text-4xl sm:text-6xl xl:text-[68px] font-normal leading-[1.05] tracking-normal text-white">
            Proposer
            <br />
            une idée
          </h1>
        </div>

        <div className="hidden lg:flex mt-4 items-end justify-start -ml-6 xl:-ml-10">
          <img
            src={bottomImage}
            alt="Illustration boîte à idées"
            className="w-full max-w-[490px] xl:max-w-[560px] object-contain object-left-bottom block select-none pointer-events-none"
          />
        </div>
      </aside>

      {/* Colonne droite blanche (#FFFFFF) */}
      <main className="lg:col-span-7 relative flex flex-col bg-[#FFFFFF] text-brand-primary">
        {/* Bannière verte en haut lors d'un envoi réussi */}
        {succes ? (
          <div
            role="status"
            aria-live="polite"
            className="w-full bg-brand-accent text-white rounded-b-2xl sm:rounded-b-3xl py-4 sm:py-6 px-4 sm:px-6 text-center shadow-sm z-20"
          >
            <p className="font-sans text-lg sm:text-2xl font-medium tracking-normal">
              Envoyé avec succès !
            </p>
          </div>
        ) : null}

        <div className="flex-1 flex flex-col items-center justify-center px-5 py-8 sm:px-10 sm:py-12 lg:px-14 xl:px-20">
          <form
            onSubmit={handleSubmit}
            aria-hidden={succes}
            className={`w-full max-w-[660px] flex flex-col gap-6 sm:gap-8 transition-all duration-300 ${
              succes
                ? 'blur-[3px] opacity-65 pointer-events-none select-none'
                : ''
            }`}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-10">
              {/* Promotion */}
              <div className="flex flex-col gap-2.5">
                <label
                  htmlFor="promotion"
                  className="font-sans text-lg sm:text-xl font-semibold text-brand-primary leading-tight"
                >
                  Promotion
                </label>
                <div className="relative">
                  <select
                    id="promotion"
                    value={promotion}
                    onChange={(e) => setPromotion(e.target.value)}
                    disabled={chargementInitial || succes}
                    required
                    className="w-full appearance-none rounded-2xl border-[1.5px] border-brand-primary bg-white pl-5 pr-11 py-3.5 font-sans text-sm sm:text-base text-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-hover disabled:opacity-60 cursor-pointer"
                  >
                    <option value="">Sélectionner</option>
                    {promotions.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-primary"
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Thème */}
              <div className="flex flex-col gap-2.5">
                <label
                  htmlFor="theme"
                  className="font-sans text-lg sm:text-xl font-semibold text-brand-primary leading-tight"
                >
                  Thème
                </label>
                <input
                  id="theme"
                  type="text"
                  placeholder="Ex. : astuces d’études"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  disabled={succes}
                  minLength={3}
                  maxLength={100}
                  required
                  className="w-full rounded-2xl border-[1.5px] border-brand-primary bg-white px-5 py-3.5 font-sans text-sm sm:text-base text-brand-primary placeholder:text-brand-primary/45 focus:outline-none focus:ring-2 focus:ring-brand-hover disabled:opacity-60"
                />
              </div>
            </div>

            {/* Description */}
            <div className="flex flex-col gap-2.5">
              <label
                htmlFor="description"
                className="font-sans text-lg sm:text-xl font-semibold text-brand-primary leading-tight"
              >
                Description
              </label>
              <textarea
                id="description"
                rows={6}
                placeholder="De quoi ca parle ? Sous quelle forme ( vidéo, photo,etc....) ?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={succes}
                minLength={10}
                maxLength={2000}
                required
                className="w-full min-h-[155px] sm:min-h-[185px] rounded-2xl border-[1.5px] border-brand-primary bg-white px-5 py-4 font-sans text-sm sm:text-base text-brand-primary placeholder:text-brand-primary/45 leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand-hover disabled:opacity-60 resize-y"
              />
            </div>

            {erreur ? (
              <p
                role="alert"
                className="rounded-xl bg-reject px-4 py-2.5 text-sm font-medium text-[#991B1B]"
              >
                {erreur}
              </p>
            ) : null}

            <div className="flex justify-end pt-2">
              <BoutonAction
                type="submit"
                disabled={
                  envoi || chargementInitial || communityId === null || succes
                }
                className="w-full sm:w-auto justify-center rounded-2xl px-10 sm:px-12 py-3.5 sm:py-4 text-base sm:text-xl font-medium"
              >
                {envoi ? 'Envoi...' : 'Envoyer'}
              </BoutonAction>
            </div>
          </form>

          {succes ? (
            <button
              type="button"
              onClick={() => setSucces(false)}
              className="mt-5 sm:mt-6 z-20 w-full sm:w-auto rounded-xl border-[1.5px] border-brand-primary bg-white px-5 py-2.5 text-sm font-medium text-brand-primary hover:bg-brand-primary/5 transition-colors cursor-pointer"
            >
              Proposer une autre idée
            </button>
          ) : null}
        </div>
      </main>
    </div>
  );
}

export default ProposerIdee;