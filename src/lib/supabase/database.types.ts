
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
            "profiles": {
                  Row: {
                    "approval": Database["public"]['Enums']["approval_status"],"created_at": string,"email": string,"full_name": string,"id": string,"role": Database["public"]['Enums']["user_role"],"room_number": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approval"?: Database["public"]['Enums']["approval_status"],"created_at"?: string,"email": string,"full_name": string,"id": string,"role"?: Database["public"]['Enums']["user_role"],"room_number": string
                  }
                  Update: {
                    "approval"?: Database["public"]['Enums']["approval_status"],"created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"role"?: Database["public"]['Enums']["user_role"],"room_number"?: string
                  }
                  Relationships: [
                    
                  ]
                },"request_events": {
                  Row: {
                    "actor_id": string | null,"created_at": string,"id": number,"kind": Database["public"]['Enums']["event_kind"],"note": string | null,"request_id": number,"status": Database["public"]['Enums']["request_status"],"worker_id": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"created_at"?: string,"id"?: never,"kind"?: Database["public"]['Enums']["event_kind"],"note"?: string | null,"request_id": number,"status": Database["public"]['Enums']["request_status"],"worker_id"?: number | null
                  }
                  Update: {
                    "actor_id"?: string | null,"created_at"?: string,"id"?: never,"kind"?: Database["public"]['Enums']["event_kind"],"note"?: string | null,"request_id"?: number,"status"?: Database["public"]['Enums']["request_status"],"worker_id"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "request_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "request_events_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "request_events_worker_id_fkey"
      columns: ["worker_id"]
isOneToOne: false
      referencedRelation: "workers"
      referencedColumns: ["id"]
    }
                  ]
                },"requests": {
                  Row: {
                    "category": Database["public"]['Enums']["request_category"],"created_at": string,"description": string,"id": number,"location": string,"photo_path": string | null,"resident_id": string,"status": Database["public"]['Enums']["request_status"],"title": string,"updated_at": string,"worker_id": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "category": Database["public"]['Enums']["request_category"],"created_at"?: string,"description": string,"id"?: never,"location": string,"photo_path"?: string | null,"resident_id"?: string,"status"?: Database["public"]['Enums']["request_status"],"title": string,"updated_at"?: string,"worker_id"?: number | null
                  }
                  Update: {
                    "category"?: Database["public"]['Enums']["request_category"],"created_at"?: string,"description"?: string,"id"?: never,"location"?: string,"photo_path"?: string | null,"resident_id"?: string,"status"?: Database["public"]['Enums']["request_status"],"title"?: string,"updated_at"?: string,"worker_id"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "requests_resident_id_fkey"
      columns: ["resident_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "requests_worker_id_fkey"
      columns: ["worker_id"]
isOneToOne: false
      referencedRelation: "workers"
      referencedColumns: ["id"]
    }
                  ]
                },"workers": {
                  Row: {
                    "active": boolean,"created_at": string,"id": number,"name": string,"phone": string,"trade": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"id"?: never,"name": string,"phone": string,"trade": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"id"?: never,"name"?: string,"phone"?: string,"trade"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_update_request":
{ Args: { "p_note"?: string,"p_request_id": number,"p_status": Database["public"]['Enums']["request_status"],"p_worker_id"?: number }; Returns: undefined
                           }
          }
          Enums: {
            "approval_status": "pending"|"approved"|"rejected","event_kind": "status"|"worker"|"note","request_category": "plumbing"|"electrical"|"furniture"|"doors_windows"|"cleaning_pests"|"other","request_status": "open"|"in_progress"|"fixed"|"cancelled","user_role": "resident"|"admin"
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
            "approval_status": ["pending", "approved", "rejected"],"event_kind": ["status", "worker", "note"],"request_category": ["plumbing", "electrical", "furniture", "doors_windows", "cleaning_pests", "other"],"request_status": ["open", "in_progress", "fixed", "cancelled"],"user_role": ["resident", "admin"]
          }
        }
} as const
