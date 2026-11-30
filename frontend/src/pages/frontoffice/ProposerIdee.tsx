import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import logoImg from '@/assets/logo.png';
import bottomImage from '@/assets/Image1.png';
import { BoutonAction } from '@/components/ui/boutonAction';
import {
  ChampInput,
  ChampSelect,
  ChampTextarea,
} from '@/components/ui/FormFields';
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

const COMMUNITY_SLUG = import.meta.env.VITE_COMMUNITY_SLUG as string | undefined;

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

        const liste = await promotionsService.listByCommunity(communaute.id, true);
        if (annule) return;

        setCommunityId(communaute.id);
        setPromotions(
          liste.map((p) => ({ value: String(p.id), label: p.code })),
        );
      } catch {
        if (!annule) {
          setErreur('Impossible de charger le formulaire. Réessayez plus tard.');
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
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#FFFFFF] font-sans">
      {/* Colonne gauche bleue (#283D90) */}
      <aside className="lg:col-span-5 bg-brand-primary text-white flex flex-col justify-between overflow-hidden pt-7 px-8 md:px-12 pb-0">
        <div className="flex flex-col gap-12">
          <Link to="/" className="inline-flex items-center w-fit">
            <img
              src={logoImg}
              alt="Logo"
              className="h-10 w-auto object-contain select-none"
            />
          </Link>

          <h1 className="font-title text-5xl sm:text-6xl xl:text-[64px] font-normal leading-[1.06] tracking-normal text-white">
            Proposer
            <br />
            une idée
          </h1>
        </div>

        <div className="mt-6 flex items-end justify-center">
          <img
            src={bottomImage}
            alt="Illustration boîte à idées"
            className="w-full max-w-[440px] xl:max-w-[500px] object-contain object-bottom block select-none pointer-events-none"
          />
        </div>
      </aside>

      {/* Colonne droite blanche (#FFFFFF) */}
      <main className="lg:col-span-7 relative flex flex-col bg-[#FFFFFF]">
        {/* Bannière verte en haut lors d'un envoi réussi */}
        {succes ? (
          <div
            role="status"
            aria-live="polite"
            className="w-full bg-brand-accent text-white rounded-b-3xl py-6 px-6 text-center shadow-sm z-20"
          >
            <p className="font-sans text-xl sm:text-2xl font-medium tracking-normal">
              Envoyé avec succès !
            </p>
          </div>
        ) : null}

        <div className="flex-1 flex flex-col items-center justify-center px-6 py-10 sm:px-12 lg:px-16">
          <form
            onSubmit={handleSubmit}
            aria-hidden={succes}
            className={`w-full max-w-[640px] flex flex-col gap-7 transition-all duration-300 ${
              succes
                ? 'blur-[3px] opacity-65 pointer-events-none select-none'
                : ''
            }`}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8">
              <ChampSelect
                id="promotion"
                label="Promotion"
                value={promotion}
                onChange={(e) => setPromotion(e.target.value)}
                options={promotions}
                disabled={chargementInitial || succes}
                required
              />

              <ChampInput
                id="theme"
                label="Thème"
                type="text"
                placeholder="Ex. : astuces d’études"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                disabled={succes}
                minLength={3}
                maxLength={100}
                required
              />
            </div>

            <ChampTextarea
              id="description"
              label="Description"
              placeholder="De quoi ca parle ? Sous quelle forme ( vidéo, photo,etc....) ?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={succes}
              minLength={10}
              maxLength={2000}
              required
            />

            {erreur ? (
              <p
                role="alert"
                className="rounded-xl bg-reject px-4 py-2.5 text-sm font-medium text-[#991B1B]"
              >
                {erreur}
              </p>
            ) : null}

            <div className="flex justify-end pt-1">
              <BoutonAction
                type="submit"
                disabled={
                  envoi || chargementInitial || communityId === null || succes
                }
                className="rounded-xl px-9 py-3.5 text-lg font-medium"
              >
                {envoi ? 'Envoi...' : 'Envoyer'}
              </BoutonAction>
            </div>
          </form>

          {succes ? (
            <button
              type="button"
              onClick={() => setSucces(false)}
              className="mt-6 z-20 rounded-xl border-[1.5px] border-brand-primary bg-white px-5 py-2.5 text-sm font-medium text-brand-primary hover:bg-brand-primary/5 transition-colors cursor-pointer"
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
