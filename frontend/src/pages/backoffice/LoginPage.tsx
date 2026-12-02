import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import logoImg from '@/assets/logo.png';
import { BoutonAction } from '@/components/ui/BoutonAction';
import { ChampInput } from '@/components/ui/FormFields';
import { ServiceError } from '@/lib/supabaseClient';
import { MESSAGE_ECHEC_CONNEXION, useAdminSession } from '@/lib/adminSession';

export function LoginPage() {
  const navigate = useNavigate();
  const { connecter } = useAdminSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErreur(null);
    setChargement(true);

    try {
      await connecter(email, password);
      navigate('/admin/idees/nouvelle', { replace: true });
    } catch (err) {
      setErreur(err instanceof ServiceError ? err.message : MESSAGE_ECHEC_CONNEXION);
    } finally {
      setChargement(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#FFFFFF] text-brand-primary font-sans flex flex-col">
      {/* En-tête : Logo en haut à gauche */}
      <header className="px-8 pt-7 md:px-14 md:pt-8">
        <Link to="/" className="inline-flex items-center w-fit">
          <img
            src={logoImg}
            alt="Logo"
            className="h-10 w-auto object-contain select-none"
          />
        </Link>
      </header>

      {/* Formulaire de connexion centré */}
      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-2xl border-[1.5px] border-brand-primary bg-white p-8 sm:p-10">
          <div className="mb-8">
            <h1 className="font-title text-4xl sm:text-5xl font-normal text-brand-primary leading-tight">
              Connexion Admin
            </h1>
            <p className="mt-2 text-sm text-brand-primary/80">
              Accédez à l’espace de gestion des idées et du calendrier.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <ChampInput
              id="admin-email"
              label="Adresse e-mail"
              type="email"
              placeholder="admin@exemple.fr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />

            <ChampInput
              id="admin-password"
              label="Mot de passe"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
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

            <div className="pt-2 flex flex-col gap-3">
              <BoutonAction
                type="submit"
                disabled={chargement}
                className="w-full py-3.5 text-lg rounded-xl"
              >
                {chargement ? 'Connexion...' : 'Se connecter'}
              </BoutonAction>

              <Link
                to="/"
                className="text-center text-sm text-brand-primary/80 hover:underline pt-1"
              >
                Retour à l’accueil
              </Link>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

export default LoginPage;
