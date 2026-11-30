import logoImg from '@/assets/logo.png';
import { BoutonAction } from '@/components/ui/boutonAction';

interface AccueilPageProps {
  onProposerIdee?: () => void;
  illustrationSrc?: string;
}

export function AccueilPage({
  onProposerIdee,
  illustrationSrc,
}: AccueilPageProps) {
  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#FFFFFF] text-brand-primary font-sans flex flex-col">
      {/* En-tête : Logo en haut à gauche */}
      <header className="relative z-10 px-8 pt-7 md:px-14 md:pt-10">
        <a href="#accueil" className="inline-flex items-center">
          <img
            src={logoImg}
            alt="Logo"
            className="h-11 w-auto object-contain select-none"
          />
        </a>
      </header>

      {/* Contenu principal */}
      <main className="relative z-10 flex-1 flex items-center px-8 py-12 md:px-14 lg:px-20">
        <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-center gap-10">
          {/* Colonne gauche : Titre + Sous-titre + Bouton */}
          <div className="lg:col-span-6 flex flex-col items-start gap-6">
            <h1 className="font-title text-5xl sm:text-6xl md:text-7xl font-normal tracking-tight text-brand-primary leading-[1.08]">
              Une idée de contenu ?
              <br />
              Lance-la.
            </h1>

            <p className="max-w-xl font-sans text-lg sm:text-xl text-brand-primary/90 leading-relaxed">
              Dis-nous ce que tu aimerais voir sur nos supports : un thème, un
              sujet, une rubrique. Ton idée peut devenir un vrai contenu.
            </p>

            <div className="pt-2">
              <BoutonAction
                onClick={onProposerIdee}
                className="px-10 py-5 text-xl sm:text-2xl rounded-[20px]"
              >
                Proposer une idée
              </BoutonAction>
            </div>
          </div>

          {/* Colonne droite : Espace réservé à l'illustration (ampoule + main) */}
          <div className="lg:col-span-6 flex items-center justify-center lg:justify-end">
            {illustrationSrc ? (
              <img
                src={illustrationSrc}
                alt="Illustration d'idée créative"
                className="w-full max-w-xl xl:max-w-2xl object-contain pointer-events-none select-none"
              />
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}