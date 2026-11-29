
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "ai_insights": {
                  Row: {
                    "content": NonNullable<Json>,"created_at": string,"id": string,"model": string,"profile_id": string,"range_end": string,"range_start": string,"reading_count": number
                  }
                  ComputedFields: never
                  Insert: {
                    "content": NonNullable<Json>,"created_at"?: string,"id"?: string,"model": string,"profile_id": string,"range_end": string,"range_start": string,"reading_count": number
                  }
                  Update: {
                    "content"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"model"?: string,"profile_id"?: string,"range_end"?: string,"range_start"?: string,"reading_count"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_insights_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"app_users": {
                  Row: {
                    "ai_consent_at": string | null,"created_at": string,"display_name": string,"id": string,"is_active": boolean,"must_change_password": boolean,"role": string,"timezone": string,"updated_at": string,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_consent_at"?: string | null,"created_at"?: string,"display_name": string,"id": string,"is_active"?: boolean,"must_change_password"?: boolean,"role"?: string,"timezone"?: string,"updated_at"?: string,"username": string
                  }
                  Update: {
                    "ai_consent_at"?: string | null,"created_at"?: string,"display_name"?: string,"id"?: string,"is_active"?: boolean,"must_change_password"?: boolean,"role"?: string,"timezone"?: string,"updated_at"?: string,"username"?: string
                  }
                  Relationships: [
                    
                  ]
                },"login_attempts": {
                  Row: {
                    "attempted_at": string,"id": number,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempted_at"?: string,"id"?: never,"username": string
                  }
                  Update: {
                    "attempted_at"?: string,"id"?: never,"username"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "birth_date": string | null,"created_at": string,"full_name": string,"height_cm": number | null,"id": string,"nickname": string,"owner_id": string,"sex": string | null,"updated_at": string,"weight_kg": number | null,"weight_updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "birth_date"?: string | null,"created_at"?: string,"full_name": string,"height_cm"?: number | null,"id"?: string,"nickname": string,"owner_id": string,"sex"?: string | null,"updated_at"?: string,"weight_kg"?: number | null,"weight_updated_at"?: string | null
                  }
                  Update: {
                    "birth_date"?: string | null,"created_at"?: string,"full_name"?: string,"height_cm"?: number | null,"id"?: string,"nickname"?: string,"owner_id"?: string,"sex"?: string | null,"updated_at"?: string,"weight_kg"?: number | null,"weight_updated_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    }
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"endpoint": string,"id": string,"owner_id": string,"p256dh": string,"user_agent": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"endpoint": string,"id"?: string,"owner_id": string,"p256dh": string,"user_agent"?: string | null
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"endpoint"?: string,"id"?: string,"owner_id"?: string,"p256dh"?: string,"user_agent"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_subscriptions_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    }
                  ]
                },"readings": {
                  Row: {
                    "arm": string | null,"created_at": string,"cuff_ok": boolean | null,"diastolic": number,"id": string,"irregular_heartbeat": boolean,"measured_at": string,"medication_timing": string | null,"note": string | null,"period": string,"profile_id": string,"pulse": number,"systolic": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "arm"?: string | null,"created_at"?: string,"cuff_ok"?: boolean | null,"diastolic": number,"id"?: string,"irregular_heartbeat"?: boolean,"measured_at": string,"medication_timing"?: string | null,"note"?: string | null,"period": string,"profile_id": string,"pulse": number,"systolic": number,"updated_at"?: string
                  }
                  Update: {
                    "arm"?: string | null,"created_at"?: string,"cuff_ok"?: boolean | null,"diastolic"?: number,"id"?: string,"irregular_heartbeat"?: boolean,"measured_at"?: string,"medication_timing"?: string | null,"note"?: string | null,"period"?: string,"profile_id"?: string,"pulse"?: number,"systolic"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "readings_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reminders": {
                  Row: {
                    "created_at": string,"days_of_week": (number)[],"enabled": boolean,"id": string,"label": string,"last_sent_date": string | null,"owner_id": string,"profile_id": string | null,"time_local": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"days_of_week"?: (number)[],"enabled"?: boolean,"id"?: string,"label": string,"last_sent_date"?: string | null,"owner_id": string,"profile_id"?: string | null,"time_local": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"days_of_week"?: (number)[],"enabled"?: boolean,"id"?: string,"label"?: string,"last_sent_date"?: string | null,"owner_id"?: string,"profile_id"?: string | null,"time_local"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reminders_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "app_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reminders_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_valid_timezone":
{ Args: { "tz": string }; Returns: boolean
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
