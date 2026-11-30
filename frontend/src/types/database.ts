export interface Database {
  public: {
    Tables: {
      idees: {
        Row: Idee;
        Insert: {
          id?: string;
          titre: string;
          description?: string | null;
          auteur_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          titre?: string;
          description?: string | null;
          auteur_id?: string | null;
          created_at?: string;
        };
      };
    };
  };
}