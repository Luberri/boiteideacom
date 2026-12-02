export const MOIS_FR = [
  { value: 0, label: 'Janvier' },
  { value: 1, label: 'Février' },
  { value: 2, label: 'Mars' },
  { value: 3, label: 'Avril' },
  { value: 4, label: 'Mai' },
  { value: 5, label: 'Juin' },
  { value: 6, label: 'Juillet' },
  { value: 7, label: 'Août' },
  { value: 8, label: 'Septembre' },
  { value: 9, label: 'Octobre' },
  { value: 10, label: 'Novembre' },
  { value: 11, label: 'Décembre' },
] as const;

const RE_CLE = /^\d{4}-\d{2}-\d{2}$/;

/** Clé de jour locale `YYYY-MM-DD` à partir d'une année, d'un index de mois (0-11) et d'un jour. */
export function cleJour(annee: number, mois: number, jour: number): string {
  return `${annee}-${String(mois + 1).padStart(2, '0')}-${String(jour).padStart(2, '0')}`;
}

/** Clé de jour locale `YYYY-MM-DD` d'une date. */
export function cleJourDepuisDate(date: Date): string {
  return cleJour(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Analyse une clé `YYYY-MM-DD` ; retourne null si invalide. */
export function analyserCle(cle: string): { annee: number; mois: number } | null {
  if (!RE_CLE.test(cle)) return null;
  const d = new Date(`${cle}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  return { annee: d.getFullYear(), mois: d.getMonth() };
}

/** Bornes ISO (début / fin) du mois, calculées en heure locale. */
export function bornesMoisIso(annee: number, moisIndex: number): { from: string; to: string } {
  const debut = new Date(annee, moisIndex, 1, 0, 0, 0, 0);
  const fin = new Date(annee, moisIndex + 1, 0, 23, 59, 59, 999);
  return { from: debut.toISOString(), to: fin.toISOString() };
}

export interface CaseMois {
  cle: string;
  /** Numéro du jour, ou null pour une case vide (avant / après le mois). */
  jour: number | null;
}

/**
 * Cases du mois (semaine commençant le lundi).
 * `completerLigne` ajoute des cases vides pour finir la dernière semaine.
 */
export function grilleDuMois(annee: number, mois: number, completerLigne = false): CaseMois[] {
  const decalage = (new Date(annee, mois, 1).getDay() + 6) % 7;
  const nbJours = new Date(annee, mois + 1, 0).getDate();

  const cases: CaseMois[] = [];
  for (let i = 0; i < decalage; i++) cases.push({ cle: `vide-avant-${i}`, jour: null });
  for (let j = 1; j <= nbJours; j++) cases.push({ cle: cleJour(annee, mois, j), jour: j });

  if (completerLigne) {
    const reste = cases.length % 7;
    if (reste !== 0) {
      for (let i = 0; i < 7 - reste; i++) cases.push({ cle: `vide-apres-${i}`, jour: null });
    }
  }
  return cases;
}
