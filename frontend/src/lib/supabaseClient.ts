import { createClient, type PostgrestError } from '@supabase/supabase-js'
import {
  IDEA_STATUS_ID,
  type AdminRow,
  type CommunityRow,
  type IdeaInsert,
  type IdeaRow,
  type IdeaStatusCode,
  type IdeaStatusHistoryRow,
  type IdeaStatusRow,
  type Database,
  type PromotionInsert,
  type PromotionRow,
  type PromotionUpdate,
  type PublicationInsert,
  type PublicationRow,
  type PublicationStatusCode,
  type VIdeaRow,
  type VIdeaStatusAuditRow,
  type VIdeaStatusCountRow,
  type VPublicationRow,
} from '../types/database'

// ---------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY doivent être définis dans .env')
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey)

// ---------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------
export class ServiceError extends Error {
  code?: string
  details?: unknown
  constructor(message: string, code?: string, details?: unknown) {
    super(message)
    this.name = 'ServiceError'
    this.code = code
    this.details = details
  }
}

/** Levée quand la version (verrou optimiste) ne correspond plus. */
export class ConflitVersionError extends ServiceError {
  constructor() {
    super('Cet élément a été modifié par quelqu’un d’autre. Rechargez puis réessayez.', 'VERSION_CONFLICT')
    this.name = 'ConflitVersionError'
  }
}

/** Traduction en français des erreurs levées par les fonctions SQL (`raise exception`). */
const MESSAGES_SQL: Record<string, string> = {
  FORBIDDEN: 'Action non autorisée pour votre compte ou cette communauté.',
  INVALID_THEME: 'Le thème doit contenir 3 à 100 caractères.',
  INVALID_DESCRIPTION: 'La description doit contenir 10 à 2000 caractères.',
  INVALID_TITLE: 'Le titre est requis (120 caractères maximum).',
  INVALID_PROMOTION: 'Promotion invalide pour cette communauté.',
  INVALID_TRANSITION: 'Ce changement de statut n’est pas autorisé.',
  NOT_FOUND: 'Élément introuvable.',
}

export function traduireErreur(message: string): string {
  const cle = Object.keys(MESSAGES_SQL).find((k) => message.includes(k))
  return cle ? MESSAGES_SQL[cle] : message
}

function unwrap<T>(res: { data: T | null; error: PostgrestError | null }): T {
  if (res.error) throw new ServiceError(traduireErreur(res.error.message), res.error.code, res.error)
  return res.data as T
}

/** Convertit une erreur renvoyée par une fonction RPC (messages levés par `raise exception`). */
function rpcError(e: PostgrestError): never {
  if (e.message.includes('VERSION_CONFLICT')) throw new ConflitVersionError()
  throw new ServiceError(traduireErreur(e.message), e.code, e)
}

export interface Page<T> {
  data: T[]
  total: number
}

export interface PageOptions {
  page?: number // à partir de 1
  pageSize?: number
}

function range({ page = 1, pageSize = 20 }: PageOptions): [number, number] {
  const from = (Math.max(page, 1) - 1) * pageSize
  return [from, from + pageSize - 1]
}

export const maintenantIso = () => new Date().toISOString()

export function slugify(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export const RAISON_PAR_DEFAUT = 'sans raison'

/** Reprend les contraintes CHECK de la table ideas. Retourne la liste des erreurs. */
export function validerIdee(i: Pick<IdeaInsert, 'theme' | 'description'>): string[] {
  const erreurs: string[] = []
  const theme = i.theme?.trim() ?? ''
  const description = i.description?.trim() ?? ''
  if (theme.length < 3 || theme.length > 100) erreurs.push('Le thème doit contenir 3 à 100 caractères.')
  if (description.length < 10 || description.length > 2000) erreurs.push('La description doit contenir 10 à 2000 caractères.')
  return erreurs
}

// ---------------------------------------------------------------------
// Authentification (admins)
// ---------------------------------------------------------------------
export const authService = {
  async signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new ServiceError(error.message, error.code, error)
    return data
  },
  async signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) throw new ServiceError(error.message, error.code, error)
  },
  async getSession() {
    const { data, error } = await supabase.auth.getSession()
    if (error) throw new ServiceError(error.message, error.code, error)
    return data.session
  },
  async getUserId(): Promise<string | null> {
    return (await this.getSession())?.user.id ?? null
  },
}

// ---------------------------------------------------------------------
// Communautés (lecture seule : la gestion se fait en SQL / dashboard)
// ---------------------------------------------------------------------
export const communitiesService = {
  async list(): Promise<CommunityRow[]> {
    return unwrap(await supabase.from('communities').select('*').order('name'))
  },
  async getById(id: number): Promise<CommunityRow | null> {
    return unwrap(await supabase.from('communities').select('*').eq('id', id).maybeSingle())
  },
  async getBySlug(slug: string): Promise<CommunityRow | null> {
    return unwrap(await supabase.from('communities').select('*').eq('slug', slug).maybeSingle())
  },
}

// ---------------------------------------------------------------------
// Promotions
// ---------------------------------------------------------------------
export const promotionsService = {
  async listByCommunity(communityId: number, onlyActive = false): Promise<PromotionRow[]> {
    let q = supabase.from('promotions').select('*').eq('community_id', communityId).order('code')
    if (onlyActive) q = q.eq('is_active', true)
    return unwrap(await q)
  },
  async getById(id: number): Promise<PromotionRow | null> {
    return unwrap(await supabase.from('promotions').select('*').eq('id', id).maybeSingle())
  },
  async create(input: PromotionInsert): Promise<PromotionRow> {
    return unwrap(await supabase.from('promotions').insert(input).select().single())
  },
  async update(id: number, patch: PromotionUpdate): Promise<PromotionRow> {
    return unwrap(await supabase.from('promotions').update(patch).eq('id', id).select().single())
  },
  setActive(id: number, isActive: boolean) {
    return this.update(id, { is_active: isActive })
  },
  async remove(id: number): Promise<void> {
    unwrap(await supabase.from('promotions').delete().eq('id', id))
  },
}

// ---------------------------------------------------------------------
// Statuts d'idées (référentiel, mis en cache)
// ---------------------------------------------------------------------
let statutsCache: IdeaStatusRow[] | null = null

export const statusesService = {
  async list(force = false): Promise<IdeaStatusRow[]> {
    if (!statutsCache || force) {
      statutsCache = unwrap(await supabase.from('idea_statuses').select('*').order('sort_order'))
    }
    return statutsCache
  },
  /** Les ids sont fixes (voir IDEA_STATUS_ID), pas besoin d'appel réseau. */
  idFromCode(code: IdeaStatusCode): number {
    return IDEA_STATUS_ID[code]
  },
}

// ---------------------------------------------------------------------
// Idées
// ---------------------------------------------------------------------
export interface IdeaFilters extends PageOptions {
  statusCode?: IdeaStatusCode
  promotionId?: number
  search?: string
  ascending?: boolean // tri par date de création
}

export type IdeaCreateInput = Pick<IdeaInsert, 'community_id' | 'promotion_id' | 'theme' | 'description'>

export type IdeaEditInput = Partial<Pick<IdeaRow, 'promotion_id' | 'theme' | 'description'>>

export const ideasService = {
  async list(communityId: number, f: IdeaFilters = {}): Promise<Page<VIdeaRow>> {
    const [from, to] = range(f)
    let q = supabase
      .from('v_ideas')
      .select('*', { count: 'exact' })
      .eq('community_id', communityId)
      .order('created_at', { ascending: f.ascending ?? false })
      .range(from, to)
    if (f.statusCode) q = q.eq('status_code', f.statusCode)
    if (f.promotionId) q = q.eq('promotion_id', f.promotionId)
    if (f.search?.trim()) {
      const s = f.search.trim().replace(/[%,()]/g, ' ')
      q = q.or(`theme.ilike.%${s}%,description.ilike.%${s}%`)
    }
    const res = await q
    return { data: unwrap({ data: res.data ?? [], error: res.error }), total: res.count ?? 0 }
  },

  async getById(id: string): Promise<VIdeaRow | null> {
    return unwrap(await supabase.from('v_ideas').select('*').eq('id', id).maybeSingle())
  },

  /**
   * Envoi public (anonyme) via la RPC `submit_idea` : crée l'idée (statut « nouvelle »)
   * et son historique initial dans une seule transaction. Ne renvoie rien (anon ne peut pas relire).
   */
  async create(input: IdeaCreateInput): Promise<void> {
    const erreurs = validerIdee(input)
    if (erreurs.length) throw new ServiceError(erreurs.join(' '), 'VALIDATION')
    const { error } = await supabase.rpc('submit_idea', {
      p_community_id: input.community_id,
      p_promotion_id: input.promotion_id,
      p_theme: input.theme.trim(),
      p_description: input.description.trim(),
    })
    if (error) rpcError(error)
  },

  /** Modification avec verrou optimiste : la version est incrémentée par le trigger `bump_version`. */
  async update(id: string, expectedVersion: number, patch: IdeaEditInput): Promise<IdeaRow> {
    const idea = unwrap(
      await supabase
        .from('ideas')
        .update(patch) // jamais de `version` ni `status_id` ici : colonnes non autorisées
        .eq('id', id)
        .eq('version', expectedVersion)
        .select()
        .maybeSingle(),
    )
    if (!idea) throw new ConflitVersionError()
    return idea
  },

  /**
   * Change le statut + écrit l'historique, de façon atomique, via la RPC `change_idea_status`.
   * L'identité (changed_by) vient du JWT côté base ; les règles de transition y sont aussi vérifiées.
   */
  async changeStatus(
    id: string,
    toStatus: IdeaStatusCode,
    opts: { reason?: string; expectedVersion?: number } = {},
  ): Promise<IdeaRow> {
    const { data, error } = await supabase.rpc('change_idea_status', {
      p_idea_id: id,
      p_to: toStatus,
      p_reason: opts.reason ?? null,
      p_expected_version: opts.expectedVersion ?? null,
    })
    if (error) rpcError(error)
    return data as IdeaRow
  },

  retenir: (id: string, expectedVersion?: number) =>
    ideasService.changeStatus(id, 'retenue', { expectedVersion }),
  rejeter: (id: string, reason: string, expectedVersion?: number) =>
    ideasService.changeStatus(id, 'rejetee', { reason, expectedVersion }),

  async history(id: string): Promise<IdeaStatusHistoryRow[]> {
    return unwrap(
      await supabase
        .from('idea_status_history')
        .select('*')
        .eq('idea_id', id)
        .order('changed_at', { ascending: false }),
    )
  },

  async countsByStatus(communityId: number): Promise<VIdeaStatusCountRow[]> {
    return unwrap(
      await supabase
        .from('v_idea_status_counts')
        .select('*')
        .eq('community_id', communityId)
        .order('sort_order'),
    )
  },

  /** Doit renvoyer [] : détecte les écarts entre ideas.status_id et l'historique. */
  async audit(): Promise<VIdeaStatusAuditRow[]> {
    return unwrap(await supabase.from('v_idea_status_audit').select('*'))
  },
  // Pas de delete : les idées ne sont jamais supprimées (aucun droit DELETE).
}

// ---------------------------------------------------------------------
// Publications (tableau éditorial)
// ---------------------------------------------------------------------
export interface PublicationFilters extends PageOptions {
  statusCode?: PublicationStatusCode
  from?: string // ISO, borne basse sur scheduled_at
  to?: string // ISO, borne haute
}

/** `created_by` n'est plus envoyé : la base le remplit avec auth.uid(). */
export type PublicationCreateInput = Pick<
  PublicationInsert,
  'community_id' | 'idea_id' | 'title' | 'scheduled_at'
>

export type PublicationEditInput = Partial<Pick<PublicationRow, 'title' | 'scheduled_at' | 'idea_id'>>

export const publicationsService = {
  async list(communityId: number, f: PublicationFilters = {}): Promise<Page<VPublicationRow>> {
    const [from, to] = range({ pageSize: 50, ...f })
    let q = supabase
      .from('v_publications')
      .select('*', { count: 'exact' })
      .eq('community_id', communityId)
      .order('scheduled_at', { ascending: true })
      .range(from, to)
    if (f.statusCode) q = q.eq('status_code', f.statusCode)
    if (f.from) q = q.gte('scheduled_at', f.from)
    if (f.to) q = q.lte('scheduled_at', f.to)
    const res = await q
    return { data: unwrap({ data: res.data ?? [], error: res.error }), total: res.count ?? 0 }
  },

  async getById(id: string): Promise<VPublicationRow | null> {
    return unwrap(await supabase.from('v_publications').select('*').eq('id', id).maybeSingle())
  },

  async getByIdeaId(ideaId: string): Promise<VPublicationRow | null> {
    return unwrap(await supabase.from('v_publications').select('*').eq('idea_id', ideaId).maybeSingle())
  },

  async create(input: PublicationCreateInput): Promise<PublicationRow> {
    if (!input.title.trim()) throw new ServiceError('Le titre est requis.', 'VALIDATION')
    return unwrap(
      await supabase
        .from('publications')
        .insert({ ...input, title: input.title.trim() })
        .select()
        .single(),
    )
  },

  async update(id: string, expectedVersion: number, patch: PublicationEditInput): Promise<PublicationRow> {
    const pub = unwrap(
      await supabase
        .from('publications')
        .update(patch) // pas de `version` ni `published_at` : le trigger / la RPC s'en chargent
        .eq('id', id)
        .eq('version', expectedVersion)
        .select()
        .maybeSingle(),
    )
    if (!pub) throw new ConflitVersionError()
    return pub
  },

  reschedule(id: string, expectedVersion: number, scheduledAt: string) {
    return this.update(id, expectedVersion, { scheduled_at: scheduledAt })
  },

  /** Marque la publication comme publiée et passe l'idée liée à « publiee » (RPC atomique). */
  async markPublished(id: string, expectedVersion: number): Promise<PublicationRow> {
    const { data, error } = await supabase.rpc('mark_publication_published', {
      p_id: id,
      p_expected_version: expectedVersion,
    })
    if (error) rpcError(error)
    return data as PublicationRow
  },

  /** Admin : crée une idée (déjà « retenue ») et sa publication en une seule transaction (RPC). */
  async createWithNewIdea(input: {
    community_id: number
    promotion_id: number
    theme: string
    description: string
    title: string
    scheduled_at: string
  }): Promise<PublicationRow> {
    const { data, error } = await supabase.rpc('create_idea_and_publication', {
      p_community_id: input.community_id,
      p_promotion_id: input.promotion_id,
      p_theme: input.theme.trim(),
      p_description: input.description.trim(),
      p_title: input.title.trim(),
      p_scheduled_at: input.scheduled_at,
    })
    if (error) rpcError(error)
    return data as PublicationRow
  },

  async remove(id: string): Promise<void> {
    unwrap(await supabase.from('publications').delete().eq('id', id))
  },
}

// ---------------------------------------------------------------------
// Admins & droits par communauté (lecture seule : gestion en SQL / dashboard)
// ---------------------------------------------------------------------
export const adminsService = {
  async getById(id: string): Promise<AdminRow | null> {
    return unwrap(await supabase.from('admins').select('*').eq('id', id).maybeSingle())
  },
  async getCurrent(): Promise<AdminRow | null> {
    const id = await authService.getUserId()
    return id ? this.getById(id) : null
  },
  async list(): Promise<AdminRow[]> {
    return unwrap(await supabase.from('admins').select('*').order('name'))
  },

  async listByCommunity(communityId: number): Promise<AdminRow[]> {
    const liens = unwrap(
      await supabase.from('community_admins').select('admin_id').eq('community_id', communityId),
    )
    if (!liens.length) return []
    return unwrap(
      await supabase.from('admins').select('*').in('id', liens.map((l) => l.admin_id)).order('name'),
    )
  },
  async listCommunitiesOf(adminId: string): Promise<CommunityRow[]> {
    const liens = unwrap(
      await supabase.from('community_admins').select('community_id').eq('admin_id', adminId),
    )
    if (!liens.length) return []
    return unwrap(
      await supabase.from('communities').select('*').in('id', liens.map((l) => l.community_id)).order('name'),
    )
  },
  async isAdminOf(communityId: number, adminId: string): Promise<boolean> {
    const lien = unwrap(
      await supabase
        .from('community_admins')
        .select('admin_id')
        .eq('community_id', communityId)
        .eq('admin_id', adminId)
        .maybeSingle(),
    )
    return !!lien
  },
}