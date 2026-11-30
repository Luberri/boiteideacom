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

// Optionnel : slug de la communauté ciblée (VITE_COMMUNITY_SLUG dans .env).
// Sans valeur, la première communauté (ordre alphabétique) est utilisée.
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

  // Chargement de la communauté et de ses promotions actives
  useEffect(() => {
    let annule = false;

    (async () => {
      try {
        const communaute = COMMUNITY_SLUG
          ? await communitiesService.getBySlug(COMMUNITY_SLUG)
          : (await communitiesService.list())[0] ?? null;
        console.log(communaute)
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

        {/* Illustration ancrée tout en bas */}
        <div className="mt-6 flex items-end justify-center">
          <img
            src={bottomImage}
            alt="Illustration boîte à idées"
            className="w-full max-w-[440px] xl:max-w-[500px] object-contain object-bottom block select-none pointer-events-none"
          />
        </div>
      </aside>

      {/* Colonne droite blanche (#FFFFFF) */}
      <main className="lg:col-span-7 flex items-center justify-center px-6 py-10 sm:px-12 lg:px-16">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-[640px] flex flex-col gap-7"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8">
            <ChampSelect
              id="promotion"
              label="Promotion"
              value={promotion}
              onChange={(e) => setPromotion(e.target.value)}
              options={promotions}
              disabled={chargementInitial}
              required
            />

            <ChampInput
              id="theme"
              label="Thème"
              type="text"
              placeholder="Ex. : astuces d’études"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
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

          {succes ? (
            <p
              role="status"
              className="rounded-xl border-[1.5px] border-brand-primary px-4 py-2.5 text-sm font-medium text-brand-primary"
            >
              Merci ! Ton idée a bien été envoyée.
            </p>
          ) : null}

          <div className="flex justify-end pt-1">
            <BoutonAction
              type="submit"
              disabled={envoi || chargementInitial || communityId === null}
              className="rounded-xl px-9 py-3.5 text-lg font-medium"
            >
              {envoi ? 'Envoi...' : 'Envoyer'}
            </BoutonAction>
          </div>
        </form>
      </main>
    </div>
  );
}

export default ProposerIdee;
