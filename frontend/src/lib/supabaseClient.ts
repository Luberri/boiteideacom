/* =========================================================
   Client Supabase + toute la logique métier de l'ancien app.js
   (idées, anti-spam, session admin, tableau éditorial)
   ========================================================= */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  Admin,
  Community,
  Database,
  Idea,
  IdeaFilters,
  IdeaFormInput,
  IdeaStatus,
  Promotion,
  ScheduleFormInput,
  ScheduleItem,
  ScheduleStatus,
} from '../types/database';

/* ---------------------------------------------------------
   Client
   --------------------------------------------------------- */
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Variables manquantes : définissez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY dans votre fichier .env',
  );
}

export const supabase: SupabaseClient<Database> = createClient<Database>(
  supabaseUrl,
  supabaseAnonKey,
);

const COMMUNITY_ID = 1;

/* ---------------------------------------------------------
   Utilitaires (repris de app.js)
   --------------------------------------------------------- */
const COOLDOWN_KEY = 'idees-app-last-submit';
export const COOLDOWN_MS = 10_000;

const pad = (n: number) => String(n).padStart(2, '0');
export const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISODate(new Date());
export const parseISODate = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const fmtDateLong = (s: string) =>
  parseISODate(s).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const fmtDateShort = (s: string) =>
  parseISODate(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const authorLabel = (i: Pick<Idea, 'anonymous' | 'author'>) =>
  i.anonymous || !i.author ? 'Anonyme' : i.author;

/** starts_at (timestamp sans fuseau) <-> date + heure du formulaire, sans décalage de fuseau */
export const splitStartsAt = (startsAt: string | null) => {
  const [date = '', time = ''] = (startsAt ?? '').replace(' ', 'T').split('T');
  return { date, time: time.slice(0, 5) };
};
export const joinStartsAt = (date: string, time: string) => `${date}T${time}:00`;

function fail(context: string, error: { message: string } | null): never {
  throw new Error(`${context} : ${error?.message ?? 'erreur inconnue'}`);
}

/* ---------------------------------------------------------
   Données de référence (remplace data.json)
   --------------------------------------------------------- */
export async function fetchCommunity(): Promise<Community> {
  const { data, error } = await supabase
    .from('community')
    .select('*')
    .eq('id', COMMUNITY_ID)
    .single();
  if (error || !data) fail('Chargement de la communauté', error);
  return data;
}

export async function fetchPromotions(): Promise<Promotion[]> {
  const { data, error } = await supabase
    .from('promotions')
    .select('*')
    .eq('community_id', COMMUNITY_ID)
    .order('code', { ascending: false });
  if (error) fail('Chargement des promotions', error);
  return data ?? [];
}

export async function fetchAdmins(): Promise<Admin[]> {
  const { data, error } = await supabase
    .from('admins')
    .select('*')
    .eq('community_id', COMMUNITY_ID)
    .order('name');
  if (error) fail('Chargement des administrateurs', error);
  return data ?? [];
}

/* ---------------------------------------------------------
   CÔTÉ CLIENT : proposer une idée
   --------------------------------------------------------- */
export function validateIdea(input: IdeaFormInput): Partial<Record<keyof IdeaFormInput, string>> {
  const errors: Partial<Record<keyof IdeaFormInput, string>> = {};
  if (!input.anonymous && !input.author.trim()) errors.author = 'Indiquez votre nom ou cochez « anonyme ».';
  if (!input.promotion) errors.promotion = 'Choisissez votre promotion.';
  if (input.theme.trim().length < 3) errors.theme = 'Indiquez un thème (3 caractères minimum).';
  if (input.description.trim().length < 10) errors.description = 'Décrivez votre idée (10 caractères minimum).';
  if (input.reason.trim().length < 5) errors.reason = 'Expliquez le choix de cette idée (5 caractères minimum).';
  return errors;
}

export type SubmitResult =
  | { ok: true; name: string }
  | { ok: false; reason: 'cooldown' | 'invalid' | 'error'; message: string };

/**
 * Envoie une idée. Anti-spam identique à app.js :
 * champ piège (honeypot) + délai minimum entre deux envois.
 */
export async function submitIdea(input: IdeaFormInput): Promise<SubmitResult> {
  const errors = validateIdea(input);
  if (Object.keys(errors).length) {
    return { ok: false, reason: 'invalid', message: Object.values(errors)[0] as string };
  }

  const name = input.anonymous ? '' : input.author.trim();

  // Honeypot : on fait semblant que c'est un succès, sans rien enregistrer
  if (input.website) return { ok: true, name };

  try {
    const last = Number(localStorage.getItem(COOLDOWN_KEY) || 0);
    if (Date.now() - last < COOLDOWN_MS) {
      return { ok: false, reason: 'cooldown', message: "Patientez quelques secondes avant d'envoyer une autre idée." };
    }
  } catch {
    /* localStorage indisponible : on ignore */
  }

  const { error } = await supabase.from('ideas').insert({
    id: 'i' + uid(),
    created_at: new Date().toISOString(),
    author: name,
    anonymous: input.anonymous,
    promotion_code: input.promotion,
    theme: input.theme.trim(),
    description: input.description.trim(),
    reason: input.reason.trim(),
    status: 'nouvelle',
  });
  if (error) return { ok: false, reason: 'error', message: error.message };

  try {
    localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
  } catch {
    /* ignoré */
  }
  return { ok: true, name };
}

/* ---------------------------------------------------------
   CÔTÉ ADMIN : authentification (Supabase Auth)
   Le mot de passe n'est plus stocké en clair : chaque admin
   est un utilisateur Supabase Auth relié à admins.email.
   --------------------------------------------------------- */
export async function adminLogin(adminId: string, password: string): Promise<Admin> {
  const { data: admin, error: aErr } = await supabase
    .from('admins')
    .select('*')
    .eq('id', adminId)
    .single();
  if (aErr || !admin) fail('Compte introuvable', aErr);
  if (!admin.email) throw new Error("Aucun email n'est associé à ce compte admin.");

  const { error } = await supabase.auth.signInWithPassword({ email: admin.email, password });
  if (error) throw new Error('Mot de passe incorrect.');
  return admin;
}

export async function adminLogout(): Promise<void> {
  await supabase.auth.signOut();
}

/** Admin actuellement connecté (ou null) */
export async function getCurrentAdmin(): Promise<Admin | null> {
  const { data: sess } = await supabase.auth.getSession();
  const email = sess.session?.user.email;
  if (!email) return null;
  const { data } = await supabase.from('admins').select('*').eq('email', email).maybeSingle();
  return data ?? null;
}

/* ---------------------------------------------------------
   CÔTÉ ADMIN : idées
   --------------------------------------------------------- */
export async function fetchIdeas(filters: IdeaFilters = {}): Promise<Idea[]> {
  const { promo = '', status = '', sort = 'desc' } = filters;
  let query = supabase.from('ideas').select('*').order('created_at', { ascending: sort === 'asc' });
  if (promo) query = query.eq('promotion_code', promo);
  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) fail('Chargement des idées', error);

  // Recherche plein texte côté client (thème, nom, description, raison, promotion)
  const needle = (filters.q ?? '').trim().toLowerCase();
  const rows = data ?? [];
  if (!needle) return rows;
  return rows.filter((i) =>
    [i.theme, i.description, i.reason, authorLabel(i), i.promotion_code ?? '']
      .join(' ')
      .toLowerCase()
      .includes(needle),
  );
}

export async function fetchIdea(id: string): Promise<Idea | null> {
  const { data, error } = await supabase.from('ideas').select('*').eq('id', id).maybeSingle();
  if (error) fail("Chargement de l'idée", error);
  return data;
}

/** Compteurs par statut (pastilles de la page admin) */
export async function countIdeasByStatus(): Promise<Record<IdeaStatus, number>> {
  const { data, error } = await supabase.from('ideas').select('status');
  if (error) fail('Chargement des compteurs', error);
  const counts: Record<IdeaStatus, number> = { nouvelle: 0, retenue: 0, rejetee: 0, publiee: 0 };
  (data ?? []).forEach((r) => {
    counts[r.status] += 1;
  });
  return counts;
}

async function setIdeaStatus(id: string, status: IdeaStatus, rejectReason: string | null = null) {
  const { error } = await supabase
    .from('ideas')
    .update({ status, reject_reason: rejectReason })
    .eq('id', id);
  if (error) fail("Mise à jour du statut de l'idée", error);
}

export const rejectIdea = (id: string, reason = '') => setIdeaStatus(id, 'rejetee', reason.trim() || null);
export const restoreIdea = (id: string) => setIdeaStatus(id, 'nouvelle');

/* ---------------------------------------------------------
   CÔTÉ ADMIN : tableau éditorial (community_schedule)
   --------------------------------------------------------- */
export async function fetchSchedule(): Promise<ScheduleItem[]> {
  const { data, error } = await supabase
    .from('community_schedule')
    .select('*')
    .order('starts_at', { ascending: true });
  if (error) fail('Chargement du planning', error);
  return data ?? [];
}

export async function fetchScheduleItem(id: string): Promise<ScheduleItem | null> {
  const { data, error } = await supabase.from('community_schedule').select('*').eq('id', id).maybeSingle();
  if (error) fail('Chargement de la publication', error);
  return data;
}

/** Publication déjà prévue au même créneau (hors `excludeId`) */
export async function findScheduleClash(
  date: string,
  time: string,
  excludeId?: string,
): Promise<ScheduleItem | null> {
  let query = supabase
    .from('community_schedule')
    .select('*')
    .eq('starts_at', joinStartsAt(date, time));
  if (excludeId) query = query.neq('id', excludeId);
  const { data, error } = await query.limit(1);
  if (error) fail('Vérification du créneau', error);
  return data?.[0] ?? null;
}

export function validateSchedule(
  input: ScheduleFormInput,
  mode: 'insert' | 'edit',
): Partial<Record<keyof ScheduleFormInput, string>> {
  const errors: Partial<Record<keyof ScheduleFormInput, string>> = {};
  if (!input.title.trim()) errors.title = 'Le titre est obligatoire.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) errors.date = 'Choisissez une date.';
  else if (mode === 'insert' && input.date < todayISO()) errors.date = 'La date ne peut pas être dans le passé.';
  if (!/^\d{2}:\d{2}$/.test(input.time)) errors.time = 'Choisissez une heure.';
  return errors;
}

/** Insère une idée « nouvelle » dans le planning et la passe en « retenue » */
export async function scheduleIdea(ideaId: string, input: ScheduleFormInput, adminName: string) {
  const idea = await fetchIdea(ideaId);
  if (!idea) throw new Error('Idée introuvable.');
  if (idea.status !== 'nouvelle') throw new Error('Cette idée est déjà traitée.');

  const { data, error } = await supabase
    .from('community_schedule')
    .insert({
      title: input.title.trim(),
      starts_at: joinStartsAt(input.date, input.time),
      promotion_code: idea.promotion_code,
      idea_id: idea.id,
      created_by: adminName,
    })
    .select()
    .single();
  if (error || !data) fail('Planification', error);

  try {
    await setIdeaStatus(idea.id, 'retenue');
  } catch (e) {
    // Rollback pour ne pas laisser une publication orpheline
    await supabase.from('community_schedule').delete().eq('id', data.id);
    throw e;
  }
  return data;
}

export async function updateScheduleItem(id: string, input: ScheduleFormInput) {
  const { error } = await supabase
    .from('community_schedule')
    .update({ title: input.title.trim(), starts_at: joinStartsAt(input.date, input.time) })
    .eq('id', id);
  if (error) fail('Modification de la publication', error);
}

/** Supprime la publication ; l'idée d'origine repasse en « nouvelle » */
export async function deleteScheduleItem(item: ScheduleItem) {
  const { error } = await supabase.from('community_schedule').delete().eq('id', item.id);
  if (error) fail('Suppression de la publication', error);
  if (item.idea_id) await setIdeaStatus(item.idea_id, 'nouvelle');
}

/** Bascule « Retenue » <-> « Publiée » sur l'idée liée */
export async function toggleScheduleStatus(item: ScheduleItem, current: ScheduleStatus): Promise<ScheduleStatus> {
  if (!item.idea_id) return current;
  const next: ScheduleStatus = current === 'publiee' ? 'retenue' : 'publiee';
  await setIdeaStatus(item.idea_id, next);
  return next;
}

/** Statut d'affichage d'une publication selon son idée (équivalent de itemStatus) */
export function scheduleStatus(item: ScheduleItem, ideas: Idea[]): ScheduleStatus {
  const idea = ideas.find((i) => i.id === item.idea_id);
  return idea?.status === 'publiee' ? 'publiee' : 'retenue';
}

/** Regroupe les publications par date (YYYY-MM-DD), triées par heure — pour le calendrier */
export function groupScheduleByDate(items: ScheduleItem[]): Record<string, (ScheduleItem & { date: string; time: string })[]> {
  const byDate: Record<string, (ScheduleItem & { date: string; time: string })[]> = {};
  items.forEach((s) => {
    const { date, time } = splitStartsAt(s.starts_at);
    if (!date) return;
    (byDate[date] ??= []).push({ ...s, date, time });
  });
  Object.values(byDate).forEach((arr) => arr.sort((a, b) => a.time.localeCompare(b.time)));
  return byDate;
}