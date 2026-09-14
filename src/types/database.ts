export const CATEGORIES = [
  "food",
  "hostel",
  "academics",
  "clubs",
  "transport",
  "general",
] as const;

export type Category = (typeof CATEGORIES)[number];

// "rejected" = never went live. "removed" = was live, later found wrong or
// stale. Keeping them distinct makes retractions auditable.
export type TipStatus = "pending" | "approved" | "rejected" | "removed";

export type Role = "fresher" | "senior" | "moderator";

export type MediaType = "image" | "video";

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          name: string;
          role: Role;
          created_at: string;
          author_key: string | null;
          // Links the profile to a Supabase auth user (migration 006).
          user_id: string | null;
          submitted_count: number;
          approved_count: number;
          karma: number;
        };
        Insert: {
          id?: string;
          name: string;
          role?: Role;
          created_at?: string;
          author_key?: string | null;
          user_id?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          role?: Role;
          created_at?: string;
          author_key?: string | null;
          user_id?: string | null;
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
          media_url: string | null;
          media_type: MediaType | null;
          vote_score: number;
          moderator_note: string | null;
          moderated_at: string | null;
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
          media_url?: string | null;
          media_type?: MediaType | null;
          vote_score?: number;
          moderator_note?: string | null;
          moderated_at?: string | null;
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
          media_url?: string | null;
          media_type?: MediaType | null;
          vote_score?: number;
          moderator_note?: string | null;
          moderated_at?: string | null;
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
      votes: {
        Row: {
          id: string;
          tip_id: string;
          voter_key: string;
          value: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tip_id: string;
          voter_key: string;
          value: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          tip_id?: string;
          voter_key?: string;
          value?: number;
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

/** The slice of a profile the feed shows next to a tip. */
export type TipAuthor = {
  id: string;
  name: string;
  approved_count: number;
  karma: number;
};

/** A tip with its author joined in, as GET /api/tips returns it. */
export type TipWithAuthor = Tip & { author?: TipAuthor | null };
export type Vote = Database["public"]["Tables"]["votes"]["Row"];
