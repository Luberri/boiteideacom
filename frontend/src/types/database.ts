/* =========================================================
   Types de la base Supabase (Com'Univ – Boîte à idées)
   Générés à la main à partir du schéma SQL + migration_planning.sql.
   Pour les régénérer automatiquement :
     npx supabase gen types typescript --project-id <id> > src/types/database.ts
   ========================================================= */

export type IdeaStatus = 'nouvelle' | 'retenue' | 'rejetee' | 'publiee';

export type Database = {
  public: {
    Tables: {
      community: {
        Row: { id: number; name: string };
        Insert: { id: number; name: string };
        Update: { id?: number; name?: string };
        Relationships: [];
      };
      promotions: {
        Row: { code: string; community_id: number };
        Insert: { code: string; community_id: number };
        Update: { code?: string; community_id?: number };
        Relationships: [
          {
            foreignKeyName: 'promotions_community_id_fkey';
            columns: ['community_id'];
            isOneToOne: false;
            referencedRelation: 'community';
            referencedColumns: ['id'];
          },
        ];
      };
      admins: {
        /** email : nécessite migration_planning.sql (lien avec Supabase Auth) */
        Row: { id: string; name: string; community_id: number; email: string | null };
        Insert: { id: string; name: string; community_id: number; email?: string | null };
        Update: { id?: string; name?: string; community_id?: number; email?: string | null };
        Relationships: [
          {
            foreignKeyName: 'admins_community_id_fkey';
            columns: ['community_id'];
            isOneToOne: false;
            referencedRelation: 'community';
            referencedColumns: ['id'];
          },
        ];
      };
      ideas: {
        Row: {
          id: string;
          created_at: string;
          author: string | null;
          anonymous: boolean;
          promotion_code: string | null;
          theme: string;
          description: string;
          reason: string;
          status: IdeaStatus;
          /** Nécessite migration_planning.sql */
          reject_reason: string | null;
        };
        Insert: {
          id: string;
          created_at: string;
          author?: string | null;
          anonymous?: boolean;
          promotion_code?: string | null;
          theme: string;
          description: string;
          reason: string;
          status?: IdeaStatus;
          reject_reason?: string | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          author?: string | null;
          anonymous?: boolean;
          promotion_code?: string | null;
          theme?: string;
          description?: string;
          reason?: string;
          status?: IdeaStatus;
          reject_reason?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'ideas_promotion_code_fkey';
            columns: ['promotion_code'];
            isOneToOne: false;
            referencedRelation: 'promotions';
            referencedColumns: ['code'];
          },
        ];
      };
      community_schedule: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          starts_at: string | null;
          ends_at: string | null;
          location: string | null;
          promotion_code: string | null;
          /** Nécessite migration_planning.sql */
          idea_id: string | null;
          /** Nécessite migration_planning.sql */
          created_by: string | null;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          starts_at?: string | null;
          ends_at?: string | null;
          location?: string | null;
          promotion_code?: string | null;
          idea_id?: string | null;
          created_by?: string | null;
        };
        Update: {
          id?: string;
          title?: string;
          description?: string | null;
          starts_at?: string | null;
          ends_at?: string | null;
          location?: string | null;
          promotion_code?: string | null;
          idea_id?: string | null;
          created_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'community_schedule_promotion_code_fkey';
            columns: ['promotion_code'];
            isOneToOne: false;
            referencedRelation: 'promotions';
            referencedColumns: ['code'];
          },
          {
            foreignKeyName: 'community_schedule_idea_id_fkey';
            columns: ['idea_id'];
            isOneToOne: false;
            referencedRelation: 'ideas';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

/* ---------- Alias pratiques ---------- */
type Tables = Database['public']['Tables'];

export type Community = Tables['community']['Row'];
export type Promotion = Tables['promotions']['Row'];
export type Admin = Tables['admins']['Row'];
export type Idea = Tables['ideas']['Row'];
export type IdeaInsert = Tables['ideas']['Insert'];
export type ScheduleItem = Tables['community_schedule']['Row'];
export type ScheduleInsert = Tables['community_schedule']['Insert'];
export type ScheduleUpdate = Tables['community_schedule']['Update'];

/** Statut affiché d'une publication planifiée */
export type ScheduleStatus = Extract<IdeaStatus, 'retenue' | 'publiee'>;

/** Données saisies dans le formulaire public « Proposer une idée » */
export interface IdeaFormInput {
  author: string;
  anonymous: boolean;
  promotion: string;
  theme: string;
  description: string;
  reason: string;
  /** Champ piège anti-spam (doit rester vide) */
  website?: string;
}

/** Données du formulaire de planification (admin) */
export interface ScheduleFormInput {
  title: string;
  /** YYYY-MM-DD */
  date: string;
  /** HH:mm */
  time: string;
}

export interface IdeaFilters {
  q?: string;
  promo?: string;
  status?: IdeaStatus | '';
  sort?: 'asc' | 'desc';
}

export const STATUS: Record<IdeaStatus, { label: string; plural: string }> = {
  nouvelle: { label: 'Nouvelle', plural: 'Nouvelles' },
  retenue: { label: 'Retenue', plural: 'Retenues' },
  rejetee: { label: 'Rejetée', plural: 'Rejetées' },
  publiee: { label: 'Publiée', plural: 'Publiées' },
};