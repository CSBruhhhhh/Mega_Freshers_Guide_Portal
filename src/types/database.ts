export const CATEGORIES = [
  "food",
  "hostel",
  "academics",
  "clubs",
  "transport",
  "general",
] as const;

export type Category = (typeof CATEGORIES)[number];

export type TipStatus = "pending" | "approved" | "rejected";

export type Role = "fresher" | "senior" | "moderator";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          name: string;
          role: Role;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          role?: Role;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          role?: Role;
          created_at?: string;
        };
        Relationships: [];
      };
      tips: {
        Row: {
          id: string;
          title: string;
          content: string;
          category: Category;
          location: string | null;
          submitted_by: string | null;
          status: TipStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          content: string;
          category: Category;
          location?: string | null;
          submitted_by?: string | null;
          status?: TipStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          content?: string;
          category?: Category;
          location?: string | null;
          submitted_by?: string | null;
          status?: TipStatus;
          created_at?: string;
        };
        Relationships: [];
      };
      moderation: {
        Row: {
          id: string;
          tip_id: string;
          similarity_score: number;
          duplicate: boolean;
          conflict: boolean;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          tip_id: string;
          similarity_score?: number;
          duplicate?: boolean;
          conflict?: boolean;
          reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          tip_id?: string;
          similarity_score?: number;
          duplicate?: boolean;
          conflict?: boolean;
          reason?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

// Row-level convenience aliases used across the app
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Tip = Database["public"]["Tables"]["tips"]["Row"];
export type Moderation = Database["public"]["Tables"]["moderation"]["Row"];
