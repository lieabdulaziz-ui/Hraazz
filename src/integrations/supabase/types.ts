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
            email_notifications: {
                Row: {
                    body_html: string
                    created_at: string
                    error: string | null
                    event_type: string
                    id: string
                    order_id: string | null
                    sent_at: string | null
                    status: string
                    subject: string
                    to_email: string
                    updated_at: string
                }
                Insert: {
                    body_html: string
                    created_at?: string
                    error?: string | null
                    event_type: string
                    id?: string
                    order_id?: string | null
                    sent_at?: string | null
                    status?: string
                    subject: string
                    to_email: string
                    updated_at?: string
                }
                Update: {
                    body_html?: string
                    created_at?: string
                    error?: string | null
                    event_type?: string
                    id?: string
                    order_id?: string | null
                    sent_at?: string | null
                    status?: string
                    subject?: string
                    to_email?: string
                    updated_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "email_notifications_order_id_fkey"
                        columns: ["order_id"]
                        isOneToOne: false
                        referencedRelation: "orders"
                        referencedColumns: ["id"]
                    },
                ]
            }
            email_templates: {
                Row: {
                    body_html: string
                    event_type: string
                    id: string
                    subject: string
                    updated_at: string
                    updated_by: string | null
                }
                Insert: {
                    body_html: string
                    event_type: string
                    id?: string
                    subject: string
                    updated_at?: string
                    updated_by?: string | null
                }
                Update: {
                    body_html?: string
                    event_type?: string
                    id?: string
                    subject?: string
                    updated_at?: string
                    updated_by?: string | null
                }
                Relationships: []
            }
            merchant_accounts: {
                Row: {
                    account_name: string
                    account_number: string
                    instructions: string | null
                    method: Database["public"]["Enums"]["payment_method"]
                    updated_at: string
                }
                Insert: {
                    account_name: string
                    account_number: string
                    instructions?: string | null
                    method: Database["public"]["Enums"]["payment_method"]
                    updated_at?: string
                }
                Update: {
                    account_name?: string
                    account_number?: string
                    instructions?: string | null
                    method?: Database["public"]["Enums"]["payment_method"]
                    updated_at?: string
                }
                Relationships: []
            }
            orders: {
                Row: {
                    created_at: string
                    currency: string
                    customer_email: string | null
                    customer_name: string
                    customer_note: string | null
                    customer_phone: string
                    id: string
                    items: Json
                    order_number: string
                    order_status: Database["public"]["Enums"]["order_status"]
                    payment_method: Database["public"]["Enums"]["payment_method"] | null
                    payment_status: Database["public"]["Enums"]["payment_status"]
                    total_amount: number
                    updated_at: string
                }
                Insert: {
                    created_at?: string
                    currency?: string
                    customer_email?: string | null
                    customer_name: string
                    customer_note?: string | null
                    customer_phone: string
                    id?: string
                    items?: Json
                    order_number?: string
                    order_status?: Database["public"]["Enums"]["order_status"]
                    payment_method?: Database["public"]["Enums"]["payment_method"] | null
                    payment_status?: Database["public"]["Enums"]["payment_status"]
                    total_amount: number
                    updated_at?: string
                }
                Update: {
                    created_at?: string
                    currency?: string
                    customer_email?: string | null
                    customer_name?: string
                    customer_note?: string | null
                    customer_phone?: string
                    id?: string
                    items?: Json
                    order_number?: string
                    order_status?: Database["public"]["Enums"]["order_status"]
                    payment_method?: Database["public"]["Enums"]["payment_method"] | null
                    payment_status?: Database["public"]["Enums"]["payment_status"]
                    total_amount?: number
                    updated_at?: string
                }
                Relationships: []
            }
            payment_audit_logs: {
                Row: {
                    action: string
                    created_at: string
                    id: string
                    metadata: Json | null
                    notes: string | null
                    order_id: string | null
                    performed_by: string | null
                    performed_by_email: string | null
                    reason: string | null
                    receipt_id: string
                }
                Insert: {
                    action: string
                    created_at?: string
                    id?: string
                    metadata?: Json | null
                    notes?: string | null
                    order_id?: string | null
                    performed_by?: string | null
                    performed_by_email?: string | null
                    reason?: string | null
                    receipt_id: string
                }
                Update: {
                    action?: string
                    created_at?: string
                    id?: string
                    metadata?: Json | null
                    notes?: string | null
                    order_id?: string | null
                    performed_by?: string | null
                    performed_by_email?: string | null
                    reason?: string | null
                    receipt_id?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "payment_audit_logs_order_id_fkey"
                        columns: ["order_id"]
                        isOneToOne: false
                        referencedRelation: "orders"
                        referencedColumns: ["id"]
                    },
                    {
                        foreignKeyName: "payment_audit_logs_receipt_id_fkey"
                        columns: ["receipt_id"]
                        isOneToOne: false
                        referencedRelation: "payment_receipts"
                        referencedColumns: ["id"]
                    },
                ]
            }
            payment_receipts: {
                Row: {
                    admin_notes: string | null
                    approval_status: Database["public"]["Enums"]["approval_status"]
                    approved_at: string | null
                    approved_by: string | null
                    created_at: string
                    customer_notes: string | null
                    id: string
                    order_id: string
                    payment_method: Database["public"]["Enums"]["payment_method"]
                    receipt_mime: string | null
                    receipt_path: string
                    rejection_reason: string | null
                    transaction_number: string
                    updated_at: string
                }
                Insert: {
                    admin_notes?: string | null
                    approval_status?: Database["public"]["Enums"]["approval_status"]
                    approved_at?: string | null
                    approved_by?: string | null
                    created_at?: string
                    customer_notes?: string | null
                    id?: string
                    order_id: string
                    payment_method: Database["public"]["Enums"]["payment_method"]
                    receipt_mime?: string | null
                    receipt_path: string
                    rejection_reason?: string | null
                    transaction_number: string
                    updated_at?: string
                }
                Update: {
                    admin_notes?: string | null
                    approval_status?: Database["public"]["Enums"]["approval_status"]
                    approved_at?: string | null
                    approved_by?: string | null
                    created_at?: string
                    customer_notes?: string | null
                    id?: string
                    order_id?: string
                    payment_method?: Database["public"]["Enums"]["payment_method"]
                    receipt_mime?: string | null
                    receipt_path?: string
                    rejection_reason?: string | null
                    transaction_number?: string
                    updated_at?: string
                }
                Relationships: [
                    {
                        foreignKeyName: "payment_receipts_order_id_fkey"
                        columns: ["order_id"]
                        isOneToOne: false
                        referencedRelation: "orders"
                        referencedColumns: ["id"]
                    },
                ]
            }
            user_roles: {
                Row: {
                    created_at: string
                    id: string
                    role: Database["public"]["Enums"]["app_role"]
                    user_id: string
                }
                Insert: {
                    created_at?: string
                    id?: string
                    role: Database["public"]["Enums"]["app_role"]
                    user_id: string
                }
                Update: {
                    created_at?: string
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
            // NOTE: added manually alongside the corresponding SQL migration.
            // Regenerate this file with `supabase gen types typescript` once
            // the migration has been applied, to keep it authoritative.
            claim_first_admin: {
                Args: {
                    _user_id: string
                    _email: string | null
                }
                Returns: boolean
            }
            payment_receipts_counts: {
                Args: Record<PropertyKey, never>
                Returns: {
                    approval_status: Database["public"]["Enums"]["approval_status"]
                    count: number
                }[]
            }
        }
        Enums: {
            app_role: "admin" | "staff"
            approval_status:
            | "pending"
            | "approved"
            | "rejected"
            | "reupload_requested"
            order_status:
            | "pending_payment"
            | "paid"
            | "preparing"
            | "completed"
            | "cancelled"
            payment_method: "jeeb" | "kuraimi"
            payment_status: "pending" | "paid" | "rejected" | "refunded"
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
    TableName extends DefaultSchemaTableNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals
    }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
    TableName extends DefaultSchemaTableNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals
    }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
    TableName extends DefaultSchemaTableNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals
    }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
    EnumName extends DefaultSchemaEnumNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals
    }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
    CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals
    }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
            app_role: ["admin", "staff"],
            approval_status: [
                "pending",
                "approved",
                "rejected",
                "reupload_requested",
            ],
            order_status: [
                "pending_payment",
                "paid",
                "preparing",
                "completed",
                "cancelled",
            ],
            payment_method: ["jeeb", "kuraimi"],
            payment_status: ["pending", "paid", "rejected", "refunded"],
        },
    },
} as const