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
      bookings: {
        Row: {
          amount: number
          batch_number: number
          booked_at: string
          id: string
          payment_status: Database["public"]["Enums"]["payment_status"]
          qr_token: string
          schedule_id: string
          seat_number: number
          status: Database["public"]["Enums"]["booking_status"]
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          batch_number: number
          booked_at?: string
          id?: string
          payment_status: Database["public"]["Enums"]["payment_status"]
          qr_token?: string
          schedule_id: string
          seat_number: number
          status?: Database["public"]["Enums"]["booking_status"]
          student_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          batch_number?: number
          booked_at?: string
          id?: string
          payment_status?: Database["public"]["Enums"]["payment_status"]
          qr_token?: string
          schedule_id?: string
          seat_number?: number
          status?: Database["public"]["Enums"]["booking_status"]
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "meal_schedules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      entry_logs: {
        Row: {
          booking_id: string
          id: string
          result: Database["public"]["Enums"]["entry_result"]
          scanned_at: string
          scanned_by: string | null
          schedule_id: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          id?: string
          result: Database["public"]["Enums"]["entry_result"]
          scanned_at?: string
          scanned_by?: string | null
          schedule_id: string
          student_id: string
        }
        Update: {
          booking_id?: string
          id?: string
          result?: Database["public"]["Enums"]["entry_result"]
          scanned_at?: string
          scanned_by?: string | null
          schedule_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entry_logs_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_logs_scanned_by_fkey"
            columns: ["scanned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_logs_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "meal_schedules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_logs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_schedules: {
        Row: {
          batch_count: number
          batch_duration_minutes: number
          booking_closes_at: string
          booking_opens_at: string
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          meal_type: Database["public"]["Enums"]["meal_type"]
          price: number
          seat_capacity: number
          service_date: string
          starts_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          batch_count?: number
          batch_duration_minutes?: number
          booking_closes_at: string
          booking_opens_at: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          meal_type: Database["public"]["Enums"]["meal_type"]
          price?: number
          seat_capacity?: number
          service_date: string
          starts_at: string
          updated_at?: string
        }
        Update: {
          batch_count?: number
          batch_duration_minutes?: number
          booking_closes_at?: string
          booking_opens_at?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          meal_type?: Database["public"]["Enums"]["meal_type"]
          price?: number
          seat_capacity?: number
          service_date?: string
          starts_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_schedules_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          kind: string
          message: string
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          message: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          message?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          booking_id: string
          created_at: string
          currency: string
          id: string
          paid_at: string | null
          provider: string
          provider_payment_id: string | null
          provider_session_id: string | null
          status: Database["public"]["Enums"]["payment_status"]
          student_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          booking_id: string
          created_at?: string
          currency?: string
          id?: string
          paid_at?: string | null
          provider?: string
          provider_payment_id?: string | null
          provider_session_id?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          student_id: string
        }
        Update: {
          amount?: number
          booking_id?: string
          created_at?: string
          currency?: string
          id?: string
          paid_at?: string | null
          provider?: string
          provider_payment_id?: string | null
          provider_session_id?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          category: Database["public"]["Enums"]["student_category"] | null
          created_at: string
          department: string | null
          full_name: string
          id: string
          is_active: boolean
          roll_number: string | null
          student_id: string | null
          student_qr_token: string
          updated_at: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          category?: Database["public"]["Enums"]["student_category"] | null
          created_at?: string
          department?: string | null
          full_name: string
          id: string
          is_active?: boolean
          roll_number?: string | null
          student_id?: string | null
          student_qr_token?: string
          updated_at?: string
          year?: number | null
        }
        Update: {
          category?: Database["public"]["Enums"]["student_category"] | null
          created_at?: string
          department?: string | null
          full_name?: string
          id?: string
          is_active?: boolean
          roll_number?: string | null
          student_id?: string | null
          student_qr_token?: string
          updated_at?: string
          year?: number | null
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
      book_meal: {
        Args: { p_batch_number: number; p_schedule_id: string }
        Returns: {
          amount: number
          batch_number: number
          booked_at: string
          id: string
          payment_status: Database["public"]["Enums"]["payment_status"]
          qr_token: string
          schedule_id: string
          seat_number: number
          status: Database["public"]["Enums"]["booking_status"]
          student_id: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cancel_meal_booking: {
        Args: { p_booking_id: string }
        Returns: {
          amount: number
          batch_number: number
          booked_at: string
          id: string
          payment_status: Database["public"]["Enums"]["payment_status"]
          qr_token: string
          schedule_id: string
          seat_number: number
          status: Database["public"]["Enums"]["booking_status"]
          student_id: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "bookings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_schedule_availability: {
        Args: { p_schedule_id: string }
        Returns: {
          batch_number: number
          booked_count: number
          seat_capacity: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_mess_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      record_offline_payment: {
        Args: { p_booking_id: string }
        Returns: {
          amount: number
          booking_id: string
          created_at: string
          currency: string
          id: string
          paid_at: string | null
          provider: string
          provider_payment_id: string | null
          provider_session_id: string | null
          status: Database["public"]["Enums"]["payment_status"]
          student_id: string
        }
        SetofOptions: {
          from: "*"
          to: "payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      scan_meal_ticket: {
        Args: { p_schedule_id?: string; p_token: string }
        Returns: Json
      }
      send_monthly_bill_notifications: {
        Args: { p_month: number; p_year: number }
        Returns: number
      }
    }
    Enums: {
      app_role: "admin" | "mess_staff" | "student"
      booking_status: "booked" | "entered" | "cancelled"
      entry_result: "success" | "duplicate"
      meal_type: "breakfast" | "lunch" | "dinner"
      payment_status:
        | "not_required"
        | "pending"
        | "paid"
        | "failed"
        | "refunded"
      student_category: "hostel" | "day_scholar"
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
      app_role: ["admin", "mess_staff", "student"],
      booking_status: ["booked", "entered", "cancelled"],
      entry_result: ["success", "duplicate"],
      meal_type: ["breakfast", "lunch", "dinner"],
      payment_status: ["not_required", "pending", "paid", "failed", "refunded"],
      student_category: ["hostel", "day_scholar"],
    },
  },
} as const
