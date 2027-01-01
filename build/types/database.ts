
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "activity_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"entity_id": string | null,"entity_type": string,"id": number,"is_admin": boolean,"label": string,"metadata": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type": string,"id"?: never,"is_admin"?: boolean,"label"?: string,"metadata"?: NonNullable<Json>
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"entity_id"?: string | null,"entity_type"?: string,"id"?: never,"is_admin"?: boolean,"label"?: string,"metadata"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_logs_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"course_modules": {
                  Row: {
                    "course_id": string,"created_at": string,"id": string,"position": number,"summary": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "course_id": string,"created_at"?: string,"id"?: string,"position"?: number,"summary"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "course_id"?: string,"created_at"?: string,"id"?: string,"position"?: number,"summary"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "course_modules_course_id_fkey"
      columns: ["course_id"]
isOneToOne: false
      referencedRelation: "courses"
      referencedColumns: ["id"]
    }
                  ]
                },"courses": {
                  Row: {
                    "access": Database["public"]['Enums']["access_level"],"category": string,"created_at": string,"description": string,"id": string,"image_url": string | null,"is_published": boolean,"position": number,"product_id": string | null,"skills": (string)[],"slug": string,"summary": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "access"?: Database["public"]['Enums']["access_level"],"category"?: string,"created_at"?: string,"description"?: string,"id"?: string,"image_url"?: string | null,"is_published"?: boolean,"position"?: number,"product_id"?: string | null,"skills"?: (string)[],"slug": string,"summary"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "access"?: Database["public"]['Enums']["access_level"],"category"?: string,"created_at"?: string,"description"?: string,"id"?: string,"image_url"?: string | null,"is_published"?: boolean,"position"?: number,"product_id"?: string | null,"skills"?: (string)[],"slug"?: string,"summary"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "courses_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"downloads": {
                  Row: {
                    "created_at": string,"document_id": string | null,"id": string,"resource_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"document_id"?: string | null,"id"?: string,"resource_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"document_id"?: string | null,"id"?: string,"resource_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "downloads_document_id_fkey"
      columns: ["document_id"]
isOneToOne: false
      referencedRelation: "lesson_documents"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "downloads_resource_id_fkey"
      columns: ["resource_id"]
isOneToOne: false
      referencedRelation: "resources"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "downloads_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"faqs": {
                  Row: {
                    "answer": string,"category": string,"created_at": string,"id": string,"is_published": boolean,"position": number,"question": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer": string,"category": string,"created_at"?: string,"id"?: string,"is_published"?: boolean,"position"?: number,"question": string,"updated_at"?: string
                  }
                  Update: {
                    "answer"?: string,"category"?: string,"created_at"?: string,"id"?: string,"is_published"?: boolean,"position"?: number,"question"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"lesson_contents": {
                  Row: {
                    "body": string,"lesson_id": string,"updated_at": string,"video_path": string | null,"video_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string,"lesson_id": string,"updated_at"?: string,"video_path"?: string | null,"video_url"?: string | null
                  }
                  Update: {
                    "body"?: string,"lesson_id"?: string,"updated_at"?: string,"video_path"?: string | null,"video_url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_contents_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: true
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"lesson_documents": {
                  Row: {
                    "created_at": string,"file_path": string,"id": string,"lesson_id": string,"position": number,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"file_path": string,"id"?: string,"lesson_id": string,"position"?: number,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"file_path"?: string,"id"?: string,"lesson_id"?: string,"position"?: number,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_documents_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    }
                  ]
                },"lesson_progress": {
                  Row: {
                    "completed_at": string | null,"created_at": string,"lesson_id": string,"position_seconds": number,"status": Database["public"]['Enums']["progress_status"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"created_at"?: string,"lesson_id": string,"position_seconds"?: number,"status"?: Database["public"]['Enums']["progress_status"],"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "completed_at"?: string | null,"created_at"?: string,"lesson_id"?: string,"position_seconds"?: number,"status"?: Database["public"]['Enums']["progress_status"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lesson_progress_lesson_id_fkey"
      columns: ["lesson_id"]
isOneToOne: false
      referencedRelation: "lessons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lesson_progress_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"lessons": {
                  Row: {
                    "created_at": string,"duration_minutes": number | null,"id": string,"is_preview": boolean,"is_published": boolean,"module_id": string,"position": number,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"duration_minutes"?: number | null,"id"?: string,"is_preview"?: boolean,"is_published"?: boolean,"module_id": string,"position"?: number,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"duration_minutes"?: number | null,"id"?: string,"is_preview"?: boolean,"is_published"?: boolean,"module_id"?: string,"position"?: number,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lessons_module_id_fkey"
      columns: ["module_id"]
isOneToOne: false
      referencedRelation: "course_modules"
      referencedColumns: ["id"]
    }
                  ]
                },"offer_products": {
                  Row: {
                    "offer_id": string,"product_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "offer_id": string,"product_id": string
                  }
                  Update: {
                    "offer_id"?: string,"product_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "offer_products_offer_id_fkey"
      columns: ["offer_id"]
isOneToOne: false
      referencedRelation: "offers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "offer_products_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"offers": {
                  Row: {
                    "benefits": (string)[],"created_at": string,"currency": string,"deduct_previous": boolean,"description": string,"id": string,"is_highlighted": boolean,"is_published": boolean,"name": string,"position": number,"price_cents": number,"slug": string,"tagline": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "benefits"?: (string)[],"created_at"?: string,"currency"?: string,"deduct_previous"?: boolean,"description"?: string,"id"?: string,"is_highlighted"?: boolean,"is_published"?: boolean,"name": string,"position"?: number,"price_cents": number,"slug": string,"tagline"?: string,"updated_at"?: string
                  }
                  Update: {
                    "benefits"?: (string)[],"created_at"?: string,"currency"?: string,"deduct_previous"?: boolean,"description"?: string,"id"?: string,"is_highlighted"?: boolean,"is_published"?: boolean,"name"?: string,"position"?: number,"price_cents"?: number,"slug"?: string,"tagline"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"orders": {
                  Row: {
                    "amount_cents": number,"created_at": string,"currency": string,"deducted_cents": number,"email": string,"id": string,"offer_id": string | null,"offer_name": string,"paid_at": string | null,"product_ids": (string)[],"status": Database["public"]['Enums']["order_status"],"stripe_session_id": string | null,"terms_accepted_at": string,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"created_at"?: string,"currency": string,"deducted_cents"?: number,"email": string,"id"?: string,"offer_id"?: string | null,"offer_name": string,"paid_at"?: string | null,"product_ids": (string)[],"status"?: Database["public"]['Enums']["order_status"],"stripe_session_id"?: string | null,"terms_accepted_at"?: string,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "amount_cents"?: number,"created_at"?: string,"currency"?: string,"deducted_cents"?: number,"email"?: string,"id"?: string,"offer_id"?: string | null,"offer_name"?: string,"paid_at"?: string | null,"product_ids"?: (string)[],"status"?: Database["public"]['Enums']["order_status"],"stripe_session_id"?: string | null,"terms_accepted_at"?: string,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_offer_id_fkey"
      columns: ["offer_id"]
isOneToOne: false
      referencedRelation: "offers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"payments": {
                  Row: {
                    "amount_cents": number,"created_at": string,"currency": string,"dispute_status": Database["public"]['Enums']["dispute_status"] | null,"id": string,"lost_cents": number,"order_id": string,"receipt_url": string | null,"refunded_cents": number,"status": Database["public"]['Enums']["payment_status"],"stripe_dispute_id": string | null,"stripe_payment_intent_id": string,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"created_at"?: string,"currency": string,"dispute_status"?: Database["public"]['Enums']["dispute_status"] | null,"id"?: string,"lost_cents"?: number,"order_id": string,"receipt_url"?: string | null,"refunded_cents"?: number,"status"?: Database["public"]['Enums']["payment_status"],"stripe_dispute_id"?: string | null,"stripe_payment_intent_id": string,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "amount_cents"?: number,"created_at"?: string,"currency"?: string,"dispute_status"?: Database["public"]['Enums']["dispute_status"] | null,"id"?: string,"lost_cents"?: number,"order_id"?: string,"receipt_url"?: string | null,"refunded_cents"?: number,"status"?: Database["public"]['Enums']["payment_status"],"stripe_dispute_id"?: string | null,"stripe_payment_intent_id"?: string,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "created_at": string,"description": string,"id": string,"name": string,"slug": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"id"?: string,"name": string,"slug": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"id"?: string,"name"?: string,"slug"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string,"id": string,"last_seen_at": string | null,"role_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name"?: string,"id": string,"last_seen_at"?: string | null,"role_id"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"last_seen_at"?: string | null,"role_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_role_id_fkey"
      columns: ["role_id"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["id"]
    }
                  ]
                },"resource_categories": {
                  Row: {
                    "created_at": string,"description": string,"id": string,"name": string,"position": number,"slug": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"id"?: string,"name": string,"position"?: number,"slug": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"id"?: string,"name"?: string,"position"?: number,"slug"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"resource_contents": {
                  Row: {
                    "content": string,"file_path": string | null,"instructions": string,"resource_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content"?: string,"file_path"?: string | null,"instructions"?: string,"resource_id": string,"updated_at"?: string
                  }
                  Update: {
                    "content"?: string,"file_path"?: string | null,"instructions"?: string,"resource_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "resource_contents_resource_id_fkey"
      columns: ["resource_id"]
isOneToOne: true
      referencedRelation: "resources"
      referencedColumns: ["id"]
    }
                  ]
                },"resources": {
                  Row: {
                    "access": Database["public"]['Enums']["access_level"],"allow_share": boolean,"category_id": string,"created_at": string,"description": string,"difficulty": Database["public"]['Enums']["difficulty"],"id": string,"image_url": string | null,"is_published": boolean,"name": string,"product_id": string | null,"published_at": string | null,"slug": string,"tags": (string)[],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "access"?: Database["public"]['Enums']["access_level"],"allow_share"?: boolean,"category_id": string,"created_at"?: string,"description"?: string,"difficulty"?: Database["public"]['Enums']["difficulty"],"id"?: string,"image_url"?: string | null,"is_published"?: boolean,"name": string,"product_id"?: string | null,"published_at"?: string | null,"slug": string,"tags"?: (string)[],"updated_at"?: string
                  }
                  Update: {
                    "access"?: Database["public"]['Enums']["access_level"],"allow_share"?: boolean,"category_id"?: string,"created_at"?: string,"description"?: string,"difficulty"?: Database["public"]['Enums']["difficulty"],"id"?: string,"image_url"?: string | null,"is_published"?: boolean,"name"?: string,"product_id"?: string | null,"published_at"?: string | null,"slug"?: string,"tags"?: (string)[],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "resources_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "resource_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "resources_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"roles": {
                  Row: {
                    "id": string,"label": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"label": string
                  }
                  Update: {
                    "id"?: string,"label"?: string
                  }
                  Relationships: [
                    
                  ]
                },"showcases": {
                  Row: {
                    "created_at": string,"description": string,"id": string,"image_url": string | null,"is_published": boolean,"link_url": string | null,"position": number,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"id"?: string,"image_url"?: string | null,"is_published"?: boolean,"link_url"?: string | null,"position"?: number,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"id"?: string,"image_url"?: string | null,"is_published"?: boolean,"link_url"?: string | null,"position"?: number,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"site_settings": {
                  Row: {
                    "key": string,"updated_at": string,"value": string
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"updated_at"?: string,"value"?: string
                  }
                  Update: {
                    "key"?: string,"updated_at"?: string,"value"?: string
                  }
                  Relationships: [
                    
                  ]
                },"stripe_events": {
                  Row: {
                    "id": string,"processed_at": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"processed_at"?: string,"type": string
                  }
                  Update: {
                    "id"?: string,"processed_at"?: string,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"testimonials": {
                  Row: {
                    "author": string,"author_role": string,"consent_confirmed": boolean,"content": string,"created_at": string,"id": string,"is_published": boolean,"position": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author": string,"author_role"?: string,"consent_confirmed"?: boolean,"content": string,"created_at"?: string,"id"?: string,"is_published"?: boolean,"position"?: number,"updated_at"?: string
                  }
                  Update: {
                    "author"?: string,"author_role"?: string,"consent_confirmed"?: boolean,"content"?: string,"created_at"?: string,"id"?: string,"is_published"?: boolean,"position"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_entitlements": {
                  Row: {
                    "granted_at": string,"granted_by": string | null,"id": string,"order_id": string | null,"product_id": string,"revoked_at": string | null,"suspended_by_dispute": boolean,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "granted_at"?: string,"granted_by"?: string | null,"id"?: string,"order_id"?: string | null,"product_id": string,"revoked_at"?: string | null,"suspended_by_dispute"?: boolean,"user_id": string
                  }
                  Update: {
                    "granted_at"?: string,"granted_by"?: string | null,"id"?: string,"order_id"?: string | null,"product_id"?: string,"revoked_at"?: string | null,"suspended_by_dispute"?: boolean,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_entitlements_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_entitlements_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_entitlements_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_entitlements_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_favorites": {
                  Row: {
                    "created_at": string,"resource_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"resource_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"resource_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_favorites_resource_id_fkey"
      columns: ["resource_id"]
isOneToOne: false
      referencedRelation: "resources"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_favorites_user_id_fkey"
      columns: ["user_id"]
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
            "admin_import_course":
{ Args: { "p_course": Json,"p_publish"?: boolean }; Returns: Json
                           },
"admin_import_resource":
{ Args: { "p_resource": Json }; Returns: Json
                           },
"admin_orphan_files":
{ Args: Record<PropertyKey, never>; Returns: {
              "bucket": string,"created_at": string,"path": string,"size": number
            }[]
                           },
"admin_set_access":
{ Args: { "p_granted": boolean,"p_product": string,"p_user": string }; Returns: undefined
                           },
"admin_set_offer_products":
{ Args: { "p_offer": string,"p_products": (string)[] }; Returns: undefined
                           },
"admin_set_role":
{ Args: { "p_role": string,"p_user": string }; Returns: undefined
                           },
"admin_stats":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"course_progress":
{ Args: { "p_user": string }; Returns: {
              "completed": number,"course_id": string,"last_activity": string,"last_lesson_id": string,"total": number
            }[]
                           },
"fulfill_order":
{ Args: { "p_amount": number,"p_currency": string,"p_event": string,"p_intent": string,"p_order": string,"p_receipt": string,"p_session": string }; Returns: string
                           },
"my_products":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"record_dispute":
{ Args: { "p_amount": number,"p_dispute": string,"p_intent": string,"p_status": Database["public"]['Enums']["dispute_status"] }; Returns: string
                           },
"record_refund":
{ Args: { "p_intent": string,"p_refunded": number }; Returns: string
                           },
"touch_last_seen":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"track_resource_view":
{ Args: { "p_resource": string }; Returns: undefined
                           }
          }
          Enums: {
            "access_level": "public"|"member"|"product","difficulty": "debutant"|"intermediaire"|"avance","dispute_status": "open"|"won"|"lost","order_status": "pending"|"paid"|"failed"|"expired"|"refunded"|"disputed","payment_status": "succeeded"|"partially_refunded"|"refunded","progress_status": "in_progress"|"completed"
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
  "public": {
          Enums: {
            "access_level": ["public", "member", "product"],"difficulty": ["debutant", "intermediaire", "avance"],"dispute_status": ["open", "won", "lost"],"order_status": ["pending", "paid", "failed", "expired", "refunded", "disputed"],"payment_status": ["succeeded", "partially_refunded", "refunded"],"progress_status": ["in_progress", "completed"]
          }
        }
} as const
