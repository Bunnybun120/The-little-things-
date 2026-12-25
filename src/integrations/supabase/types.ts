export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      answers: {
        Row: {
          answer: string
          created_at: string
          follow_up: string
          id: string
          is_private: boolean
          question_id: string
          status: string
          updated_at: string
          user_id: string
          voice_path: string | null
          voice_duration_ms: number | null
          voice_color: string
          voice_accent: string
          voice_decoration: string
        }
        ComputedFields: never
        Insert: {
          answer?: string
          created_at?: string
          follow_up?: string
          id?: string
          is_private?: boolean
          question_id: string
          status?: string
          updated_at?: string
          user_id: string
          voice_path?: string | null
          voice_duration_ms?: number | null
          voice_color?: string
          voice_accent?: string
          voice_decoration?: string
        }
        Update: {
          answer?: string
          created_at?: string
          follow_up?: string
          id?: string
          is_private?: boolean
          question_id?: string
          status?: string
          updated_at?: string
          user_id?: string
          voice_path?: string | null
          voice_duration_ms?: number | null
          voice_color?: string
          voice_accent?: string
          voice_decoration?: string
        }
        Relationships: [
          {
            foreignKeyName: "answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "answers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "respondents"
            referencedColumns: ["user_id"]
          },
        ]
      }
      bonus_game_answers: {
        Row: {
          answer: string
          created_at: string
          id: string
          round_number: number
          selected_option: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answer?: string
          created_at?: string
          id?: string
          round_number: number
          selected_option?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          round_number?: number
          selected_option?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bonus_game_answers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "respondents"
            referencedColumns: ["user_id"]
          },
        ]
      }
      chapters: {
        Row: {
          app: string
          created_at: string
          description: string
          follow_up_prompts: string[]
          hidden: boolean
          id: string
          intro: string
          is_nosy: boolean
          number: number | null
          position: number
          title: string
        }
        ComputedFields: never
        Insert: {
          app: string
          created_at?: string
          description?: string
          follow_up_prompts?: string[]
          hidden?: boolean
          id?: string
          intro?: string
          is_nosy?: boolean
          number?: number | null
          position?: number
          title: string
        }
        Update: {
          app?: string
          created_at?: string
          description?: string
          follow_up_prompts?: string[]
          hidden?: boolean
          id?: string
          intro?: string
          is_nosy?: boolean
          number?: number | null
          position?: number
          title?: string
        }
        Relationships: []
      }
      interstitials: {
        Row: {
          app: string | null
          body: string
          chapter_id: string | null
          created_at: string
          every_n: number | null
          id: string
          position: number
          published: boolean
          question_id: string | null
          trigger_type: string
        }
        ComputedFields: never
        Insert: {
          app?: string | null
          body: string
          chapter_id?: string | null
          created_at?: string
          every_n?: number | null
          id?: string
          position?: number
          published?: boolean
          question_id?: string | null
          trigger_type?: string
        }
        Update: {
          app?: string | null
          body?: string
          chapter_id?: string | null
          created_at?: string
          every_n?: number | null
          id?: string
          position?: number
          published?: boolean
          question_id?: string | null
          trigger_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "interstitials_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interstitials_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      published_replies: {
        Row: {
          body: string
          follow_up_prompt: string
          published_at: string
          question_id: string
          reveal_mode: string
        }
        ComputedFields: never
        Insert: {
          body: string
          follow_up_prompt?: string
          published_at?: string
          question_id: string
          reveal_mode?: string
        }
        Update: {
          body?: string
          follow_up_prompt?: string
          published_at?: string
          question_id?: string
          reveal_mode?: string
        }
        Relationships: [
          {
            foreignKeyName: "published_replies_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: true
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      question_jar_memories: {
        Row: {
          answers: NonNullable<Json>
          custom_questions: NonNullable<Json>
          favorites: NonNullable<Json>
          remaining: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          custom_questions?: NonNullable<Json>
          favorites?: NonNullable<Json>
          remaining?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          custom_questions?: NonNullable<Json>
          favorites?: NonNullable<Json>
          remaining?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      little_things_spaces: {
        Row: {
          answer_snapshots: NonNullable<Json>
          challenges: NonNullable<Json>
          constellations: NonNullable<Json>
          discoveries: NonNullable<Json>
          letters: NonNullable<Json>
          reactions: NonNullable<Json>
          timeline: NonNullable<Json>
          updated_at: string
          user_id: string
          vault: NonNullable<Json>
        }
        Insert: {
          answer_snapshots?: NonNullable<Json>
          challenges?: NonNullable<Json>
          constellations?: NonNullable<Json>
          discoveries?: NonNullable<Json>
          letters?: NonNullable<Json>
          reactions?: NonNullable<Json>
          timeline?: NonNullable<Json>
          updated_at?: string
          user_id: string
          vault?: NonNullable<Json>
        }
        Update: {
          answer_snapshots?: NonNullable<Json>
          challenges?: NonNullable<Json>
          constellations?: NonNullable<Json>
          discoveries?: NonNullable<Json>
          letters?: NonNullable<Json>
          reactions?: NonNullable<Json>
          timeline?: NonNullable<Json>
          updated_at?: string
          user_id?: string
          vault?: NonNullable<Json>
        }
        Relationships: []
      }
      questions: {
        Row: {
          archived_at: string | null
          chapter_id: string
          created_at: string
          hidden: boolean
          id: string
          options: NonNullable<Json>
          original_text: string | null
          position: number
          qtype: string
          required: boolean
          sensitive: boolean
          source_number: number | null
          subsection: string | null
          tags: string[]
          text: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          chapter_id: string
          created_at?: string
          hidden?: boolean
          id?: string
          options?: NonNullable<Json>
          original_text?: string | null
          position?: number
          qtype?: string
          required?: boolean
          sensitive?: boolean
          source_number?: number | null
          subsection?: string | null
          tags?: string[]
          text: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          chapter_id?: string
          created_at?: string
          hidden?: boolean
          id?: string
          options?: NonNullable<Json>
          original_text?: string | null
          position?: number
          qtype?: string
          required?: boolean
          sensitive?: boolean
          source_number?: number | null
          subsection?: string | null
          tags?: string[]
          text?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      recovered_reply_matches: {
        Row: {
          app: string
          archive_number: number
          created_at: string
          id: string
          question_id: string
          question_text: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          app: string
          archive_number: number
          created_at?: string
          id?: string
          question_id: string
          question_text: string
          updated_at?: string
        }
        Update: {
          app?: string
          archive_number?: number
          created_at?: string
          id?: string
          question_id?: string
          question_text?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recovered_reply_matches_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      reply_drafts: {
        Row: {
          body: string
          follow_up_prompt: string
          question_id: string
          reveal_mode: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          follow_up_prompt?: string
          question_id: string
          reveal_mode?: string
          updated_at?: string
        }
        Update: {
          body?: string
          follow_up_prompt?: string
          question_id?: string
          reveal_mode?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reply_drafts_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: true
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      respondents: {
        Row: {
          created_at: string
          display_name: string
          email: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          email?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          email?: string | null
          user_id?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      studio_revisions: {
        Row: {
          created_at: string
          created_by: string | null
          design: NonNullable<Json>
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          design: NonNullable<Json>
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          design?: NonNullable<Json>
          id?: string
          name?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      publish_studio_design: {
        Args: { p_design: Json; p_name?: string }
        Returns: {
          created_at: string
          created_by: string | null
          design: NonNullable<Json>
          id: string
          name: string
        }
        SetofOptions: {
          from: "*"
          to: "studio_revisions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
