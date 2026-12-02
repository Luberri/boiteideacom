import { useCallback, useEffect, useMemo, useState } from 'react';
import { publicationsService, ServiceError } from '@/lib/supabaseClient';
import { bornesMoisIso, cleJourDepuisDate } from '@/lib/calendrier';
import type { VPublicationRow } from '@/types/database';

/** Charge les publications d'un mois via `publicationsService` et les groupe par jour (YYYY-MM-DD). */
export function usePublicationsDuMois(communityId: number, annee: number, mois: number) {
  const [publications, setPublications] = useState<VPublicationRow[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const { from, to } = bornesMoisIso(annee, mois);
      const page = await publicationsService.list(communityId, {
        from,
        to,
        page: 1,
        pageSize: 100,
      });
      setPublications(page.data);
    } catch (err) {
      setErreur(
        err instanceof ServiceError
          ? err.message
          : 'Impossible de charger les publications du mois.',
      );
    } finally {
      setChargement(false);
    }
  }, [communityId, annee, mois]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const publicationsParJour = useMemo(() => {
    const map = new Map<string, VPublicationRow[]>();
    for (const pub of publications) {
      if (!pub.scheduled_at) continue;
      const dt = new Date(pub.scheduled_at);
      if (Number.isNaN(dt.getTime())) continue;
      const cle = cleJourDepuisDate(dt);
      const existantes = map.get(cle) ?? [];
      existantes.push(pub);
      map.set(cle, existantes);
    }
    return map;
  }, [publications]);

  return { publications, publicationsParJour, chargement, erreur, recharger: charger };
}
