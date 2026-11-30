import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import logoImg from '@/assets/logo.png';
import bottomImage from '@/assets/Image1.png';
import { BoutonAction } from '@/components/ui/boutonAction';
import {
  ChampInput,
  ChampSelect,
  ChampTextarea,
} from '@/components/ui/FormFields';

const PROMOTIONS = [
  { value: 'DS 05', label: 'DS 05' },
  { value: 'DS 06', label: 'DS 06' },
  { value: 'P 18', label: 'P 18' },
  { value: 'P 19', label: 'P 19' },
];

export function ProposerIdee() {
  const [promotion, setPromotion] = useState('');
  const [theme, setTheme] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    console.log({ promotion, theme, description });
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
              options={PROMOTIONS}
              required
            />

            <ChampInput
              id="theme"
              label="Thème"
              type="text"
              placeholder="Ex. : astuces d’études"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              required
            />
          </div>

          <ChampTextarea
            id="description"
            label="Description"
            placeholder="De quoi ca parle ? Sous quelle forme ( vidéo, photo,etc....) ?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />

          <div className="flex justify-end pt-1">
            <BoutonAction
              type="submit"
              className="rounded-xl px-9 py-3.5 text-lg font-medium"
            >
              Envoyer
            </BoutonAction>
          </div>
        </form>
      </main>
    </div>
  );
}

export default ProposerIdee;