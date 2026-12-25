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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      booking_settings: {
        Row: {
          created_at: string
          step_minutes: number
          trainer_id: string
          updated_at: string
          weekday_end: string
          weekday_start: string
          weekend_end: string
          weekend_start: string
        }
        Insert: {
          created_at?: string
          step_minutes?: number
          trainer_id: string
          updated_at?: string
          weekday_end?: string
          weekday_start?: string
          weekend_end?: string
          weekend_start?: string
        }
        Update: {
          created_at?: string
          step_minutes?: number
          trainer_id?: string
          updated_at?: string
          weekday_end?: string
          weekday_start?: string
          weekend_end?: string
          weekend_start?: string
        }
        Relationships: []
      }
      bookings: {
        Row: {
          boxing_level: number | null
          client_id: string | null
          client_phone: string
          comment: string
          created_at: string
          date: string
          end_time: string
          fitness_level: number | null
          group_id: string | null
          id: string
          managed_client_id: string | null
          start_time: string
          status: string
          trainer_id: string
          type: string
          workout_id: string | null
        }
        Insert: {
          boxing_level?: number | null
          client_id?: string | null
          client_phone?: string
          comment?: string
          created_at?: string
          date: string
          end_time: string
          fitness_level?: number | null
          group_id?: string | null
          id?: string
          managed_client_id?: string | null
          start_time: string
          status?: string
          trainer_id: string
          type?: string
          workout_id?: string | null
        }
        Update: {
          boxing_level?: number | null
          client_id?: string | null
          client_phone?: string
          comment?: string
          created_at?: string
          date?: string
          end_time?: string
          fitness_level?: number | null
          group_id?: string | null
          id?: string
          managed_client_id?: string | null
          start_time?: string
          status?: string
          trainer_id?: string
          type?: string
          workout_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_managed_client_id_fkey"
            columns: ["managed_client_id"]
            isOneToOne: false
            referencedRelation: "managed_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      exercises: {
        Row: {
          created_at: string
          description: string
          duration: number
          id: string
          name: string
          section: string
          trainer_id: string
          type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string
          duration?: number
          id?: string
          name: string
          section?: string
          trainer_id: string
          type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          duration?: number
          id?: string
          name?: string
          section?: string
          trainer_id?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      managed_clients: {
        Row: {
          created_at: string
          full_name: string
          id: string
          phone: string
          trainer_id: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          full_name: string
          id?: string
          phone: string
          trainer_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          phone?: string
          trainer_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id: string
          phone?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      workout_sessions: {
        Row: {
          actual_duration: number
          booking_id: string | null
          client_id: string | null
          completed_at: string | null
          completed_exercises: Json
          id: string
          notes: string
          planned_duration: number
          skipped_exercises: Json
          started_at: string
          trainer_id: string
          workout_id: string | null
          workout_name: string
        }
        Insert: {
          actual_duration?: number
          booking_id?: string | null
          client_id?: string | null
          completed_at?: string | null
          completed_exercises?: Json
          id?: string
          notes?: string
          planned_duration?: number
          skipped_exercises?: Json
          started_at?: string
          trainer_id: string
          workout_id?: string | null
          workout_name?: string
        }
        Update: {
          actual_duration?: number
          booking_id?: string | null
          client_id?: string | null
          completed_at?: string | null
          completed_exercises?: Json
          id?: string
          notes?: string
          planned_duration?: number
          skipped_exercises?: Json
          started_at?: string
          trainer_id?: string
          workout_id?: string | null
          workout_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_sessions_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workout_sessions_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workouts: {
        Row: {
          created_at: string
          description: string
          duration_min: number
          exercises: Json
          id: string
          name: string
          rest_sec: number
          trainer_id: string
          type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string
          duration_min?: number
          exercises?: Json
          id?: string
          name: string
          rest_sec?: number
          trainer_id: string
          type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          duration_min?: number
          exercises?: Json
          id?: string
          name?: string
          rest_sec?: number
          trainer_id?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      booked_slots: {
        Args: { _date: string; _trainer_id: string }
        Returns: {
          start_time: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      primary_trainer: { Args: never; Returns: string }
      search_clients: {
        Args: { _query: string }
        Returns: {
          full_name: string
          id: string
          phone: string
        }[]
      }
      trainer_remove_client: {
        Args: { _client_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "trainer" | "client"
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
      app_role: ["trainer", "client"],
    },
  },
} as const
