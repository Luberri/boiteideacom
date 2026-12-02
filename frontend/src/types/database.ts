// Types générés à la main depuis le schéma SQL (Com'Univ).
// Format compatible avec createClient<Database>() de supabase-js.

export type IdeaStatusCode = 'nouvelle' | 'retenue' | 'rejetee' | 'publiee'

/** Identifiants des statuts (table idea_statuses, données de référence). */
export const IDEA_STATUS_ID: Record<IdeaStatusCode, number> = {
  nouvelle: 1,
  retenue: 2,
  rejetee: 3,
  publiee: 4,
}

export type PublicationStatusCode = 'retenue' | 'publiee'

// ---------------------------------------------------------------------
// Lignes de tables
// ---------------------------------------------------------------------
export type CommunityRow = {
  id: number
  slug: string
  name: string
  created_at: string
}

export type PromotionRow = {
  id: number
  community_id: number
  code: string
  label: string | null
  is_active: boolean
  created_at: string
}

export type IdeaStatusRow = {
  id: number
  code: IdeaStatusCode
  label: string
  label_plural: string
  sort_order: number
}

export type AdminRow = {
  id: string
  name: string
  created_at: string
}

export type CommunityAdminRow = {
  community_id: number
  admin_id: string
  created_at: string
}

export type IdeaRow = {
  id: string
  community_id: number
  promotion_id: number
  author_name: string | null
  is_anonymous: boolean
  theme: string
  description: string
  reason: string
  status_id: number
  version: number
  created_at: string
  updated_at: string
}

export type IdeaStatusHistoryRow = {
  id: number
  idea_id: string
  from_status_id: number | null
  to_status_id: number
  reason: string | null
  changed_by: string | null
  changed_at: string
}

export type PublicationRow = {
  id: string
  community_id: number
  idea_id: string | null
  title: string
  scheduled_at: string
  published_at: string | null
  created_by: string | null
  version: number
  created_at: string
  updated_at: string
}

// ---------------------------------------------------------------------
// Lignes de vues
// ---------------------------------------------------------------------
export type VIdeaRow = {
  id: string
  community_id: number
  created_at: string
  updated_at: string
  version: number
  promotion_id: number
  promotion_code: string
  theme: string
  description: string
  reason: string
  author_label: string | null
  status_code: IdeaStatusCode
  status_label: string
  publication_id: string | null
  scheduled_at: string | null
  published_at: string | null
  reject_reason: string | null
}

export type VPublicationRow = {
  id: string
  community_id: number
  idea_id: string | null
  title: string
  version: number
  scheduled_at: string
  published_at: string | null
  status_code: PublicationStatusCode
  idea_theme: string | null
  promotion_code: string | null
  created_by_name: string | null
}

export type VIdeaStatusCountRow = {
  community_id: number
  status_code: IdeaStatusCode
  label: string
  label_plural: string
  sort_order: number
  total: number
}

export type VIdeaStatusAuditRow = {
  idea_id: string
  current_status_id: number
  last_history_status_id: number | null
}

// ---------------------------------------------------------------------
// Database (schéma public)
// ---------------------------------------------------------------------
export type Database = {
  public: {
    Tables: {
      communities: {
        Row: CommunityRow
        Insert: { id?: number; slug: string; name: string; created_at?: string }
        Update: Partial<CommunityRow>
        Relationships: []
      }
      promotions: {
        Row: PromotionRow
        Insert: {
          id?: number
          community_id: number
          code: string
          label?: string | null
          is_active?: boolean
          created_at?: string
        }
        Update: Partial<PromotionRow>
        Relationships: []
      }
      idea_statuses: {
        Row: IdeaStatusRow
        Insert: IdeaStatusRow
        Update: Partial<IdeaStatusRow>
        Relationships: []
      }
      admins: {
        Row: AdminRow
        Insert: { id: string; name: string; created_at?: string }
        Update: Partial<AdminRow>
        Relationships: []
      }
      community_admins: {
        Row: CommunityAdminRow
        Insert: { community_id: number; admin_id: string; created_at?: string }
        Update: Partial<CommunityAdminRow>
        Relationships: []
      }
      ideas: {
        Row: IdeaRow
        Insert: {
          id?: string
          community_id: number
          promotion_id: number
          author_name?: string | null
          is_anonymous?: boolean
          theme: string
          description: string
          reason: string
          status_id?: number
          version?: number
          created_at?: string
          updated_at?: string
        }
        Update: Partial<IdeaRow>
        Relationships: []
      }
      idea_status_history: {
        Row: IdeaStatusHistoryRow
        Insert: {
          id?: number
          idea_id: string
          from_status_id?: number | null
          to_status_id: number
          reason?: string | null
          changed_by?: string | null
          changed_at?: string
        }
        Update: Partial<IdeaStatusHistoryRow>
        Relationships: []
      }
      publications: {
        Row: PublicationRow
        Insert: {
          id?: string
          community_id: number
          idea_id?: string | null
          title: string
          scheduled_at: string
          published_at?: string | null
          created_by?: string | null
          version?: number
          created_at?: string
          updated_at?: string
        }
        Update: Partial<PublicationRow>
        Relationships: []
      }
    }
    Views: {
      v_ideas: { Row: VIdeaRow; Relationships: [] }
      v_publications: { Row: VPublicationRow; Relationships: [] }
      v_idea_status_counts: { Row: VIdeaStatusCountRow; Relationships: [] }
      v_idea_status_audit: { Row: VIdeaStatusAuditRow; Relationships: [] }
    }
    Functions: {
      submit_idea: {
        Args: { p_community_id: number; p_promotion_id: number; p_theme: string; p_description: string }
        Returns: undefined
      }
      change_idea_status: {
        Args: { p_idea_id: string; p_to: IdeaStatusCode; p_reason: string | null; p_expected_version: number | null }
        Returns: IdeaRow
      }
      mark_publication_published: {
        Args: { p_id: string; p_expected_version: number }
        Returns: PublicationRow
      }
      create_idea_and_publication: {
        Args: {
          p_community_id: number
          p_promotion_id: number
          p_theme: string
          p_description: string
          p_title: string
          p_scheduled_at: string
        }
        Returns: PublicationRow
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

// ---------------------------------------------------------------------
// Alias pratiques
// ---------------------------------------------------------------------
type Tables = Database['public']['Tables']

export type CommunityInsert = Tables['communities']['Insert']
export type CommunityUpdate = Tables['communities']['Update']
export type PromotionInsert = Tables['promotions']['Insert']
export type PromotionUpdate = Tables['promotions']['Update']
export type IdeaInsert = Tables['ideas']['Insert']
export type IdeaUpdate = Tables['ideas']['Update']
export type PublicationInsert = Tables['publications']['Insert']
export type PublicationUpdate = Tables['publications']['Update']