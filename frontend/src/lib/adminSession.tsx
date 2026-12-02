import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  adminsService,
  authService,
  ServiceError,
  supabase,
} from '@/lib/supabaseClient';
import type { AdminRow, CommunityRow } from '@/types/database';

const CLE_COMMUNAUTE = 'comuniv.activeCommunityId';
export const MESSAGE_ECHEC_CONNEXION = 'Identifiants invalides ou accès refusé.';

interface AdminSessionValue {
  /** true tant que la session est en cours de restauration. */
  chargement: boolean;
  admin: AdminRow | null;
  communities: CommunityRow[];
  community: CommunityRow | null;
  choisirCommunaute: (id: number) => void;
  connecter: (email: string, password: string) => Promise<void>;
  deconnecter: () => Promise<void>;
}

const AdminSessionContext = createContext<AdminSessionValue | null>(null);

function lireCommunauteMemorisee(): number | null {
  try {
    const v = window.localStorage.getItem(CLE_COMMUNAUTE);
    return v ? Number(v) : null;
  } catch {
    return null;
  }
}

function memoriserCommunaute(id: number | null) {
  try {
    if (id === null) window.localStorage.removeItem(CLE_COMMUNAUTE);
    else window.localStorage.setItem(CLE_COMMUNAUTE, String(id));
  } catch {
    /* stockage indisponible : on ignore */
  }
}

export function AdminSessionProvider({ children }: { children: ReactNode }) {
  const [chargement, setChargement] = useState(true);
  const [admin, setAdmin] = useState<AdminRow | null>(null);
  const [communities, setCommunities] = useState<CommunityRow[]>([]);
  const [communityId, setCommunityId] = useState<number | null>(null);

  const vider = useCallback(() => {
    setAdmin(null);
    setCommunities([]);
    setCommunityId(null);
  }, []);

  /** Charge le nom de l'admin et ses communautés. Renvoie un message d'erreur ou null. */
  const charger = useCallback(async (userId: string): Promise<string | null> => {
    const a = await adminsService.getById(userId);
    if (!a) return 'Ce compte n’est pas enregistré comme administrateur.';
    const liste = await adminsService.listCommunitiesOf(userId);
    if (liste.length === 0) return 'Ce compte administrateur n’est rattaché à aucune communauté.';
    const memo = lireCommunauteMemorisee();
    const active = liste.find((c) => c.id === memo) ?? liste[0];
    setAdmin(a);
    setCommunities(liste);
    setCommunityId(active.id);
    memoriserCommunaute(active.id);
    return null;
  }, []);

  // Restauration de la session au chargement de l'application
  useEffect(() => {
    let actif = true;
    (async () => {
      try {
        const userId = await authService.getUserId();
        if (userId) {
          const echec = await charger(userId);
          if (echec && actif) {
            await authService.signOut();
            vider();
          }
        }
      } catch (err) {
        console.error('Restauration de session impossible :', err);
        if (actif) vider();
      } finally {
        if (actif) setChargement(false);
      }
    })();
    return () => {
      actif = false;
    };
  }, [charger, vider]);

  // Session expirée / déconnexion depuis un autre onglet
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') vider();
    });
    return () => data.subscription.unsubscribe();
  }, [vider]);

  const connecter = useCallback(
    async (email: string, password: string) => {
      let userId: string;
      try {
        const { user } = await authService.signIn(email, password);
        userId = user.id;
      } catch {
        throw new ServiceError(MESSAGE_ECHEC_CONNEXION, 'AUTH');
      }
      const echec = await charger(userId);
      if (echec) {
        await authService.signOut();
        vider();
        throw new ServiceError(echec, 'NOT_ADMIN');
      }
    },
    [charger, vider],
  );

  const deconnecter = useCallback(async () => {
    try {
      await authService.signOut();
    } finally {
      memoriserCommunaute(null);
      vider();
    }
  }, [vider]);

  const choisirCommunaute = useCallback((id: number) => {
    setCommunityId(id);
    memoriserCommunaute(id);
  }, []);

  const community = communities.find((c) => c.id === communityId) ?? null;

  const value = useMemo<AdminSessionValue>(
    () => ({
      chargement,
      admin,
      communities,
      community,
      choisirCommunaute,
      connecter,
      deconnecter,
    }),
    [chargement, admin, communities, community, choisirCommunaute, connecter, deconnecter],
  );

  return <AdminSessionContext.Provider value={value}>{children}</AdminSessionContext.Provider>;
}

export function useAdminSession(): AdminSessionValue {
  const ctx = useContext(AdminSessionContext);
  if (!ctx) throw new Error('useAdminSession doit être utilisé dans <AdminSessionProvider>.');
  return ctx;
}

/** Id de la communauté active (à utiliser dans les pages protégées par RequireAdmin). */
export function useCommunityId(): number {
  const { community } = useAdminSession();
  if (!community) throw new Error('Aucune communauté active : page non protégée par RequireAdmin ?');
  return community.id;
}
