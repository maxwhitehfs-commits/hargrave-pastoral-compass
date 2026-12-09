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
      behaviour_events: {
        Row: {
          auto_rule_name: string | null
          behaviour_id: string
          behaviour_label: string
          class_code: string
          class_id: string
          created_at: string
          id: string
          is_detention: boolean
          note: string | null
          points: number
          polarity: string
          pupil_id: string
          room: string
          teacher_name: string
          teacher_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          auto_rule_name?: string | null
          behaviour_id: string
          behaviour_label: string
          class_code: string
          class_id: string
          created_at?: string
          id?: string
          is_detention?: boolean
          note?: string | null
          points: number
          polarity: string
          pupil_id: string
          room: string
          teacher_name: string
          teacher_user_id?: string | null
        }
        Update: {
          auto_rule_name?: string | null
          behaviour_id?: string
          behaviour_label?: string
          class_code?: string
          class_id?: string
          created_at?: string
          id?: string
          is_detention?: boolean
          note?: string | null
          points?: number
          polarity?: string
          pupil_id?: string
          room?: string
          teacher_name?: string
          teacher_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "behaviour_events_teacher_user_id_fkey"
            columns: ["teacher_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      behaviour_types: {
        Row: {
          created_at: string
          icon: string
          id: string
          label: string
          points: number
          polarity: string
          sort_order: number
          triggers_detention: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          icon?: string
          id: string
          label: string
          points: number
          polarity: string
          sort_order?: number
          triggers_detention?: boolean
        }
        Update: {
          created_at?: string
          icon?: string
          id?: string
          label?: string
          points?: number
          polarity?: string
          sort_order?: number
          triggers_detention?: boolean
        }
        Relationships: []
      }
      class_assignments: {
        Row: {
          class_id: string
          created_at: string
          id: string
          staff_id: string
        }
        ComputedFields: never
        Insert: {
          class_id: string
          created_at?: string
          id?: string
          staff_id: string
        }
        Update: {
          class_id?: string
          created_at?: string
          id?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "class_assignments_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_roles: {
        Row: {
          created_at: string
          id: string
          is_system: boolean
          name: string
          permissions: NonNullable<Json>
          slug: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_system?: boolean
          name: string
          permissions?: NonNullable<Json>
          slug?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_system?: boolean
          name?: string
          permissions?: NonNullable<Json>
          slug?: string | null
        }
        Relationships: []
      }
      detention_behaviours: {
        Row: {
          behaviour_id: string
          mode: string
          type_id: string | null
        }
        ComputedFields: never
        Insert: {
          behaviour_id: string
          mode: string
          type_id?: string | null
        }
        Update: {
          behaviour_id?: string
          mode?: string
          type_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "detention_behaviours_behaviour_id_fkey"
            columns: ["behaviour_id"]
            isOneToOne: true
            referencedRelation: "behaviour_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "detention_behaviours_type_id_fkey"
            columns: ["type_id"]
            isOneToOne: false
            referencedRelation: "detention_types"
            referencedColumns: ["id"]
          },
        ]
      }
      detention_types: {
        Row: {
          daily_limit: number | null
          days_ahead: number
          default_time: string
          id: string
          length_minutes: number
          location: string
          name: string
          upscale_to: string | null
        }
        ComputedFields: never
        Insert: {
          daily_limit?: number | null
          days_ahead?: number
          default_time?: string
          id?: string
          length_minutes?: number
          location?: string
          name: string
          upscale_to?: string | null
        }
        Update: {
          daily_limit?: number | null
          days_ahead?: number
          default_time?: string
          id?: string
          length_minutes?: number
          location?: string
          name?: string
          upscale_to?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "detention_types_upscale_to_fkey"
            columns: ["upscale_to"]
            isOneToOne: false
            referencedRelation: "detention_types"
            referencedColumns: ["id"]
          },
        ]
      }
      detentions: {
        Row: {
          created_at: string
          event_id: string | null
          id: string
          length_minutes: number
          location: string
          note: string
          parent_id: string | null
          pupil_id: string
          scheduled_date: string | null
          scheduled_time: string
          status: string
          teacher_name: string
          teacher_user_id: string
          type_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id?: string | null
          id?: string
          length_minutes: number
          location: string
          note?: string
          parent_id?: string | null
          pupil_id: string
          scheduled_date?: string | null
          scheduled_time: string
          status?: string
          teacher_name: string
          teacher_user_id?: string
          type_id: string
        }
        Update: {
          created_at?: string
          event_id?: string | null
          id?: string
          length_minutes?: number
          location?: string
          note?: string
          parent_id?: string | null
          pupil_id?: string
          scheduled_date?: string | null
          scheduled_time?: string
          status?: string
          teacher_name?: string
          teacher_user_id?: string
          type_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "detentions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: true
            referencedRelation: "behaviour_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "detentions_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: true
            referencedRelation: "detentions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "detentions_type_id_fkey"
            columns: ["type_id"]
            isOneToOne: false
            referencedRelation: "detention_types"
            referencedColumns: ["id"]
          },
        ]
      }
      follow_up_rules: {
        Row: {
          action_behaviour_id: string | null
          action_label: string | null
          action_points: number
          action_type: string
          active: boolean
          created_at: string
          id: string
          name: string
          notify_staff_id: string | null
          threshold_count: number
          trigger_behaviour_id: string
          within_days: number
        }
        ComputedFields: never
        Insert: {
          action_behaviour_id?: string | null
          action_label?: string | null
          action_points?: number
          action_type: string
          active?: boolean
          created_at?: string
          id?: string
          name: string
          notify_staff_id?: string | null
          threshold_count?: number
          trigger_behaviour_id: string
          within_days?: number
        }
        Update: {
          action_behaviour_id?: string | null
          action_label?: string | null
          action_points?: number
          action_type?: string
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          notify_staff_id?: string | null
          threshold_count?: number
          trigger_behaviour_id?: string
          within_days?: number
        }
        Relationships: [
          {
            foreignKeyName: "follow_up_rules_notify_staff_id_fkey"
            columns: ["notify_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      intelligence_alerts: {
        Row: {
          created_at: string
          id: string
          informed_staff: string
          pupil_id: string
          read: boolean
          rule_id: string
          rule_name: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          informed_staff: string
          pupil_id: string
          read?: boolean
          rule_id: string
          rule_name: string
          summary: string
        }
        Update: {
          created_at?: string
          id?: string
          informed_staff?: string
          pupil_id?: string
          read?: boolean
          rule_id?: string
          rule_name?: string
          summary?: string
        }
        Relationships: []
      }
      intelligence_rules: {
        Row: {
          actions: NonNullable<Json>
          active: boolean
          condition_type: string
          condition_value: string
          created_at: string
          id: string
          name: string
          polarity: string
          threshold_count: number
          within_unit: string
          within_value: number
        }
        ComputedFields: never
        Insert: {
          actions?: NonNullable<Json>
          active?: boolean
          condition_type: string
          condition_value?: string
          created_at?: string
          id: string
          name: string
          polarity: string
          threshold_count?: number
          within_unit: string
          within_value?: number
        }
        Update: {
          actions?: NonNullable<Json>
          active?: boolean
          condition_type?: string
          condition_value?: string
          created_at?: string
          id?: string
          name?: string
          polarity?: string
          threshold_count?: number
          within_unit?: string
          within_value?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          email: string
          id: string
          staff_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          email: string
          id: string
          staff_id?: string | null
          title?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          email?: string
          id?: string
          staff_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      pupil_notes: {
        Row: {
          author_name: string
          author_user_id: string | null
          category: string
          created_at: string
          id: string
          pupil_id: string
          text: string
        }
        ComputedFields: never
        Insert: {
          author_name: string
          author_user_id?: string | null
          category: string
          created_at?: string
          id?: string
          pupil_id: string
          text: string
        }
        Update: {
          author_name?: string
          author_user_id?: string | null
          category?: string
          created_at?: string
          id?: string
          pupil_id?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "pupil_notes_author_user_id_fkey"
            columns: ["author_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      school_settings: {
        Row: {
          id: number
          school_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          school_name?: string
          updated_at?: string
        }
        Update: {
          id?: number
          school_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      staff: {
        Row: {
          created_at: string
          email: string | null
          id: string
          is_generated: boolean
          name: string
          role_id: string
          title: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          is_generated?: boolean
          name: string
          role_id: string
          title?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          is_generated?: boolean
          name?: string
          role_id?: string
          title?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "custom_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "custom_roles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_permission: {
        Args: { _perm: string; _user_id: string }
        Returns: boolean
      }
      is_school_staff: { Args: { _user_id: string }; Returns: boolean }
      upscale_detention: { Args: { source_id: string }; Returns: string }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
