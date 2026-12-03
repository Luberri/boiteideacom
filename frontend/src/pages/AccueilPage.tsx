import { useNavigate } from 'react-router-dom';
import logoImg from '@/assets/logo.png';
import { BoutonAction } from '@/components/ui/BoutonAction';
import Image2 from '@/assets/Image2.png';

interface AccueilPageProps {
  onProposerIdee?: () => void;
}

export function AccueilPage({ onProposerIdee }: AccueilPageProps) {
  const navigate = useNavigate();

  const handleProposerIdee = () => {
    if (onProposerIdee) {
      onProposerIdee();
    } else {
      navigate('/proposer');
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#FFFFFF] text-brand-primary font-sans flex flex-col">
      {/* Logo en haut à gauche */}
      <header className="relative z-20 px-5 pt-5 sm:px-8 sm:pt-6 md:px-14 md:pt-8 shrink-0">
        <a href="/" className="inline-flex items-center">
          <img
            src={logoImg}
            alt="Logo"
            className="h-8 sm:h-10 w-auto object-contain select-none"
          />
        </a>
      </header>

      {/* Contenu principal */}
      <main className="relative flex-1 flex flex-col justify-center px-5 py-8 sm:px-8 sm:py-10 md:px-14 lg:px-20">
        <div className="relative z-10 w-full max-w-7xl mx-auto pb-4 lg:pb-14">
          <div className="max-w-2xl flex flex-col items-start gap-4 sm:gap-5">
            <h1 className="font-title text-3xl sm:text-5xl lg:text-[64px] xl:text-[72px] font-normal tracking-tight text-brand-primary leading-[1.1] lg:whitespace-nowrap">
              Une idée de contenu ?
              <br />
              Lance-la.
            </h1>

            <p className="max-w-[460px] font-sans text-sm sm:text-base text-brand-primary/90 leading-relaxed">
              Dis-nous ce que tu aimerais voir sur nos supports : un thème, un
              sujet, une rubrique. Ton idée peut devenir un vrai contenu.
            </p>

            <div className="pt-1 sm:pt-2 w-full sm:w-auto">
              <BoutonAction
                onClick={handleProposerIdee}
                className="w-full sm:w-auto justify-center px-7 sm:px-9 py-3.5 sm:py-4 text-base sm:text-xl rounded-[18px]"
              >
                Proposer une idée
              </BoutonAction>
            </div>
          </div>
        </div>

        {/* Illustration ancrée en bas à droite sur desktop */}
        <img
          src={Image2}
          alt="Main pointant vers une ampoule d'idée"
          className="
            pointer-events-none select-none
            hidden md:block
            absolute right-0 bottom-0 z-0
            w-[50%] lg:w-[54%] xl:w-[58%] max-w-none
            h-auto object-contain object-right-bottom
          "
        />

        {/* Version mobile / tablette sous le bouton */}
        <img
          src={Image2}
          alt="Main pointant vers une ampoule d'idée"
          className="
            pointer-events-none select-none
            md:hidden
            mt-6 w-full max-w-[280px] sm:max-w-md mx-auto object-contain
          "
        />
      </main>
    </div>
  );
}

export default AccueilPage;